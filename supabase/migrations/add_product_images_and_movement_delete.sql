create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product_id on public.product_images (product_id, sort_order);

alter table public.product_images enable row level security;

grant select on public.product_images to anon, authenticated;
grant insert, update, delete on public.product_images to authenticated;

drop policy if exists "Public can read product images data" on public.product_images;
create policy "Public can read product images data"
on public.product_images
for select
to anon, authenticated
using (true);

drop policy if exists "Admins can manage product images data" on public.product_images;
create policy "Admins can manage product images data"
on public.product_images
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create or replace function public.delete_sale_movement(p_sale_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item record;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized';
  end if;

  perform 1 from public.sales where id = p_sale_id for update;
  if not found then
    raise exception 'Venta no encontrada.';
  end if;

  for v_item in
    select product_id, quantity
    from public.sale_items
    where sale_id = p_sale_id
      and product_id is not null
  loop
    update public.products
    set
      stock = stock + v_item.quantity,
      stock_status = case
        when stock + v_item.quantity <= 0 then 'out_of_stock'
        when stock + v_item.quantity <= 3 then 'low_stock'
        else 'in_stock'
      end
    where id = v_item.product_id;
  end loop;

  delete from public.account_payments where sale_id = p_sale_id;
  delete from public.sales where id = p_sale_id;
end;
$$;

create or replace function public.delete_account_payment_movement(p_payment_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment record;
  v_remaining numeric(12, 2);
  v_revert numeric(12, 2);
  v_sale record;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized';
  end if;

  select *
  into v_payment
  from public.account_payments
  where id = p_payment_id
  for update;

  if not found then
    raise exception 'Pago no encontrado.';
  end if;

  v_remaining := v_payment.amount;
  delete from public.account_payments where id = p_payment_id;

  for v_sale in
    select id, paid_amount
    from public.sales
    where customer_id = v_payment.customer_id
      and payment_method = 'account'
      and status <> 'cancelado'
      and paid_amount > 0
      and (v_payment.sale_id is null or id = v_payment.sale_id)
    order by sale_date desc
    for update
  loop
    exit when v_remaining <= 0;
    v_revert := least(v_remaining, v_sale.paid_amount);

    update public.sales
    set
      paid_amount = paid_amount - v_revert,
      pending_amount = pending_amount + v_revert,
      status = case
        when paid_amount - v_revert <= 0 then 'pendiente'
        else 'parcial'
      end
    where id = v_sale.id;

    v_remaining := v_remaining - v_revert;
  end loop;
end;
$$;

grant execute on function public.delete_sale_movement(uuid) to authenticated;
grant execute on function public.delete_account_payment_movement(uuid) to authenticated;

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
  v_customer_name text;
  v_pending_total numeric(12, 2);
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

  select full_name
  into v_customer_name
  from public.customers
  where id = p_customer_id;
  if not found then
    raise exception 'Cliente no encontrado.';
  end if;

  select coalesce(sum(pending_amount), 0)
  into v_pending_total
  from public.sales
  where customer_id = p_customer_id
    and status in ('pendiente', 'parcial')
    and pending_amount > 0
    and (p_sale_id is null or id = p_sale_id);

  if p_amount > v_pending_total then
    raise exception 'El pago supera la deuda pendiente.';
  end if;

  insert into public.account_payments (customer_id, sale_id, amount, payment_method, note)
  values (p_customer_id, p_sale_id, p_amount, p_payment_method, p_note)
  returning id into v_payment_id;

  insert into public.transactions (
    type,
    title,
    concept,
    description,
    note,
    amount,
    date,
    transaction_date,
    category,
    payment_method,
    customer_id,
    sale_id
  )
  values (
    'income',
    'Pago cuenta corriente - ' || v_customer_name,
    'Pago cuenta corriente - ' || v_customer_name,
    coalesce(p_note, ''),
    coalesce(p_note, ''),
    p_amount,
    current_date,
    now(),
    'Cuenta corriente',
    p_payment_method,
    p_customer_id,
    p_sale_id
  );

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

  return v_payment_id;
end;
$$;

grant execute on function public.record_account_payment(uuid, uuid, numeric, text, text) to authenticated;
