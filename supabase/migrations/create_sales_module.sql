create extension if not exists "pgcrypto";

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text,
  dni text,
  created_at timestamptz not null default now()
);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers(id),
  total numeric(12, 2) not null check (total >= 0),
  paid_amount numeric(12, 2) not null default 0 check (paid_amount >= 0),
  pending_amount numeric(12, 2) not null default 0 check (pending_amount >= 0),
  payment_method text not null check (payment_method in ('cash', 'card', 'transfer', 'account')),
  status text not null check (status in ('pagado', 'parcial', 'pendiente', 'cancelado')),
  sale_date timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid references public.products(id),
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.account_payments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id),
  sale_id uuid references public.sales(id),
  amount numeric(12, 2) not null check (amount > 0),
  payment_method text not null check (payment_method in ('cash', 'card', 'transfer')),
  payment_date timestamptz not null default now(),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_customers_full_name on public.customers (lower(full_name));
create index if not exists idx_customers_dni on public.customers (dni);
create index if not exists idx_sales_customer_id on public.sales (customer_id);
create index if not exists idx_sales_sale_date on public.sales (sale_date desc);
create index if not exists idx_sales_status on public.sales (status);
create index if not exists idx_sale_items_sale_id on public.sale_items (sale_id);
create index if not exists idx_sale_items_product_id on public.sale_items (product_id);
create index if not exists idx_account_payments_customer_id on public.account_payments (customer_id);
create index if not exists idx_account_payments_sale_id on public.account_payments (sale_id);
create index if not exists idx_account_payments_payment_date on public.account_payments (payment_date desc);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  )
  or exists (
    select 1
    from auth.users
    where id = auth.uid()
      and lower(email) = 'polirubroginiro@gmail.com'
  )
  or lower(coalesce(auth.jwt() ->> 'email', '')) = 'polirubroginiro@gmail.com'
  or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  or coalesce(auth.jwt() -> 'user_metadata' ->> 'role', '') = 'admin';
$$;

insert into public.profiles (id, email, role)
select
  id,
  email,
  case
    when lower(email) = 'polirubroginiro@gmail.com' then 'admin'
    else coalesce(raw_app_meta_data->>'role', 'user')
  end
from auth.users
on conflict (id) do update
set
  email = excluded.email,
  role = case
    when lower(excluded.email) = 'polirubroginiro@gmail.com' then 'admin'
    else public.profiles.role
  end;

create or replace view public.customers_with_balance
with (security_invoker = true)
as
select
  customers.id,
  customers.full_name,
  customers.phone,
  customers.dni,
  customers.created_at,
  coalesce(sum(sales.pending_amount), 0)::numeric(12, 2) as pending_balance
from public.customers
left join public.sales
  on sales.customer_id = customers.id
 and sales.status <> 'cancelado'
group by customers.id, customers.full_name, customers.phone, customers.dni, customers.created_at;

