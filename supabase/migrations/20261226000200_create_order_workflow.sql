-- Purchii order workflow: payment-provider neutral, single-owner fulfilment.
-- Guest checkout writes are handled only by the server-side create-order Edge Function.
create table if not exists public.store_orders (
  id uuid primary key default gen_random_uuid(),
  checkout_key uuid not null unique,
  order_number text not null unique,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  delivery_address text not null,
  delivery_city text not null default '',
  delivery_notes text not null default '',
  currency text not null default 'ZMW' check (currency = 'ZMW'),
  subtotal_zmw numeric(12,2) not null check (subtotal_zmw > 0),
  delivery_fee_zmw numeric(12,2) not null default 0 check (delivery_fee_zmw >= 0),
  total_zmw numeric(12,2) not null check (total_zmw = subtotal_zmw + delivery_fee_zmw),
  order_status text not null default 'awaiting_payment' check (order_status in ('awaiting_payment','paid','processing','supplier_order_placed','ready_for_dispatch','dispatched','delivered','cancelled','refunded')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','pending','paid','failed','refunded')),
  payment_provider text,
  payment_reference text,
  paid_at timestamptz,
  internal_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.store_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.store_orders(id) on delete cascade,
  product_id uuid references public.store_products(id) on delete set null,
  product_name text not null,
  product_slug text not null,
  image_url text,
  unit_price_zmw numeric(12,2) not null check (unit_price_zmw > 0),
  quantity integer not null check (quantity between 1 and 5),
  line_total_zmw numeric(12,2) not null check (line_total_zmw = unit_price_zmw * quantity),
  created_at timestamptz not null default now()
);
create table if not exists public.store_order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.store_orders(id) on delete cascade,
  event_type text not null,
  old_status text,
  new_status text,
  note text not null default '',
  actor_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.store_order_notifications (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.store_orders(id) on delete cascade,
  recipient_type text not null check (recipient_type in ('customer','owner')),
  recipient_email text not null,
  title text not null,
  body text not null,
  delivery_status text not null default 'queued' check (delivery_status in ('queued','sent','failed','in_app_only')),
  provider_message_id text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create table if not exists public.store_checkout_rate_limits (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists store_orders_created_at_idx on public.store_orders (created_at desc);
create index if not exists store_orders_status_idx on public.store_orders (order_status, created_at desc);
create index if not exists store_order_items_order_id_idx on public.store_order_items (order_id);
create index if not exists store_order_events_order_id_idx on public.store_order_events (order_id, created_at desc);
create index if not exists store_order_notifications_order_id_idx on public.store_order_notifications (order_id, created_at desc);
create index if not exists store_checkout_rate_limits_ip_created_idx on public.store_checkout_rate_limits (ip_hash, created_at desc);
alter table public.store_orders enable row level security;
alter table public.store_order_items enable row level security;
alter table public.store_order_events enable row level security;
alter table public.store_order_notifications enable row level security;
alter table public.store_checkout_rate_limits enable row level security;
create policy "Purchii admins read orders" on public.store_orders for select to authenticated using (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())));
create policy "Purchii admins update orders" on public.store_orders for update to authenticated using (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid()))) with check (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())));
create policy "Purchii admins read order items" on public.store_order_items for select to authenticated using (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())));
create policy "Purchii admins read order events" on public.store_order_events for select to authenticated using (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())));
create policy "Purchii admins add order events" on public.store_order_events for insert to authenticated with check (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())));
create policy "Purchii admins read order notifications" on public.store_order_notifications for select to authenticated using (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())));
grant select, update on public.store_orders to authenticated;
grant select, insert on public.store_order_events to authenticated;
grant select on public.store_order_items, public.store_order_notifications to authenticated;
grant all on public.store_orders, public.store_order_items, public.store_order_events, public.store_order_notifications, public.store_checkout_rate_limits to service_role;
