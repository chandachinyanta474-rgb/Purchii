-- PURCHII initial marketplace schema
-- Prepared for the dedicated PURCHII Supabase project. Do not apply to NIRA/ZIN databases.
create extension if not exists pgcrypto;

create type public.account_role as enum ('customer', 'seller', 'admin');
create type public.listing_status as enum ('draft', 'pending_review', 'published', 'rejected', 'archived');
create type public.order_status as enum ('placed', 'accepted', 'processing', 'ready_for_pickup', 'shipped', 'delivered', 'cancelled', 'disputed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  avatar_url text,
  role public.account_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete cascade,
  name text not null,
  slug text not null unique,
  description text not null default '',
  phone text,
  email text,
  town text not null,
  province text not null,
  logo_url text,
  cover_url text,
  status text not null default 'pending_review' check (status in ('pending_review','active','suspended','rejected')),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  title text not null,
  slug text not null,
  description text not null default '',
  category text not null,
  subcategory text,
  price_zmw numeric(14,2) not null check (price_zmw >= 0),
  compare_at_zmw numeric(14,2) check (compare_at_zmw is null or compare_at_zmw >= price_zmw),
  quantity_available integer not null default 0 check (quantity_available >= 0),
  condition text not null default 'new' check (condition in ('new','pre_owned','refurbished')),
  status public.listing_status not null default 'draft',
  is_featured boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(store_id, slug)
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null,
  alt_text text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique(product_id, storage_path)
);

-- Vehicle-specific attributes live separately so ordinary products remain clean.
create table public.vehicle_details (
  product_id uuid primary key references public.products(id) on delete cascade,
  make text not null,
  model text not null,
  trim text,
  year smallint not null check (year between 1950 and 2100),
  mileage_km integer check (mileage_km is null or mileage_km >= 0),
  transmission text check (transmission is null or transmission in ('manual','automatic','cvt','other')),
  fuel_type text check (fuel_type is null or fuel_type in ('petrol','diesel','hybrid','electric','other')),
  body_type text,
  engine_capacity text,
  colour text,
  viewing_town text not null,
  negotiable boolean not null default false
);

-- Vehicle ownership and inspection evidence is private to the store owner and admins.
-- Never expose VIN fragments or verification notes through the public vehicle listing.
create table public.vehicle_verification_records (
  product_id uuid primary key references public.products(id) on delete cascade,
  registration_status text,
  vin_last_six text check (vin_last_six is null or vin_last_six ~ '^[A-Za-z0-9]{6}
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  recipient_name text not null,
  phone text not null,
  address_line text not null,
  landmark text,
  town text not null,
  province text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  buyer_id uuid not null references public.profiles(id),
  status public.order_status not null default 'placed',
  subtotal_zmw numeric(14,2) not null check (subtotal_zmw >= 0),
  delivery_fee_zmw numeric(14,2) not null default 0 check (delivery_fee_zmw >= 0),
  total_zmw numeric(14,2) not null check (total_zmw >= 0),
  payment_method text not null default 'cash_on_delivery',
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed','refunded','not_required')),
  delivery_address jsonb not null,
  buyer_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  store_id uuid not null references public.stores(id),
  product_title text not null,
  unit_price_zmw numeric(14,2) not null check (unit_price_zmw >= 0),
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now()
);

-- One order may contain items from multiple stores. This join table lets each seller
-- read the shared order header without exposing other sellers' orders.
create table public.order_sellers (
  order_id uuid not null references public.orders(id) on delete cascade,
  store_id uuid not null references public.stores(id),
  seller_status text not null default 'new' check (seller_status in ('new','accepted','processing','ready_for_pickup','shipped','delivered')),
  updated_at timestamptz not null default now(),
  primary key (order_id, store_id)
);

create table public.wishlists (
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, product_id)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  order_item_id uuid references public.order_items(id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  body text not null default '',
  status text not null default 'published' check (status in ('published','hidden','under_review')),
  created_at timestamptz not null default now(),
  unique(product_id, buyer_id, order_item_id)
);

create table public.seller_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  proposed_store_name text not null,
  contact_phone text not null,
  contact_email text,
  town text not null,
  province text not null,
  business_description text not null default '',
  document_status text not null default 'not_submitted' check (document_status in ('not_submitted','submitted','under_review','approved','rejected')),
  review_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open','in_progress','resolved','closed')),
  created_at timestamptz not null default now()
);

