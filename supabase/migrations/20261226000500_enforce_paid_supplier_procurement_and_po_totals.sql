-- Make supplier PO pricing database-derived and prevent procurement before verified payment.
alter table public.store_supplier_order_items drop column line_total_zmw;
alter table public.store_supplier_order_items
  add column line_total_zmw numeric(12,2)
  generated always as (unit_cost_zmw * quantity) stored;

create or replace function public.ensure_paid_order_for_supplier_po()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare
  current_payment_status text;
  current_order_status text;
begin
  select payment_status, order_status into current_payment_status, current_order_status
  from public.store_orders where id = new.customer_order_id;
  if current_payment_status is distinct from 'paid' or current_order_status is distinct from 'processing' then
    raise exception 'Supplier purchase orders can only be created for paid customer orders in processing'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
drop trigger if exists ensure_paid_order_for_supplier_po on public.store_supplier_orders;
create trigger ensure_paid_order_for_supplier_po
before insert on public.store_supplier_orders
for each row execute function public.ensure_paid_order_for_supplier_po();

create or replace function public.recalculate_supplier_po_totals()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare
  target_id uuid;
begin
  target_id := coalesce(new.supplier_order_id, old.supplier_order_id);
  update public.store_supplier_orders
  set subtotal_cost_zmw = coalesce((select sum(line_total_zmw) from public.store_supplier_order_items where supplier_order_id = target_id), 0),
      total_cost_zmw = coalesce((select sum(line_total_zmw) from public.store_supplier_order_items where supplier_order_id = target_id), 0)
        + shipping_cost_zmw + other_cost_zmw,
      updated_at = now()
  where id = target_id;
  if tg_op = 'UPDATE' and old.supplier_order_id is distinct from new.supplier_order_id then
    update public.store_supplier_orders
    set subtotal_cost_zmw = coalesce((select sum(line_total_zmw) from public.store_supplier_order_items where supplier_order_id = old.supplier_order_id), 0),
        total_cost_zmw = coalesce((select sum(line_total_zmw) from public.store_supplier_order_items where supplier_order_id = old.supplier_order_id), 0)
          + shipping_cost_zmw + other_cost_zmw,
        updated_at = now()
    where id = old.supplier_order_id;
  end if;
  return coalesce(new, old);
end;
$$;
drop trigger if exists recalculate_supplier_po_totals on public.store_supplier_order_items;
create trigger recalculate_supplier_po_totals
after insert or update or delete on public.store_supplier_order_items
for each row execute function public.recalculate_supplier_po_totals();

create or replace function public.enforce_purchii_order_transition()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare
  po_count integer;
  unfinished_po_count integer;
begin
  if new.order_status = old.order_status then return new; end if;
  if old.order_status = 'awaiting_payment' then
    if new.order_status = 'paid' and new.payment_status = 'paid' then return new; end if;
    if new.order_status = 'cancelled' and old.payment_status <> 'paid' then return new; end if;
  elsif old.order_status = 'paid' and new.order_status in ('processing','cancelled') then
    return new;
  elsif old.order_status = 'processing' and new.order_status = 'supplier_order_placed' then
    select count(*), count(*) filter (where status not in ('placed','confirmed','shipped','received'))
      into po_count, unfinished_po_count
      from public.store_supplier_orders where customer_order_id = old.id;
    if po_count = 0 or unfinished_po_count > 0 then
      raise exception 'All supplier purchase orders must be placed before advancing the customer order'
        using errcode = 'check_violation';
    end if;
    return new;
  elsif old.order_status = 'processing' and new.order_status = 'cancelled' then return new;
  elsif old.order_status = 'supplier_order_placed' and new.order_status = 'ready_for_dispatch' then return new;
  elsif old.order_status = 'ready_for_dispatch' and new.order_status = 'dispatched' then return new;
  elsif old.order_status = 'dispatched' and new.order_status = 'delivered' then return new;
  elsif new.order_status = 'refunded' and new.payment_status = 'refunded' then return new;
  end if;
  raise exception 'Invalid Purchii order transition: % -> %', old.order_status, new.order_status
    using errcode = 'check_violation';
end;
$$;
