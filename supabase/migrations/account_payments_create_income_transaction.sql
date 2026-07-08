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
