alter table public.customers
  add column if not exists deleted_at timestamptz;

create index if not exists idx_customers_deleted_at
  on public.customers (deleted_at);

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
where customers.deleted_at is null
group by customers.id, customers.full_name, customers.phone, customers.dni, customers.created_at;

grant select on public.customers_with_balance to authenticated;