create index products_catalogue_idx on public.products(status, category, created_at desc);
create index products_store_idx on public.products(store_id, status);
create index vehicle_search_idx on public.vehicle_details(make, model, year, viewing_town);
create index orders_buyer_idx on public.orders(buyer_id, created_at desc);
create index order_items_store_idx on public.order_items(store_id, order_id);
create index order_sellers_store_idx on public.order_sellers(store_id, order_id);
create index applications_review_idx on public.seller_applications(document_status, created_at);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger stores_updated_at before update on public.stores for each row execute function public.set_updated_at();
create trigger products_updated_at before update on public.products for each row execute function public.set_updated_at();
create trigger orders_updated_at before update on public.orders for each row execute function public.set_updated_at();
create trigger applications_updated_at before update on public.seller_applications for each row execute function public.set_updated_at();

create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;
revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;
create trigger auth_user_profile_created after insert on auth.users for each row execute function public.create_profile_for_new_user();

-- Protect the role field: customers cannot promote themselves to seller/admin.
create or replace function public.prevent_self_role_change()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.role is distinct from old.role and not public.is_marketplace_admin() then
    raise exception 'Account roles can only be changed by marketplace administrators';
  end if;
  return new;
end;
$$;
create trigger profiles_role_guard before update on public.profiles for each row execute function public.prevent_self_role_change();

-- Only a marketplace administrator (assigned through trusted app_metadata) can
-- approve stores, publish listings, feature products, or change account roles.
create or replace function public.is_marketplace_admin()
returns boolean language sql stable set search_path = '' as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;
revoke all on function public.is_marketplace_admin() from public;
grant execute on function public.is_marketplace_admin() to authenticated;

create or replace function public.guard_store_approval()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not public.is_marketplace_admin()
     and (new.status is distinct from old.status or new.verified_at is distinct from old.verified_at) then
    raise exception 'Only marketplace administrators can approve or verify stores';
  end if;
  return new;
end;
$$;
create trigger stores_approval_guard before update on public.stores for each row execute function public.guard_store_approval();

create or replace function public.guard_product_publication()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not public.is_marketplace_admin() then
    if new.status is distinct from old.status and new.status in ('published','rejected') then
      raise exception 'Only marketplace administrators can publish or reject listings';
    end if;
    if new.is_featured is distinct from old.is_featured then
      raise exception 'Only marketplace administrators can feature listings';
    end if;
  end if;
  return new;
end;
$$;
create trigger products_publication_guard before update on public.products for each row execute function public.guard_product_publication();

alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.vehicle_details enable row level security;
alter table public.vehicle_verification_records enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_sellers enable row level security;
alter table public.wishlists enable row level security;
alter table public.reviews enable row level security;
alter table public.seller_applications enable row level security;
alter table public.support_requests enable row level security;

create policy "Profiles are readable by their owner" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "Users update their own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Active stores are public" on public.stores for select to anon, authenticated using (status = 'active' or owner_id = (select auth.uid()));
create policy "Owners create stores" on public.stores for insert to authenticated with check (owner_id = (select auth.uid()) and status = 'pending_review' and verified_at is null);
create policy "Owners update stores" on public.stores for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "Published products are public" on public.products for select to anon, authenticated using (status = 'published' or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy "Store owners create products" on public.products for insert to authenticated with check (status in ('draft','pending_review') and is_featured = false and exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid()) and s.status = 'active'));
create policy "Store owners update products" on public.products for update to authenticated using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid()))) with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy "Store owners delete products" on public.products for delete to authenticated using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));

create policy "Product images follow product visibility" on public.product_images for select to anon, authenticated using (exists (select 1 from public.products p where p.id = product_id and (p.status = 'published' or exists (select 1 from public.stores s where s.id = p.store_id and s.owner_id = (select auth.uid())))));
create policy "Store owners manage product images" on public.product_images for all to authenticated using (exists (select 1 from public.products p join public.stores s on s.id = p.store_id where p.id = product_id and s.owner_id = (select auth.uid())) ) with check (exists (select 1 from public.products p join public.stores s on s.id = p.store_id where p.id = product_id and s.owner_id = (select auth.uid())));

create policy "Vehicle details follow product visibility" on public.vehicle_details for select to anon, authenticated using (exists (select 1 from public.products p where p.id = product_id and (p.status = 'published' or exists (select 1 from public.stores s where s.id = p.store_id and s.owner_id = (select auth.uid())))));
create policy "Store owners manage private vehicle verification" on public.vehicle_verification_records for all to authenticated using (exists (select 1 from public.products p join public.stores s on s.id = p.store_id where p.id = product_id and s.owner_id = (select auth.uid()))) with check (exists (select 1 from public.products p join public.stores s on s.id = p.store_id where p.id = product_id and s.owner_id = (select auth.uid())));
create policy "Store owners manage vehicle details" on public.vehicle_details for all to authenticated using (exists (select 1 from public.products p join public.stores s on s.id = p.store_id where p.id = product_id and s.owner_id = (select auth.uid())) ) with check (exists (select 1 from public.products p join public.stores s on s.id = p.store_id where p.id = product_id and s.owner_id = (select auth.uid())));