create or replace function public.register_sale(
  p_customer_id uuid,
  p_payment_method text,
  p_paid_amount numeric,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sale_id uuid;
  v_customer_id uuid := p_customer_id;
  v_total numeric(12, 2) := 0;
  v_paid numeric(12, 2) := coalesce(p_paid_amount, 0);
  v_pending numeric(12, 2) := 0;
  v_status text;
  v_item jsonb;
  v_product_id uuid;
  v_product_name text;
  v_quantity integer;
  v_unit_price numeric(12, 2);
  v_subtotal numeric(12, 2);
  v_product record;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'La venta no tiene productos.';
  end if;

  if p_payment_method not in ('cash', 'card', 'transfer', 'account') then
    raise exception 'Metodo de pago invalido.';
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;
    v_unit_price := (v_item->>'unit_price')::numeric;

    if v_quantity <= 0 or v_unit_price < 0 then
      raise exception 'Producto con cantidad o precio invalido.';
    end if;

    select id, name, stock
    into v_product
    from public.products
    where id = v_product_id
    for update;

    if not found then
      raise exception 'Producto no encontrado.';
    end if;

    if v_product.stock < v_quantity then
      raise exception 'Stock insuficiente.';
    end if;

    v_total := v_total + (v_quantity * v_unit_price);
  end loop;

  if p_payment_method <> 'account' then
    v_paid := v_total;
    v_pending := 0;
    v_status := 'pagado';
    v_customer_id := null;
  else
    if v_customer_id is null then
      raise exception 'La cuenta corriente requiere cliente.';
    end if;

    perform 1 from public.customers where id = v_customer_id;
    if not found then
      raise exception 'Cliente no encontrado.';
    end if;

    if v_paid < 0 or v_paid > v_total then
      raise exception 'Entrega invalida.';
    end if;

    v_pending := v_total - v_paid;
    v_status := case
      when v_pending = 0 then 'pagado'
      when v_paid > 0 then 'parcial'
      else 'pendiente'
    end;
  end if;

  insert into public.sales (customer_id, total, paid_amount, pending_amount, payment_method, status)
  values (v_customer_id, v_total, v_paid, v_pending, p_payment_method, v_status)
  returning id into v_sale_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;
    v_unit_price := (v_item->>'unit_price')::numeric;
    v_subtotal := v_quantity * v_unit_price;

    update public.products
    set
      stock = stock - v_quantity,
      stock_status = case
        when stock - v_quantity <= 0 then 'out_of_stock'
        when stock - v_quantity <= 3 then 'low_stock'
        else 'in_stock'
      end
    where id = v_product_id
    returning name into v_product_name;

    insert into public.sale_items (sale_id, product_id, product_name, quantity, unit_price, subtotal)
    values (
      v_sale_id,
      v_product_id,
      coalesce(nullif(v_item->>'product_name', ''), v_product_name),
      v_quantity,
      v_unit_price,
      v_subtotal
    );
  end loop;

  return v_sale_id;
end;
$$;

create or replace function public.record_account_payment(
  p_customer_id uuid,
  p_sale_id uuid,
  p_amount numeric,
  p_payment_method text,
  p_note text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment_id uuid;
  v_remaining numeric(12, 2) := p_amount;
  v_apply numeric(12, 2);
  v_sale record;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized';
  end if;

  if p_amount <= 0 then
    raise exception 'Monto invalido.';
  end if;

  if p_payment_method not in ('cash', 'card', 'transfer') then
    raise exception 'Metodo de pago invalido.';
  end if;

  perform 1 from public.customers where id = p_customer_id;
  if not found then
    raise exception 'Cliente no encontrado.';
  end if;

  insert into public.account_payments (customer_id, sale_id, amount, payment_method, note)
  values (p_customer_id, p_sale_id, p_amount, p_payment_method, p_note)
  returning id into v_payment_id;

  for v_sale in
    select id, pending_amount
    from public.sales
    where customer_id = p_customer_id
      and status in ('pendiente', 'parcial')
      and pending_amount > 0
      and (p_sale_id is null or id = p_sale_id)
    order by sale_date asc
    for update
  loop
    exit when v_remaining <= 0;
    v_apply := least(v_remaining, v_sale.pending_amount);

    update public.sales
    set
      paid_amount = paid_amount + v_apply,
      pending_amount = pending_amount - v_apply,
      status = case
        when pending_amount - v_apply <= 0 then 'pagado'
        when paid_amount + v_apply > 0 then 'parcial'
        else 'pendiente'
      end
    where id = v_sale.id;

    v_remaining := v_remaining - v_apply;
  end loop;

  if v_remaining > 0 then
    raise exception 'El pago supera la deuda pendiente.';
  end if;

  return v_payment_id;
end;
$$;

alter table public.customers enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.account_payments enable row level security;

grant usage on schema public to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.register_sale(uuid, text, numeric, jsonb) to authenticated;
grant execute on function public.record_account_payment(uuid, uuid, numeric, text, text) to authenticated;
grant select, insert, update, delete on public.customers to authenticated;
grant select, insert, update, delete on public.sales to authenticated;
grant select, insert, update, delete on public.sale_items to authenticated;
grant select, insert, update, delete on public.account_payments to authenticated;
grant select on public.customers_with_balance to authenticated;

revoke all on public.customers from anon;
revoke all on public.sales from anon;
revoke all on public.sale_items from anon;
revoke all on public.account_payments from anon;
revoke all on public.customers_with_balance from anon;

drop policy if exists "Admins can manage customers" on public.customers;
create policy "Admins can manage customers"
on public.customers
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Admins can manage sales" on public.sales;
create policy "Admins can manage sales"
on public.sales
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Admins can manage sale items" on public.sale_items;
create policy "Admins can manage sale items"
on public.sale_items
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Admins can manage account payments" on public.account_payments;
create policy "Admins can manage account payments"
on public.account_payments
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());
