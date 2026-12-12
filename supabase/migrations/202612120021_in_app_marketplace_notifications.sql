create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,body text not null,notification_type text not null,target_path text,
  read_at timestamptz,created_at timestamptz not null default now()
);
create index notifications_recipient_created_idx on public.notifications(recipient_id,created_at desc);
alter table public.notifications enable row level security;
create policy "Users read their own notifications" on public.notifications for select to authenticated using (recipient_id=(select auth.uid()));
create policy "Users mark their own notifications read" on public.notifications for update to authenticated using (recipient_id=(select auth.uid())) with check (recipient_id=(select auth.uid()));
revoke all on public.notifications from anon,authenticated;
grant select on public.notifications to authenticated;
grant update(read_at) on public.notifications to authenticated;

create or replace function public.create_marketplace_notification()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_buyer uuid;v_order_number text;v_owner uuid;v_product_title text;
begin
  if tg_table_name='order_sellers' and tg_op='INSERT' then
    select buyer_id,order_number into v_buyer,v_order_number from public.orders where id=new.order_id;
    select owner_id into v_owner from public.stores where id=new.store_id;
    if v_owner is not null then insert into public.notifications(recipient_id,title,body,notification_type,target_path) values(v_owner,'New order received','A customer placed order '||coalesce(v_order_number,'')||' with your store.','seller_order','/seller-portal/orders'); end if;
    if v_buyer is not null then insert into public.notifications(recipient_id,title,body,notification_type,target_path) values(v_buyer,'Order sent to seller','Your order '||coalesce(v_order_number,'')||' has been sent to the seller for fulfilment.','buyer_order','/account/orders'); end if;
    return new;
  elsif tg_table_name='order_sellers' and tg_op='UPDATE' then
    if old.seller_status is not distinct from new.seller_status then return new; end if;
    select buyer_id,order_number into v_buyer,v_order_number from public.orders where id=new.order_id;
    if v_buyer is not null then insert into public.notifications(recipient_id,title,body,notification_type,target_path) values(v_buyer,'Order status updated','Order '||coalesce(v_order_number,'')||' is now '||replace(new.seller_status::text,'_',' ')||'.','buyer_order','/account/orders'); end if;
    return new;
  elsif tg_table_name='seller_applications' and tg_op='INSERT' then
    insert into public.notifications(recipient_id,title,body,notification_type,target_path) values(new.user_id,'Seller application received','Your seller application has been received and is awaiting review.','seller_application','/seller-portal');return new;
  elsif tg_table_name='seller_applications' and tg_op='UPDATE' then
    if old.document_status is not distinct from new.document_status then return new; end if;
    insert into public.notifications(recipient_id,title,body,notification_type,target_path) values(new.user_id,'Seller application updated','Your seller application status is now '||replace(new.document_status,'_',' ')||'.','seller_application','/seller-portal');return new;
  elsif tg_table_name='vehicle_enquiries' and tg_op='INSERT' then
    select owner_id into v_owner from public.stores where id=new.store_id;select title into v_product_title from public.products where id=new.product_id;
    if v_owner is not null then insert into public.notifications(recipient_id,title,body,notification_type,target_path) values(v_owner,'New vehicle enquiry','A buyer has enquired about '||coalesce(v_product_title,'your vehicle listing')||'.','vehicle_lead','/seller-portal/leads');end if;
    if new.buyer_id is not null then insert into public.notifications(recipient_id,title,body,notification_type,target_path) values(new.buyer_id,'Vehicle enquiry received','Your enquiry for '||coalesce(v_product_title,'this vehicle')||' has been sent to the seller.','vehicle_enquiry','/account/notifications');end if;
    return new;
  elsif tg_table_name='vehicle_enquiries' and tg_op='UPDATE' then
    if old.status is not distinct from new.status then return new; end if;
    if new.buyer_id is not null then insert into public.notifications(recipient_id,title,body,notification_type,target_path) values(new.buyer_id,'Vehicle enquiry updated','The seller has updated your vehicle enquiry: '||replace(new.status,'_',' ')||'.','vehicle_enquiry','/account/notifications');end if;
    return new;
  elsif tg_table_name='reviews' and tg_op='INSERT' then
    insert into public.notifications(recipient_id,title,body,notification_type,target_path) values(new.buyer_id,'Review submitted','Your verified-purchase review has been submitted for moderation.','review','/account/reviews');return new;
  elsif tg_table_name='support_requests' and tg_op='UPDATE' then
    if old.status is not distinct from new.status then return new; end if;
    if new.user_id is not null then insert into public.notifications(recipient_id,title,body,notification_type,target_path) values(new.user_id,'Support request updated','Your support request status is now '||replace(new.status,'_',' ')||'.','support','/support');end if;
    return new;
  end if;
  return new;
end;
$$;
revoke all on function public.create_marketplace_notification() from public,anon,authenticated;
create trigger notify_seller_order_insert after insert on public.order_sellers for each row execute function public.create_marketplace_notification();
create trigger notify_seller_order_update after update of seller_status on public.order_sellers for each row execute function public.create_marketplace_notification();
create trigger notify_seller_application_insert after insert on public.seller_applications for each row execute function public.create_marketplace_notification();
create trigger notify_seller_application_update after update of document_status on public.seller_applications for each row execute function public.create_marketplace_notification();
create trigger notify_vehicle_enquiry_insert after insert on public.vehicle_enquiries for each row execute function public.create_marketplace_notification();
create trigger notify_vehicle_enquiry_update after update of status on public.vehicle_enquiries for each row execute function public.create_marketplace_notification();
create trigger notify_review_insert after insert on public.reviews for each row execute function public.create_marketplace_notification();
create trigger notify_support_request_update after update of status on public.support_requests for each row execute function public.create_marketplace_notification();