create policy "Users manage their addresses" on public.addresses for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Buyers and participating sellers view orders" on public.orders for select to authenticated using (
  buyer_id = (select auth.uid())
  or exists (select 1 from public.order_sellers os join public.stores s on s.id = os.store_id where os.order_id = orders.id and s.owner_id = (select auth.uid()))
);
-- Direct client-side order writes are deliberately disabled. Checkout must be implemented
-- through a server-validated transaction that recalculates prices and reserves stock.
create policy "Buyers view their order items" on public.order_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and o.buyer_id = (select auth.uid())) or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy "Store owners view their order associations" on public.order_sellers for select to authenticated using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy "Users manage their wishlist" on public.wishlists for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Published reviews are public" on public.reviews for select to anon, authenticated using (status = 'published' or buyer_id = (select auth.uid()));
create policy "Buyers review delivered purchases" on public.reviews for insert to authenticated with check (buyer_id = (select auth.uid()) and status = 'published' and exists (select 1 from public.orders o join public.order_items oi on oi.order_id = o.id where o.buyer_id = (select auth.uid()) and o.status = 'delivered' and oi.id = order_item_id and oi.product_id = reviews.product_id));
create policy "Users view their applications" on public.seller_applications for select to authenticated using (user_id = (select auth.uid()));
create policy "Users submit applications" on public.seller_applications for insert to authenticated with check (user_id = (select auth.uid()) and document_status = 'not_submitted' and review_notes is null);
create policy "Users view their support requests" on public.support_requests for select to authenticated using (user_id = (select auth.uid()));
create policy "Users create support requests" on public.support_requests for insert to authenticated with check (
  user_id = (select auth.uid()) and (order_id is null or exists (select 1 from public.orders o where o.id = order_id and o.buyer_id = (select auth.uid())))
);

-- Admin console access is based on trusted app_metadata, never a client-editable profile field.
create policy "Admins manage profiles" on public.profiles for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage stores" on public.stores for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage products" on public.products for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage product images" on public.product_images for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage vehicle details" on public.vehicle_details for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage private vehicle verification" on public.vehicle_verification_records for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage addresses" on public.addresses for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage orders" on public.orders for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage order items" on public.order_items for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage order seller associations" on public.order_sellers for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage wishlists" on public.wishlists for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage reviews" on public.reviews for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage seller applications" on public.seller_applications for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage support requests" on public.support_requests for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());

grant usage on schema public to anon, authenticated;
grant select on public.stores, public.products, public.product_images, public.vehicle_details, public.reviews to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.stores, public.products, public.product_images, public.vehicle_details, public.addresses, public.wishlists to authenticated;
grant select, insert, update, delete on public.vehicle_verification_records to authenticated;
grant select on public.orders, public.order_items, public.order_sellers to authenticated;
grant insert, update, delete on public.order_sellers to authenticated;
-- RLS policies below restrict write access on these tables to trusted admins.
-- Buyers and sellers cannot write order headers/items directly from the browser.
grant insert, update, delete on public.orders, public.order_items, public.seller_applications, public.support_requests, public.reviews to authenticated;

-- Product images are public to view but private to upload/manage. Each seller's
-- objects must live under a first-level folder matching their authenticated user ID.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "Public can view product images" on storage.objects
for select to anon, authenticated using (bucket_id = 'product-images');

