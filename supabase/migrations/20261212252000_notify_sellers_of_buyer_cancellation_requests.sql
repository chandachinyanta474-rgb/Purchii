create or replace function public.notify_sellers_of_buyer_cancellation_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order_number text;
  v_owner uuid;
begin
  if new.order_id is null or lower(new.subject) not like '%cancellation%' then
    return new;
  end if;

  select order_number into v_order_number
  from public.orders
  where id = new.order_id;

  for v_owner in
    select distinct s.owner_id
    from public.order_sellers os
    join public.stores s on s.id = os.store_id
    where os.order_id = new.order_id
      and s.owner_id is not null
  loop
    insert into public.notifications(recipient_id,title,body,notification_type,target_path)
    values(
      v_owner,
      'Buyer requested order cancellation',
      'A buyer has asked to cancel order ' || coalesce(v_order_number,'') || '. Review the request and coordinate with PURCHII support.',
      'cancellation_request',
      '/seller-portal/orders'
    );
  end loop;

  return new;
end;
$$;

revoke all on function public.notify_sellers_of_buyer_cancellation_request() from public, anon, authenticated;
drop trigger if exists notify_sellers_of_buyer_cancellation_request on public.support_requests;
create trigger notify_sellers_of_buyer_cancellation_request
after insert on public.support_requests
for each row execute function public.notify_sellers_of_buyer_cancellation_request();
