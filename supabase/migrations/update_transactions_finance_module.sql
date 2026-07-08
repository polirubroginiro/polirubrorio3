alter table public.transactions
  add column if not exists concept text,
  add column if not exists note text,
  add column if not exists transaction_date timestamptz default now(),
  add column if not exists payment_method text default 'cash',
  add column if not exists customer_id uuid,
  add column if not exists sale_id uuid;

update public.transactions
set
  concept = coalesce(concept, title),
  note = coalesce(note, description),
  transaction_date = coalesce(transaction_date, date::timestamptz),
  payment_method = coalesce(payment_method, 'cash');

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'transactions_customer_id_fkey'
  ) then
    alter table public.transactions
      add constraint transactions_customer_id_fkey foreign key (customer_id) references public.customers(id);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'transactions_sale_id_fkey'
  ) then
    alter table public.transactions
      add constraint transactions_sale_id_fkey foreign key (sale_id) references public.sales(id);
  end if;
end $$;

create index if not exists idx_transactions_transaction_date on public.transactions (transaction_date desc);
create index if not exists idx_transactions_payment_method on public.transactions (payment_method);
create index if not exists idx_transactions_customer_id on public.transactions (customer_id);
create index if not exists idx_transactions_sale_id on public.transactions (sale_id);