create policy "Sellers upload own product images" on storage.objects
for insert to authenticated with check (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Sellers update own product images" on storage.objects
for update to authenticated using (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
) with check (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Sellers delete own product images" on storage.objects
for delete to authenticated using (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);


-- Secure cash-on-delivery checkout. The browser sends product IDs and quantities only;
-- the database recalculates prices, checks active stores, locks stock rows and creates
-- the complete multi-seller order atomically. Delivery charges remain zero until a
-- real delivery pricing policy is configured.
create or replace function public.place_order(
  p_items jsonb,
  p_delivery_address jsonb,
  p_buyer_note text default null
)
returns table (order_id uuid, order_number text, total_zmw numeric)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_buyer_id uuid := auth.uid();
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric(14,2) := 0;
  v_item record;
  v_product public.products%rowtype;
begin
  if v_buyer_id is null then
    raise exception 'Sign in before placing an order';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Order items must be provided as a JSON array';
  end if;
  if jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'An order must contain between 1 and 30 product lines';
  end if;

  if p_delivery_address is null or jsonb_typeof(p_delivery_address) <> 'object' then
    raise exception 'A delivery address object is required';
  end if;
  if coalesce(trim(p_delivery_address->>'recipient_name'), '') = ''
     or coalesce(trim(p_delivery_address->>'phone'), '') = ''
     or coalesce(trim(p_delivery_address->>'address_line'), '') = ''
     or coalesce(trim(p_delivery_address->>'town'), '') = ''
     or coalesce(trim(p_delivery_address->>'province'), '') = '' then
    raise exception 'A complete delivery address is required';
  end if;

  -- Aggregate duplicate product IDs so a cart cannot bypass stock checks by
  -- repeating the same product on multiple JSON lines.
  for v_item in
    select x.product_id, sum(x.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    group by x.product_id
    order by x.product_id
  loop
    if v_item.product_id is null or v_item.quantity is null or v_item.quantity < 1 then
      raise exception 'Every order line requires a valid product and positive quantity';
    end if;

    select p.* into v_product
    from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = v_item.product_id
      and p.status = 'published'
      and s.status = 'active'
      and p.category not in ('Cars & Vehicles','Cars','SUVs')
      and not exists (select 1 from public.vehicle_details vd where vd.product_id = p.id)
    for update of p;

    if not found then
      raise exception 'A product is no longer available';
    end if;
    if v_product.quantity_available < v_item.quantity then
      raise exception 'Insufficient stock for %', v_product.title;
    end if;

    v_subtotal := v_subtotal + (v_product.price_zmw * v_item.quantity);
  end loop;

  v_order_id := gen_random_uuid();
  v_order_number := 'PUR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));

  insert into public.orders (
    id, order_number, buyer_id, status, subtotal_zmw, delivery_fee_zmw,
    total_zmw, payment_method, payment_status, delivery_address, buyer_note
  ) values (
    v_order_id, v_order_number, v_buyer_id, 'placed', v_subtotal, 0,
    v_subtotal, 'cash_on_delivery', 'pending', p_delivery_address,
    nullif(trim(coalesce(p_buyer_note, '')), '')
  );

  for v_item in
    select x.product_id, sum(x.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    group by x.product_id
    order by x.product_id
  loop
    select p.* into v_product
    from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = v_item.product_id
      and p.status = 'published'
      and s.status = 'active'
      and p.category not in ('Cars & Vehicles','Cars','SUVs')
      and not exists (select 1 from public.vehicle_details vd where vd.product_id = p.id)
    for update of p;

    insert into public.order_items (
      order_id, product_id, store_id, product_title, unit_price_zmw, quantity
    ) values (
      v_order_id, v_product.id, v_product.store_id, v_product.title,
      v_product.price_zmw, v_item.quantity
    );

    insert into public.order_sellers (order_id, store_id)
    values (v_order_id, v_product.store_id)
    on conflict do nothing;

    update public.products
    set quantity_available = quantity_available - v_item.quantity
    where id = v_product.id;
  end loop;

  return query select v_order_id, v_order_number, v_subtotal;
end;
$$;

-- This privileged function is callable only by authenticated buyers. It validates
-- auth.uid() internally and never accepts client-supplied prices or seller IDs.
revoke all on function public.place_order(jsonb, jsonb, text) from public, anon;
grant execute on function public.place_order(jsonb, jsonb, text) to authenticated;


-- Sellers update only their own order association. The shared order header advances
-- only as the participating stores progress through fulfilment.
create or replace function public.update_seller_order_status(
  p_order_id uuid,
  p_store_id uuid,
  p_next_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_store_id uuid;
  v_current_status text;
  v_order_status public.order_status;
  v_overall_status public.order_status;
begin
  if auth.uid() is null then
    raise exception 'Sign in before updating an order';
  end if;
  if p_next_status not in ('accepted','processing','ready_for_pickup','shipped','delivered') then
    raise exception 'Unsupported seller order status';
  end if;

  select id into v_store_id
  from public.stores
  where id = p_store_id and owner_id = auth.uid() and status = 'active';

  if v_store_id is null then
    raise exception 'An active seller store is required';
  end if;

  select status into v_order_status
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'This order is unavailable to your store';
  end if;
  if v_order_status in ('cancelled','disputed') then
    raise exception 'Cancelled or disputed orders cannot be advanced by a seller';
  end if;

  select seller_status into v_current_status
  from public.order_sellers
  where order_id = p_order_id and store_id = v_store_id
  for update;

  if not found then
    raise exception 'This order is not assigned to your store';
  end if;

  if not (
    (v_current_status = 'new' and p_next_status = 'accepted')
    or (v_current_status = 'accepted' and p_next_status = 'processing')
    or (v_current_status = 'processing' and p_next_status in ('ready_for_pickup','shipped'))
    or (v_current_status = 'ready_for_pickup' and p_next_status in ('shipped','delivered'))
    or (v_current_status = 'shipped' and p_next_status = 'delivered')
  ) then
    raise exception 'Invalid seller order status transition';
  end if;

  update public.order_sellers
  set seller_status = p_next_status, updated_at = now()
  where order_id = p_order_id and store_id = v_store_id;

  if exists (select 1 from public.order_sellers where order_id = p_order_id and seller_status = 'new') then
    v_overall_status := 'placed';
  elsif exists (select 1 from public.order_sellers where order_id = p_order_id and seller_status = 'accepted') then
    v_overall_status := 'accepted';
  elsif exists (select 1 from public.order_sellers where order_id = p_order_id and seller_status = 'processing') then
    v_overall_status := 'processing';
  elsif exists (select 1 from public.order_sellers where order_id = p_order_id and seller_status = 'ready_for_pickup') then
    v_overall_status := 'ready_for_pickup';
  elsif exists (select 1 from public.order_sellers where order_id = p_order_id and seller_status = 'shipped') then
    v_overall_status := 'shipped';
  else
    v_overall_status := 'delivered';
  end if;

  update public.orders set status = v_overall_status where id = p_order_id;
end;
$$;

revoke all on function public.update_seller_order_status(uuid, uuid, text) from public, anon;
grant execute on function public.update_seller_order_status(uuid, uuid, text) to authenticated;
),
  inspection_notes text,
  ownership_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  recipient_name text not null,
  phone text not null,
  address_line text not null,
  landmark text,
  town text not null,
  province text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  buyer_id uuid not null references public.profiles(id),
  status public.order_status not null default 'placed',
  subtotal_zmw numeric(14,2) not null check (subtotal_zmw >= 0),
  delivery_fee_zmw numeric(14,2) not null default 0 check (delivery_fee_zmw >= 0),
  total_zmw numeric(14,2) not null check (total_zmw >= 0),
  payment_method text not null default 'cash_on_delivery',
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed','refunded','not_required')),
  delivery_address jsonb not null,
  buyer_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  store_id uuid not null references public.stores(id),
  product_title text not null,
  unit_price_zmw numeric(14,2) not null check (unit_price_zmw >= 0),
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now()
);

-- One order may contain items from multiple stores. This join table lets each seller
-- read the shared order header without exposing other sellers' orders.
create table public.order_sellers (
  order_id uuid not null references public.orders(id) on delete cascade,
  store_id uuid not null references public.stores(id),
  seller_status text not null default 'new' check (seller_status in ('new','accepted','processing','ready_for_pickup','shipped','delivered')),
  updated_at timestamptz not null default now(),
  primary key (order_id, store_id)
);

create table public.wishlists (
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, product_id)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  order_item_id uuid references public.order_items(id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  body text not null default '',
  status text not null default 'published' check (status in ('published','hidden','under_review')),
  created_at timestamptz not null default now(),
  unique(product_id, buyer_id, order_item_id)
);

create table public.seller_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  proposed_store_name text not null,
  contact_phone text not null,
  contact_email text,
  town text not null,
  province text not null,
  business_description text not null default '',
  document_status text not null default 'not_submitted' check (document_status in ('not_submitted','submitted','under_review','approved','rejected')),
  review_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open','in_progress','resolved','closed')),
  created_at timestamptz not null default now()
);

create index products_catalogue_idx on public.products(status, category, created_at desc);
create index products_store_idx on public.products(store_id, status);
create index vehicle_search_idx on public.vehicle_details(make, model, year, viewing_town);
create index orders_buyer_idx on public.orders(buyer_id, created_at desc);
create index order_items_store_idx on public.order_items(store_id, order_id);
create index order_sellers_store_idx on public.order_sellers(store_id, order_id);
create index applications_review_idx on public.seller_applications(document_status, created_at);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger stores_updated_at before update on public.stores for each row execute function public.set_updated_at();
create trigger products_updated_at before update on public.products for each row execute function public.set_updated_at();
create trigger orders_updated_at before update on public.orders for each row execute function public.set_updated_at();
create trigger applications_updated_at before update on public.seller_applications for each row execute function public.set_updated_at();

create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;
revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;
create trigger auth_user_profile_created after insert on auth.users for each row execute function public.create_profile_for_new_user();

-- Protect the role field: customers cannot promote themselves to seller/admin.
create or replace function public.prevent_self_role_change()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.role is distinct from old.role and not public.is_marketplace_admin() then
    raise exception 'Account roles can only be changed by marketplace administrators';
  end if;
  return new;
end;
$$;
create trigger profiles_role_guard before update on public.profiles for each row execute function public.prevent_self_role_change();

-- Only a marketplace administrator (assigned through trusted app_metadata) can
-- approve stores, publish listings, feature products, or change account roles.
create or replace function public.is_marketplace_admin()
returns boolean language sql stable set search_path = '' as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;
revoke all on function public.is_marketplace_admin() from public;
grant execute on function public.is_marketplace_admin() to authenticated;

create or replace function public.guard_store_approval()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not public.is_marketplace_admin()
     and (new.status is distinct from old.status or new.verified_at is distinct from old.verified_at) then
    raise exception 'Only marketplace administrators can approve or verify stores';
  end if;
  return new;
end;
$$;
create trigger stores_approval_guard before update on public.stores for each row execute function public.guard_store_approval();

create or replace function public.guard_product_publication()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not public.is_marketplace_admin() then
    if new.status is distinct from old.status and new.status in ('published','rejected') then
      raise exception 'Only marketplace administrators can publish or reject listings';
    end if;
    if new.is_featured is distinct from old.is_featured then
      raise exception 'Only marketplace administrators can feature listings';
    end if;
  end if;
  return new;
end;
$$;
create trigger products_publication_guard before update on public.products for each row execute function public.guard_product_publication();

alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.vehicle_details enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_sellers enable row level security;
alter table public.wishlists enable row level security;
alter table public.reviews enable row level security;
alter table public.seller_applications enable row level security;
alter table public.support_requests enable row level security;

create policy "Profiles are readable by their owner" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "Users update their own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Active stores are public" on public.stores for select to anon, authenticated using (status = 'active' or owner_id = (select auth.uid()));
create policy "Owners create stores" on public.stores for insert to authenticated with check (owner_id = (select auth.uid()) and status = 'pending_review' and verified_at is null);
create policy "Owners update stores" on public.stores for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "Published products are public" on public.products for select to anon, authenticated using (status = 'published' or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy "Store owners create products" on public.products for insert to authenticated with check (status in ('draft','pending_review') and is_featured = false and exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid()) and s.status = 'active'));
create policy "Store owners update products" on public.products for update to authenticated using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid()))) with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy "Store owners delete products" on public.products for delete to authenticated using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));

