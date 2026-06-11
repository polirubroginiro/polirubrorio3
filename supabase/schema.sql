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

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.transactions enable row level security;
alter table public.business_settings enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.categories to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.business_settings to anon, authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;
grant select, insert, update, delete on public.business_settings to authenticated;

drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
on public.categories
for select
to anon, authenticated
using (true);

drop policy if exists "Public can read visible products" on public.products;
create policy "Public can read visible products"
on public.products
for select
to anon, authenticated
using (is_visible = true or auth.role() = 'authenticated');

drop policy if exists "Public can read settings" on public.business_settings;
create policy "Public can read settings"
on public.business_settings
for select
to anon, authenticated
using (true);

drop policy if exists "Admins can manage categories" on public.categories;
create policy "Admins can manage categories"
on public.categories
for all
to authenticated
using (true)
with check (true);

drop policy if exists "Admins can manage products" on public.products;
create policy "Admins can manage products"
on public.products
for all
to authenticated
using (true)
with check (true);

drop policy if exists "Admins can manage transactions" on public.transactions;
create policy "Admins can manage transactions"
on public.transactions
for all
to authenticated
using (true)
with check (true);

drop policy if exists "Admins can manage settings" on public.business_settings;
create policy "Admins can manage settings"
on public.business_settings
for all
to authenticated
using (true)
with check (true);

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
  '3571000000',
  'polirubrorio3',
  'Rio Tercero, Cordoba',
  'Lunes a sabado de 9:00 a 20:00',
  'Todo lo que necesitas, en un solo lugar',
  'Articulos para el hogar, bazar, juguetes, blanqueria y productos de limpieza con atencion personalizada y buenos precios.',
  'Somos un polirubro de cercania con productos para la casa, regalos, limpieza, bazar y novedades. Te asesoramos por WhatsApp para que encuentres justo lo que necesitas.'
where not exists (select 1 from public.business_settings);
