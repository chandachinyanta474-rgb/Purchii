create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index admin_audit_log_created_idx on public.admin_audit_log(created_at desc);
create index admin_audit_log_entity_idx on public.admin_audit_log(entity_type,entity_id,created_at desc);
alter table public.admin_audit_log enable row level security;
create policy "Admins read audit log" on public.admin_audit_log for select to authenticated
using (public.is_marketplace_admin());
grant select on public.admin_audit_log to authenticated;

create or replace function public.capture_marketplace_audit_event()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_entity_id uuid; v_action text; v_entity text; v_details jsonb;
begin
  if tg_table_name='products' then
    if old.status is not distinct from new.status then return new; end if;
    v_entity_id:=new.id;v_entity:='product';v_action:='product_status_changed';
    v_details:=jsonb_build_object('from',old.status,'to',new.status);
  elsif tg_table_name='seller_applications' then
    if old.document_status is not distinct from new.document_status then return new; end if;
    v_entity_id:=new.id;v_entity:='seller_application';v_action:='seller_application_status_changed';
    v_details:=jsonb_build_object('from',old.document_status,'to',new.document_status);
  elsif tg_table_name='seller_application_documents' then
    if old.review_status is not distinct from new.review_status then return new; end if;
    v_entity_id:=new.id;v_entity:='seller_application_document';v_action:='seller_document_reviewed';
    v_details:=jsonb_build_object('application_id',new.application_id,'document_type',new.document_type,'from',old.review_status,'to',new.review_status);
  elsif tg_table_name='vehicle_listing_documents' then
    if old.review_status is not distinct from new.review_status then return new; end if;
    v_entity_id:=new.id;v_entity:='vehicle_listing_document';v_action:='vehicle_document_reviewed';
    v_details:=jsonb_build_object('product_id',new.product_id,'document_type',new.document_type,'from',old.review_status,'to',new.review_status);
  elsif tg_table_name='reviews' then
    if old.status is not distinct from new.status then return new; end if;
    v_entity_id:=new.id;v_entity:='review';v_action:='customer_review_moderated';
    v_details:=jsonb_build_object('product_id',new.product_id,'from',old.status,'to',new.status);
  elsif tg_table_name='vehicle_enquiries' then
    if old.status is not distinct from new.status then return new; end if;
    v_entity_id:=new.id;v_entity:='vehicle_enquiry';v_action:='vehicle_enquiry_status_changed';
    v_details:=jsonb_build_object('store_id',new.store_id,'from',old.status,'to',new.status);
  elsif tg_table_name='order_sellers' then
    if old.seller_status is not distinct from new.seller_status then return new; end if;
    v_entity_id:=new.order_id;v_entity:='seller_order';v_action:='seller_fulfilment_status_changed';
    v_details:=jsonb_build_object('store_id',new.store_id,'from',old.seller_status,'to',new.seller_status);
  elsif tg_table_name='stores' then
    if old.status is not distinct from new.status then return new; end if;
    v_entity_id:=new.id;v_entity:='store';v_action:='store_status_changed';
    v_details:=jsonb_build_object('from',old.status,'to',new.status);
  else
    return new;
  end if;
  insert into public.admin_audit_log(actor_id,action,entity_type,entity_id,details)
  values(auth.uid(),v_action,v_entity,v_entity_id,coalesce(v_details,'{}'::jsonb));
  return new;
end;
$$;
revoke all on function public.capture_marketplace_audit_event() from public,anon,authenticated;

create trigger audit_product_status after update of status on public.products for each row execute function public.capture_marketplace_audit_event();
create trigger audit_seller_application_status after update of document_status on public.seller_applications for each row execute function public.capture_marketplace_audit_event();
create trigger audit_seller_document_status after update of review_status on public.seller_application_documents for each row execute function public.capture_marketplace_audit_event();
create trigger audit_vehicle_document_status after update of review_status on public.vehicle_listing_documents for each row execute function public.capture_marketplace_audit_event();
create trigger audit_review_status after update of status on public.reviews for each row execute function public.capture_marketplace_audit_event();
create trigger audit_vehicle_enquiry_status after update of status on public.vehicle_enquiries for each row execute function public.capture_marketplace_audit_event();
create trigger audit_seller_fulfilment_status after update of seller_status on public.order_sellers for each row execute function public.capture_marketplace_audit_event();
create trigger audit_store_status after update of status on public.stores for each row execute function public.capture_marketplace_audit_event();