create policy "Product images follow product visibility" on public.product_images for select to anon, authenticated using (exists (select 1 from public.products p where p.id = product_id and (p.status = 'published' or exists (select 1 from public.stores s where s.id = p.store_id and s.owner_id = (select auth.uid())))));
create policy "Store owners manage product images" on public.product_images for all to authenticated using (exists (select 1 from public.products p join public.stores s on s.id = p.store_id where p.id = product_id and s.owner_id = (select auth.uid())) ) with check (exists (select 1 from public.products p join public.stores s on s.id = p.store_id where p.id = product_id and s.owner_id = (select auth.uid())));

create policy "Vehicle details follow product visibility" on public.vehicle_details for select to anon, authenticated using (exists (select 1 from public.products p where p.id = product_id and (p.status = 'published' or exists (select 1 from public.stores s where s.id = p.store_id and s.owner_id = (select auth.uid())))));
create policy "Store owners manage vehicle details" on public.vehicle_details for all to authenticated using (exists (select 1 from public.products p join public.stores s on s.id = p.store_id where p.id = product_id and s.owner_id = (select auth.uid())) ) with check (exists (select 1 from public.products p join public.stores s on s.id = p.store_id where p.id = product_id and s.owner_id = (select auth.uid())));

create policy "Users manage their addresses" on public.addresses for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Buyers and participating sellers view orders" on public.orders for select to authenticated using (
  buyer_id = (select auth.uid())
  or exists (select 1 from public.order_sellers os join public.stores s on s.id = os.store_id where os.order_id = orders.id and s.owner_id = (select auth.uid()))
);
-- Direct client-side order writes are deliberately disabled. Checkout must be implemented
-- through a server-validated transaction that recalculates prices and reserves stock.
create policy "Buyers view their order items" on public.order_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and o.buyer_id = (select auth.uid())) or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy "Store owners view their order associations" on public.order_sellers for select to authenticated using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy "Users manage their wishlist" on public.wishlists for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Published reviews are public" on public.reviews for select to anon, authenticated using (status = 'published' or buyer_id = (select auth.uid()));
create policy "Buyers review delivered purchases" on public.reviews for insert to authenticated with check (buyer_id = (select auth.uid()) and status = 'published' and exists (select 1 from public.orders o join public.order_items oi on oi.order_id = o.id where o.buyer_id = (select auth.uid()) and o.status = 'delivered' and oi.id = order_item_id and oi.product_id = reviews.product_id));
create policy "Users view their applications" on public.seller_applications for select to authenticated using (user_id = (select auth.uid()));
create policy "Users submit applications" on public.seller_applications for insert to authenticated with check (user_id = (select auth.uid()) and document_status = 'not_submitted' and review_notes is null);
create policy "Users view their support requests" on public.support_requests for select to authenticated using (user_id = (select auth.uid()));
create policy "Users create support requests" on public.support_requests for insert to authenticated with check (
  user_id = (select auth.uid()) and (order_id is null or exists (select 1 from public.orders o where o.id = order_id and o.buyer_id = (select auth.uid())))
);

