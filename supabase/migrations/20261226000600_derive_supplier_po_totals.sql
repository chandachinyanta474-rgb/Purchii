-- Keep supplier purchase order totals derived, never browser-supplied.
alter table public.store_supplier_orders drop column total_cost_zmw;
alter table public.store_supplier_orders
  add column total_cost_zmw numeric(12,2)
  generated always as (subtotal_cost_zmw + shipping_cost_zmw + other_cost_zmw) stored;

create or replace function public.recalculate_supplier_po_totals()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare
  target_id uuid;
begin
  if tg_op = 'DELETE' then
    target_id := old.supplier_order_id;
  else
    target_id := new.supplier_order_id;
  end if;

  update public.store_supplier_orders
  set subtotal_cost_zmw = coalesce((select sum(line_total_zmw) from public.store_supplier_order_items where supplier_order_id = target_id), 0),
      updated_at = now()
  where id = target_id;

  if tg_op = 'UPDATE' and old.supplier_order_id is distinct from new.supplier_order_id then
    update public.store_supplier_orders
    set subtotal_cost_zmw = coalesce((select sum(line_total_zmw) from public.store_supplier_order_items where supplier_order_id = old.supplier_order_id), 0),
        updated_at = now()
    where id = old.supplier_order_id;
  end if;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;