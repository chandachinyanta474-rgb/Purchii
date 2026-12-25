-- Purchii: single-owner retail catalogue and private supplier management.
-- This migration is intentionally additive. It does not delete legacy marketplace data.

create table if not exists public.store_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.store_products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  category text not null,
  short_description text not null default '',
  description text not null default '',
  price_zmw numeric(12,2) not null check (price_zmw > 0),
  compare_at_price_zmw numeric(12,2) check (compare_at_price_zmw is null or compare_at_price_zmw >= price_zmw),
  image_url text,
  gallery_urls text[] not null default '{}',
  featured boolean not null default false,
  is_active boolean not null default false,
  fulfilment_type text not null default 'dropship' check (fulfilment_type in ('dropship','local_stock')),
  availability_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.store_suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_name text,
  email text,
  phone text,
  website text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.store_product_costs (
  product_id uuid primary key references public.store_products(id) on delete cascade,
  supplier_id uuid references public.store_suppliers(id) on delete set null,
  unit_cost_zmw numeric(12,2),
  shipping_cost_zmw numeric(12,2) not null default 0,
  other_cost_zmw numeric(12,2) not null default 0,
  updated_at timestamptz not null default now(),
  check (unit_cost_zmw is null or unit_cost_zmw >= 0),
  check (shipping_cost_zmw >= 0),
  check (other_cost_zmw >= 0)
);

alter table public.store_admins enable row level security;
alter table public.store_products enable row level security;
alter table public.store_suppliers enable row level security;
alter table public.store_product_costs enable row level security;

create policy "Store admins can read their own access row"
on public.store_admins for select to authenticated
using (user_id = (select auth.uid()));

create policy "Public can view active Purchii products"
on public.store_products for select to anon, authenticated
using (is_active = true);

create policy "Purchii admins manage products"
on public.store_products for all to authenticated
using (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())))
with check (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())));

create policy "Purchii admins manage suppliers"
on public.store_suppliers for all to authenticated
using (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())))
with check (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())));

create policy "Purchii admins manage private product costs"
on public.store_product_costs for all to authenticated
using (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())))
with check (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())));

grant select on public.store_products to anon, authenticated;
grant all on public.store_products to authenticated;
grant select on public.store_admins to authenticated;
grant all on public.store_suppliers to authenticated;
grant all on public.store_product_costs to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('purchii-products', 'purchii-products', true, 8388608, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do nothing;

create policy "Public can view Purchii product images"
on storage.objects for select to anon, authenticated
using (bucket_id = 'purchii-products');

create policy "Purchii admins upload product images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'purchii-products'
  and exists (select 1 from public.store_admins a where a.user_id = (select auth.uid()))
);

create policy "Purchii admins update product images"
on storage.objects for update to authenticated
using (
  bucket_id = 'purchii-products'
  and exists (select 1 from public.store_admins a where a.user_id = (select auth.uid()))
)
with check (
  bucket_id = 'purchii-products'
  and exists (select 1 from public.store_admins a where a.user_id = (select auth.uid()))
);

create policy "Purchii admins delete product images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'purchii-products'
  and exists (select 1 from public.store_admins a where a.user_id = (select auth.uid()))
);
