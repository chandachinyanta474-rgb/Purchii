-- Managed marketplace category taxonomy with public read access to active categories
-- and admin-only writes. Seed names match the initial application catalogue.
create table if not exists public.marketplace_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  short_name text not null,
  image_url text not null default '',
  subcategories jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marketplace_categories_name_nonempty check (length(trim(name)) between 2 and 80),
  constraint marketplace_categories_short_name_nonempty check (length(trim(short_name)) between 2 and 24),
  constraint marketplace_categories_subcategories_array check (jsonb_typeof(subcategories) = 'array')
);
alter table public.marketplace_categories enable row level security;
grant select on public.marketplace_categories to anon, authenticated;
grant insert, update, delete on public.marketplace_categories to authenticated;
drop policy if exists "Public can view active marketplace categories" on public.marketplace_categories;
create policy "Public can view active marketplace categories" on public.marketplace_categories
for select to anon, authenticated using (is_active or public.is_marketplace_admin());
drop policy if exists "Admins manage marketplace categories" on public.marketplace_categories;
create policy "Admins manage marketplace categories" on public.marketplace_categories
for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
insert into public.marketplace_categories (name,short_name,image_url,subcategories,is_active,sort_order) values
('Phones & Technology','Tech','https://images.pexels.com/photos/18311088/pexels-photo-18311088.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','["Phones","Laptops","Accessories"]'::jsonb,true,10),
('Electronics & Appliances','Appliances','https://images.pexels.com/photos/36573009/pexels-photo-36573009.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','["Kitchen appliances","Audio","Home office"]'::jsonb,true,20),
('Fashion & Clothing','Fashion','https://images.pexels.com/photos/34187112/pexels-photo-34187112.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','["Women","Men","Traditional wear"]'::jsonb,true,30),
('Home & Living','Home','https://images.pexels.com/photos/38609262/pexels-photo-38609262.png?auto=compress&cs=tinysrgb&h=650&w=940','["Furniture","Decor","Kitchen"]'::jsonb,true,40),
('Cars & Vehicles','Cars','https://images.unsplash.com/photo-1642130204821-74126d1cb88e?auto=format&fit=crop&w=1100&q=85','["Cars","SUVs","Pickup trucks","Commercial vehicles","Motorcycles"]'::jsonb,true,50),
('Beauty & Personal Care','Beauty','https://images.pexels.com/photos/39929278/pexels-photo-39929278.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','["Skincare","Haircare","Fragrance"]'::jsonb,true,60),
('Sports & Outdoors','Sports','https://images.pexels.com/photos/62689/pexels-photo-62689.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','["Fitness","Outdoor","Team sports"]'::jsonb,true,70),
('Automotive','Auto','https://images.pexels.com/photos/12935120/pexels-photo-12935120.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','["Parts","Accessories","Care"]'::jsonb,true,80),
('Groceries & Essentials','Essentials','https://images.pexels.com/photos/35443238/pexels-photo-35443238.png?auto=compress&cs=tinysrgb&h=650&w=940','["Pantry","Household","Baby"]'::jsonb,true,90),
('Business & Wholesale','Wholesale','https://images.pexels.com/photos/62689/pexels-photo-62689.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','["Office","Stock lots","Packaging"]'::jsonb,true,100)
on conflict (name) do update set short_name=excluded.short_name,image_url=excluded.image_url,subcategories=excluded.subcategories,sort_order=excluded.sort_order,updated_at=now();
