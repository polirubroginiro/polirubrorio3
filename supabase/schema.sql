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
grant select, insert, update, delete on public.profiles to authenticated;
grant insert, update, delete on public.categories to authenticated;
grant insert, update, delete on public.products to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;
revoke insert, delete on public.business_settings from authenticated;
grant update on public.business_settings to authenticated;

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
