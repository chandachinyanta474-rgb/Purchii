-- Purchii: auditable provider events and server-only payment-state transitions.
create table if not exists public.store_payment_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.store_orders(id) on delete cascade,
  provider text not null,
  provider_event_id text not null,
  event_type text not null,
  payment_reference text,
  amount_zmw numeric(12,2),
  currency text not null default 'ZMW' check (currency = 'ZMW'),
  verification_status text not null check (verification_status in ('received','verified','rejected','duplicate')),
  event_metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(event_metadata) = 'object'),
  created_at timestamptz not null default now(),
  unique (provider, provider_event_id)
);
create index if not exists store_payment_events_order_id_idx on public.store_payment_events(order_id, created_at desc);
alter table public.store_payment_events enable row level security;
create policy "Purchii admins read payment events" on public.store_payment_events
for select to authenticated using (exists (select 1 from public.store_admins a where a.user_id = (select auth.uid())));
grant select on public.store_payment_events to authenticated;
grant all on public.store_payment_events to service_role;

-- Authenticated owners can advance fulfilment and add private notes, but cannot mark payments as paid.
revoke update on public.store_orders from authenticated;
grant update (order_status, internal_notes, updated_at) on public.store_orders to authenticated;

create or replace function public.enforce_purchii_order_transition()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.order_status = old.order_status then
    return new;
  end if;

  if old.order_status = 'awaiting_payment' then
    if new.order_status = 'paid' and new.payment_status = 'paid' then return new; end if;
    if new.order_status = 'cancelled' and old.payment_status <> 'paid' then return new; end if;
  elsif old.order_status = 'paid' and new.order_status in ('processing','cancelled') then
    return new;
  elsif old.order_status = 'processing' and new.order_status in ('supplier_order_placed','cancelled') then
    return new;
  elsif old.order_status = 'supplier_order_placed' and new.order_status = 'ready_for_dispatch' then
    return new;
  elsif old.order_status = 'ready_for_dispatch' and new.order_status = 'dispatched' then
    return new;
  elsif old.order_status = 'dispatched' and new.order_status = 'delivered' then
    return new;
  elsif new.order_status = 'refunded' and new.payment_status = 'refunded' then
    return new;
  end if;

  raise exception 'Invalid Purchii order transition: % -> %', old.order_status, new.order_status
    using errcode = 'check_violation';
end;
$$;

drop trigger if exists enforce_purchii_order_transition on public.store_orders;
create trigger enforce_purchii_order_transition
before update of order_status on public.store_orders
for each row execute function public.enforce_purchii_order_transition();
