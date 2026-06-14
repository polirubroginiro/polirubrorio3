create extension if not exists "pgcrypto";

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text default '',
  price numeric(12, 2) not null default 0 check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text default '',
  category_id uuid not null references public.categories(id) on delete restrict,
  stock_status text not null default 'in_stock' check (stock_status in ('in_stock', 'low_stock', 'out_of_stock')),
  is_featured boolean not null default false,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('income', 'expense')),
  title text not null,
  description text default '',
  amount numeric(12, 2) not null check (amount > 0),
  date date not null default current_date,
  category text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.business_settings (
  id uuid primary key default gen_random_uuid(),
  business_name text not null,
  slogan text default '',
  whatsapp text not null,
  instagram text default '',
  address text default '',
  opening_hours text default '',
  hero_title text not null,
  hero_subtitle text default '',
  about_text text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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

alter table public.products
  add column if not exists stock integer not null default 0 check (stock >= 0);

alter table public.products
  alter column description drop not null,
  alter column description set default '';

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    new.email,
    case
      when lower(new.email) = 'polirubroginiro@gmail.com' then 'admin'
      else coalesce(new.raw_app_meta_data->>'role', 'user')
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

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

update public.profiles profiles
set
  email = users.email,
  role = 'admin'
from auth.users users
where profiles.id = users.id
  and lower(users.email) = 'polirubroginiro@gmail.com';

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

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

drop trigger if exists business_settings_set_updated_at on public.business_settings;
create trigger business_settings_set_updated_at
before update on public.business_settings
for each row execute function public.set_updated_at();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.transactions enable row level security;
alter table public.business_settings enable row level security;
alter table public.customers enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.account_payments enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

grant usage on schema public to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant select on public.profiles to authenticated;
grant select on public.categories to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.business_settings to anon, authenticated;
grant select, insert, update, delete on public.customers to authenticated;
grant select, insert, update, delete on public.sales to authenticated;
grant select, insert, update, delete on public.sale_items to authenticated;
grant select, insert, update, delete on public.account_payments to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant insert, update, delete on public.categories to authenticated;
grant insert, update, delete on public.products to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;
revoke insert, delete on public.business_settings from authenticated;
grant update on public.business_settings to authenticated;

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

grant select on public.customers_with_balance to authenticated;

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
  v_total numeric(12, 2) := 0;
  v_paid numeric(12, 2) := coalesce(p_paid_amount, 0);
  v_pending numeric(12, 2) := 0;
  v_status text;
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_unit_price numeric(12, 2);
  v_subtotal numeric(12, 2);
  v_product record;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized';
  end if;

  if jsonb_array_length(p_items) = 0 then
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
    v_subtotal := (v_item->>'subtotal')::numeric;

    if v_quantity <= 0 then
      raise exception 'Cantidad invalida.';
    end if;

    select id, name, stock
    into v_product
    from public.products
    where id = v_product_id
    for update;

    if not found or v_product.stock < v_quantity then
      raise exception 'Stock insuficiente.';
    end if;

    v_total := v_total + v_subtotal;
  end loop;

  if p_payment_method <> 'account' then
    v_paid := v_total;
    v_pending := 0;
    v_status := 'pagado';
    p_customer_id := null;
  else
    if p_customer_id is null then
      raise exception 'La cuenta corriente requiere cliente.';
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
  values (p_customer_id, v_total, v_paid, v_pending, p_payment_method, v_status)
  returning id into v_sale_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;
    v_unit_price := (v_item->>'unit_price')::numeric;
    v_subtotal := (v_item->>'subtotal')::numeric;

    update public.products
    set stock = stock - v_quantity,
        stock_status = case when stock - v_quantity <= 0 then 'out_of_stock' else stock_status end
    where id = v_product_id;

    insert into public.sale_items (sale_id, product_id, product_name, quantity, unit_price, subtotal)
    values (
      v_sale_id,
      v_product_id,
      coalesce(v_item->>'product_name', ''),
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

  insert into public.account_payments (customer_id, sale_id, amount, payment_method, note)
  values (p_customer_id, p_sale_id, p_amount, p_payment_method, p_note)
  returning id into v_payment_id;

  for v_sale in
    select id, pending_amount
    from public.sales
    where customer_id = p_customer_id
      and status in ('pendiente', 'parcial')
      and (p_sale_id is null or id = p_sale_id)
    order by sale_date asc
    for update
  loop
    exit when v_remaining <= 0;
    v_apply := least(v_remaining, v_sale.pending_amount);
    update public.sales
    set paid_amount = paid_amount + v_apply,
        pending_amount = pending_amount - v_apply,
        status = case
          when pending_amount - v_apply <= 0 then 'pagado'
          when paid_amount + v_apply > 0 then 'parcial'
          else 'pendiente'
        end
    where id = v_sale.id;
    v_remaining := v_remaining - v_apply;
  end loop;

  return v_payment_id;
end;
$$;

grant execute on function public.register_sale(uuid, text, numeric, jsonb) to authenticated;
grant execute on function public.record_account_payment(uuid, uuid, numeric, text, text) to authenticated;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
on public.profiles
for select
to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists "Admins can manage profiles" on public.profiles;
create policy "Admins can manage profiles"
on public.profiles
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
on public.categories
for select
to anon, authenticated
using (true);

drop policy if exists "Admins can insert categories" on public.categories;
drop policy if exists "Admins can update categories" on public.categories;
drop policy if exists "Admins can delete categories" on public.categories;
drop policy if exists "Public can read visible products" on public.products;
drop policy if exists "Public can read products" on public.products;
create policy "Public can read products"
on public.products
for select
to anon, authenticated
using (true);

drop policy if exists "Admins can insert products" on public.products;
drop policy if exists "Admins can update products" on public.products;
drop policy if exists "Admins can delete products" on public.products;
drop policy if exists "Public can read settings" on public.business_settings;
create policy "Public can read settings"
on public.business_settings
for select
to anon, authenticated
using (true);

drop policy if exists "Admins can update settings" on public.business_settings;
drop policy if exists "Admins can manage categories" on public.categories;
create policy "Admins can insert categories"
on public.categories
for insert
to authenticated
with check (public.is_admin());

create policy "Admins can update categories"
on public.categories
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "Admins can delete categories"
on public.categories
for delete
to authenticated
using (public.is_admin());

drop policy if exists "Admins can manage products" on public.products;
create policy "Admins can insert products"
on public.products
for insert
to authenticated
with check (public.is_admin());

create policy "Admins can update products"
on public.products
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "Admins can delete products"
on public.products
for delete
to authenticated
using (public.is_admin());

drop policy if exists "Admins can manage transactions" on public.transactions;
create policy "Admins can manage transactions"
on public.transactions
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Admins can manage settings" on public.business_settings;
create policy "Admins can update settings"
on public.business_settings
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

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

drop policy if exists "Public can read product images" on storage.objects;
create policy "Public can read product images"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'product-images');

drop policy if exists "Admins can upload product images" on storage.objects;
create policy "Admins can upload product images"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins can update product images" on storage.objects;
create policy "Admins can update product images"
on storage.objects
for update
to authenticated
using (bucket_id = 'product-images' and public.is_admin())
with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins can delete product images" on storage.objects;
create policy "Admins can delete product images"
on storage.objects
for delete
to authenticated
using (bucket_id = 'product-images' and public.is_admin());

insert into public.categories (name, slug) values
  ('Hogar', 'hogar'),
  ('Bazar', 'bazar'),
  ('Juguetes', 'juguetes'),
  ('Blanqueria', 'blanqueria'),
  ('Limpieza', 'limpieza'),
  ('Ofertas', 'ofertas')
on conflict (slug) do nothing;

insert into public.business_settings (
  business_name,
  slogan,
  whatsapp,
  instagram,
  address,
  opening_hours,
  hero_title,
  hero_subtitle,
  about_text
)
select
  'Polirubro Rocio',
  'Variedad, buenos precios y atencion personalizada',
  '3571638022',
  'polirubrorio3',
  'Rio Tercero, Cordoba',
  'Lunes a sabado de 9:00 a 20:00',
  'Todo lo que necesitas, en un solo lugar',
  'Articulos para el hogar, bazar, juguetes, blanqueria y productos de limpieza con atencion personalizada y buenos precios.',
  'Somos un polirubro de cercania con productos para la casa, regalos, limpieza, bazar y novedades. Te asesoramos por WhatsApp para que encuentres justo lo que necesitas.'
where not exists (select 1 from public.business_settings);