-- Admin console access is based on trusted app_metadata, never a client-editable profile field.
create policy "Admins manage profiles" on public.profiles for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage stores" on public.stores for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage products" on public.products for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage product images" on public.product_images for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage vehicle details" on public.vehicle_details for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage addresses" on public.addresses for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage orders" on public.orders for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage order items" on public.order_items for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage order seller associations" on public.order_sellers for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage wishlists" on public.wishlists for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage reviews" on public.reviews for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage seller applications" on public.seller_applications for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
create policy "Admins manage support requests" on public.support_requests for all to authenticated using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());

grant usage on schema public to anon, authenticated;
grant select on public.stores, public.products, public.product_images, public.vehicle_details, public.reviews to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.stores, public.products, public.product_images, public.vehicle_details, public.addresses, public.wishlists to authenticated;
grant select on public.orders, public.order_items, public.order_sellers to authenticated;
grant insert, update, delete on public.order_sellers to authenticated;
-- RLS policies below restrict write access on these tables to trusted admins.
-- Buyers and sellers cannot write order headers/items directly from the browser.
grant insert, update, delete on public.orders, public.order_items, public.seller_applications, public.support_requests, public.reviews to authenticated;

-- Product images are public to view but private to upload/manage. Each seller's
-- objects must live under a first-level folder matching their authenticated user ID.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "Public can view product images" on storage.objects
for select to anon, authenticated using (bucket_id = 'product-images');

