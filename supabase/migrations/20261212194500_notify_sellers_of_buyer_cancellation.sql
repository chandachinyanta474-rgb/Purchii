-- Extend buyer cancellation so every affected store owner receives an in-app notification.
create or replace function public.cancel_buyer_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_buyer_id uuid := auth.uid();
  v_order public.orders%rowtype;
begin
  if v_buyer_id is null then raise exception 'Sign in before cancelling an order'; end if;
  select * into v_order from public.orders
  where id = p_order_id and buyer_id = v_buyer_id for update;
  if not found then raise exception 'This order is not available to your account'; end if;
  if v_order.status <> 'placed' or v_order.payment_status <> 'pending' then
    raise exception 'This order can no longer be cancelled automatically. Please contact PURCHII support.';
  end if;
  if exists (select 1 from public.order_sellers where order_id = p_order_id and seller_status <> 'new') then
    raise exception 'A seller has already started processing this order. Please contact PURCHII support.';
  end if;
  update public.products p set quantity_available = p.quantity_available + totals.quantity
  from (select product_id,sum(quantity)::integer as quantity from public.order_items
        where order_id = p_order_id and product_id is not null group by product_id) totals
  where p.id = totals.product_id;
  update public.order_sellers set seller_status='cancelled',updated_at=now()
  where order_id=p_order_id and seller_status='new';
  update public.orders set status='cancelled',updated_at=now() where id=p_order_id;
  insert into public.notifications(recipient_id,title,body,notification_type,target_path)
  select s.owner_id,'Order cancelled','The buyer cancelled order '||v_order.order_number||' before fulfilment began.','seller_order','/seller-portal/orders'
  from public.order_sellers os join public.stores s on s.id=os.store_id
  where os.order_id=p_order_id and s.owner_id is not null;
  insert into public.admin_audit_log(actor_id,action,entity_type,entity_id,details)
  values(v_buyer_id,'buyer_cancelled_order','order',p_order_id,
    jsonb_build_object('order_number',v_order.order_number,'reason','Buyer cancelled before seller acceptance','stock_restored',true));
end;
$function$;
revoke all on function public.cancel_buyer_order(uuid) from public;
revoke all on function public.cancel_buyer_order(uuid) from anon;
grant execute on function public.cancel_buyer_order(uuid) to authenticated;
