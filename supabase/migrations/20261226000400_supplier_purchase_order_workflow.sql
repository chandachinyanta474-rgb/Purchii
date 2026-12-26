-- Purchii supplier procurement: separate supplier POs from customer orders.
create table if not exists public.store_supplier_orders (
  id uuid primary key default gen_random_uuid(),
  customer_order_id uuid not null references public.store_orders(id) on delete restrict,
  supplier_id uuid not null references public.store_suppliers(id) on delete restrict,
  purchase_order_number text not null unique,
  supplier_reference text,
  status text not null default 'draft' check (status in ('draft','placed','confirmed','shipped','received','cancelled')),
  currency text not null default 'ZMW' check (currency = 'ZMW'),
  subtotal_cost_zmw numeric(12,2) not null default 0 check (subtotal_cost_zmw >= 0),
  shipping_cost_zmw numeric(12,2) not null default 0 check (shipping_cost_zmw >= 0),
  other_cost_zmw numeric(12,2) not null default 0 check (other_cost_zmw >= 0),
  total_cost_zmw numeric(12,2) not null default 0 check (total_cost_zmw = subtotal_cost_zmw + shipping_cost_zmw + other_cost_zmw),
  supplier_notes text not null default '',
  expected_dispatch_at timestamptz,
  placed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.store_supplier_order_items (
  id uuid primary key default gen_random_uuid(),
  supplier_order_id uuid not null references public.store_supplier_orders(id) on delete cascade,
  product_id uuid references public.store_products(id) on delete set null,
  product_name text not null,
  product_slug text not null,
  quantity integer not null check (quantity between 1 and 5),
  unit_cost_zmw numeric(12,2) not null default 0 check (unit_cost_zmw >= 0),
  line_total_zmw numeric(12,2) not null default 0 check (line_total_zmw = unit_cost_zmw * quantity),
  created_at timestamptz not null default now()
);
create table if not exists public.store_supplier_order_events (
  id uuid primary key default gen_random_uuid(),
  supplier_order_id uuid not null references public.store_supplier_orders(id) on delete cascade,
  event_type text not null,
  old_status text,
  new_status text,
  note text not null default '',
  actor_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists store_supplier_orders_customer_order_idx on public.store_supplier_orders(customer_order_id, created_at desc);
create index if not exists store_supplier_orders_supplier_idx on public.store_supplier_orders(supplier_id, created_at desc);
create index if not exists store_supplier_order_items_order_idx on public.store_supplier_order_items(supplier_order_id);
create index if not exists store_supplier_order_events_order_idx on public.store_supplier_order_events(supplier_order_id, created_at desc);
alter table public.store_supplier_orders enable row level security;
alter table public.store_supplier_order_items enable row level security;
alter table public.store_supplier_order_events enable row level security;
create policy "Purchii admins manage supplier purchase orders" on public.store_supplier_orders
for all to authenticated using (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())))
with check (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())));
create policy "Purchii admins manage supplier purchase order items" on public.store_supplier_order_items
for all to authenticated using (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())))
with check (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())));
create policy "Purchii admins manage supplier purchase order events" on public.store_supplier_order_events
for all to authenticated using (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())))
with check (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())));
grant select, insert, update, delete on public.store_supplier_orders, public.store_supplier_order_items, public.store_supplier_order_events to authenticated;
grant all on public.store_supplier_orders, public.store_supplier_order_items, public.store_supplier_order_events to service_role;

create or replace function public.enforce_purchii_supplier_po_transition()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare
  item_count integer;
  incomplete_cost_count integer;
begin
  if new.status = old.status then return new; end if;
  if old.status = 'draft' and new.status = 'placed' then
    select count(*), count(*) filter (where unit_cost_zmw <= 0)
      into item_count, incomplete_cost_count
      from public.store_supplier_order_items where supplier_order_id = old.id;
    if item_count = 0 or incomplete_cost_count > 0 then
      raise exception 'A supplier purchase order needs items with confirmed unit costs before it can be placed'
        using errcode = 'check_violation';
    end if;
    new.placed_at := coalesce(new.placed_at, now());
    return new;
  elsif old.status = 'placed' and new.status in ('confirmed','cancelled') then return new;
  elsif old.status = 'confirmed' and new.status in ('shipped','cancelled') then return new;
  elsif old.status = 'shipped' and new.status = 'received' then return new;
  end if;
  raise exception 'Invalid supplier purchase order transition: % -> %', old.status, new.status
    using errcode = 'check_violation';
end;
$$;
drop trigger if exists enforce_purchii_supplier_po_transition on public.store_supplier_orders;
create trigger enforce_purchii_supplier_po_transition
before update of status on public.store_supplier_orders
for each row execute function public.enforce_purchii_supplier_po_transition();