create policy "Sellers upload own product images" on storage.objects
for insert to authenticated with check (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Sellers update own product images" on storage.objects
for update to authenticated using (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
) with check (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Sellers delete own product images" on storage.objects
for delete to authenticated using (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);


-- Secure cash-on-delivery checkout. The browser sends product IDs and quantities only;
-- the database recalculates prices, checks active stores, locks stock rows and creates
-- the complete multi-seller order atomically. Delivery charges remain zero until a
-- real delivery pricing policy is configured.
create or replace function public.place_order(
  p_items jsonb,
  p_delivery_address jsonb,
  p_buyer_note text default null
)
returns table (order_id uuid, order_number text, total_zmw numeric)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_buyer_id uuid := auth.uid();
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric(14,2) := 0;
  v_item record;
  v_product public.products%rowtype;
begin
  if v_buyer_id is null then
    raise exception 'Sign in before placing an order';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Order items must be provided as a JSON array';
  end if;
  if jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'An order must contain between 1 and 30 product lines';
  end if;

  if p_delivery_address is null or jsonb_typeof(p_delivery_address) <> 'object' then
    raise exception 'A delivery address object is required';
  end if;
  if coalesce(trim(p_delivery_address->>'recipient_name'), '') = ''
     or coalesce(trim(p_delivery_address->>'phone'), '') = ''
     or coalesce(trim(p_delivery_address->>'address_line'), '') = ''
     or coalesce(trim(p_delivery_address->>'town'), '') = ''
     or coalesce(trim(p_delivery_address->>'province'), '') = '' then
    raise exception 'A complete delivery address is required';
  end if;

  -- Aggregate duplicate product IDs so a cart cannot bypass stock checks by
  -- repeating the same product on multiple JSON lines.
  for v_item in
    select x.product_id, sum(x.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    group by x.product_id
    order by x.product_id
  loop
    if v_item.product_id is null or v_item.quantity is null or v_item.quantity < 1 then
      raise exception 'Every order line requires a valid product and positive quantity';
    end if;

    select p.* into v_product
    from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = v_item.product_id
      and p.status = 'published'
      and s.status = 'active'
      and p.category not in ('Cars & Vehicles','Cars','SUVs')
      and not exists (select 1 from public.vehicle_details vd where vd.product_id = p.id)
    for update of p;

    if not found then
      raise exception 'A product is no longer available';
    end if;
    if v_product.quantity_available < v_item.quantity then
      raise exception 'Insufficient stock for %', v_product.title;
    end if;

    v_subtotal := v_subtotal + (v_product.price_zmw * v_item.quantity);
  end loop;

  v_order_id := gen_random_uuid();
  v_order_number := 'PUR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));

  insert into public.orders (
    id, order_number, buyer_id, status, subtotal_zmw, delivery_fee_zmw,
    total_zmw, payment_method, payment_status, delivery_address, buyer_note
  ) values (
    v_order_id, v_order_number, v_buyer_id, 'placed', v_subtotal, 0,
    v_subtotal, 'cash_on_delivery', 'pending', p_delivery_address,
    nullif(trim(coalesce(p_buyer_note, '')), '')
  );

  for v_item in
    select x.product_id, sum(x.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    group by x.product_id
    order by x.product_id
  loop
    select p.* into v_product
    from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = v_item.product_id
      and p.status = 'published'
      and s.status = 'active'
      and p.category not in ('Cars & Vehicles','Cars','SUVs')
      and not exists (select 1 from public.vehicle_details vd where vd.product_id = p.id)
    for update of p;

    insert into public.order_items (
      order_id, product_id, store_id, product_title, unit_price_zmw, quantity
    ) values (
      v_order_id, v_product.id, v_product.store_id, v_product.title,
      v_product.price_zmw, v_item.quantity
    );

    insert into public.order_sellers (order_id, store_id)
    values (v_order_id, v_product.store_id)
    on conflict do nothing;

    update public.products
    set quantity_available = quantity_available - v_item.quantity
    where id = v_product.id;
  end loop;

  return query select v_order_id, v_order_number, v_subtotal;
end;
$$;

-- This privileged function is callable only by authenticated buyers. It validates
-- auth.uid() internally and never accepts client-supplied prices or seller IDs.
revoke all on function public.place_order(jsonb, jsonb, text) from public, anon;
grant execute on function public.place_order(jsonb, jsonb, text) to authenticated;


-- Sellers update only their own order association. The shared order header advances
-- only as the participating stores progress through fulfilment.
create or replace function public.update_seller_order_status(
  p_order_id uuid,
  p_store_id uuid,
  p_next_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_store_id uuid;
  v_current_status text;
  v_order_status public.order_status;
  v_overall_status public.order_status;
begin
  if auth.uid() is null then
    raise exception 'Sign in before updating an order';
  end if;
  if p_next_status not in ('accepted','processing','ready_for_pickup','shipped','delivered') then
    raise exception 'Unsupported seller order status';
  end if;

  select id into v_store_id
  from public.stores
  where id = p_store_id and owner_id = auth.uid() and status = 'active';

  if v_store_id is null then
    raise exception 'An active seller store is required';
  end if;

  select status into v_order_status
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'This order is unavailable to your store';
  end if;
  if v_order_status in ('cancelled','disputed') then
    raise exception 'Cancelled or disputed orders cannot be advanced by a seller';
  end if;

  select seller_status into v_current_status
  from public.order_sellers
  where order_id = p_order_id and store_id = v_store_id
  for update;

  if not found then
    raise exception 'This order is not assigned to your store';
  end if;

  if not (
    (v_current_status = 'new' and p_next_status = 'accepted')
    or (v_current_status = 'accepted' and p_next_status = 'processing')
    or (v_current_status = 'processing' and p_next_status in ('ready_for_pickup','shipped'))
    or (v_current_status = 'ready_for_pickup' and p_next_status in ('shipped','delivered'))
    or (v_current_status = 'shipped' and p_next_status = 'delivered')
  ) then
    raise exception 'Invalid seller order status transition';
  end if;

  update public.order_sellers
  set seller_status = p_next_status, updated_at = now()
  where order_id = p_order_id and store_id = v_store_id;

  if exists (select 1 from public.order_sellers where order_id = p_order_id and seller_status = 'new') then
    v_overall_status := 'placed';
  elsif exists (select 1 from public.order_sellers where order_id = p_order_id and seller_status = 'accepted') then
    v_overall_status := 'accepted';
  elsif exists (select 1 from public.order_sellers where order_id = p_order_id and seller_status = 'processing') then
    v_overall_status := 'processing';
  elsif exists (select 1 from public.order_sellers where order_id = p_order_id and seller_status = 'ready_for_pickup') then
    v_overall_status := 'ready_for_pickup';
  elsif exists (select 1 from public.order_sellers where order_id = p_order_id and seller_status = 'shipped') then
    v_overall_status := 'shipped';
  else
    v_overall_status := 'delivered';
  end if;

  update public.orders set status = v_overall_status where id = p_order_id;
end;
$$;

revoke all on function public.update_seller_order_status(uuid, uuid, text) from public, anon;
grant execute on function public.update_seller_order_status(uuid, uuid, text) to authenticated;
