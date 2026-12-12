drop view if exists public.public_vehicle_verification_status;
create table if not exists public.public_vehicle_verification_status (
  product_id uuid primary key references public.products(id) on delete cascade,
  verified_at timestamptz not null default now()
);
alter table public.public_vehicle_verification_status enable row level security;
drop policy if exists "Public read verified vehicle status" on public.public_vehicle_verification_status;
create policy "Public read verified vehicle status"
on public.public_vehicle_verification_status for select to anon,authenticated using (true);
grant select on public.public_vehicle_verification_status to anon,authenticated;
revoke insert,update,delete on public.public_vehicle_verification_status from anon,authenticated;

create or replace function public.review_vehicle_listing_document(p_document_id uuid,p_decision text,p_notes text default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_doc public.vehicle_listing_documents%rowtype;
begin
  if auth.uid() is null or not public.is_marketplace_admin() then raise exception 'Administrator access is required'; end if;
  if p_decision not in ('approve','reject') then raise exception 'Decision must be approve or reject'; end if;
  select * into v_doc from public.vehicle_listing_documents where id=p_document_id for update;
  if not found then raise exception 'Vehicle document not found'; end if;
  update public.vehicle_listing_documents
  set review_status=case when p_decision='approve' then 'approved' else 'rejected' end,
      review_notes=nullif(trim(coalesce(p_notes,'')),''),
      reviewed_at=now(),reviewed_by=auth.uid()
  where id=p_document_id;
  if p_decision='reject' then
    update public.vehicle_verification_records set verification_status='under_review',ownership_checked_at=null,updated_at=now() where product_id=v_doc.product_id;
    delete from public.public_vehicle_verification_status where product_id=v_doc.product_id;
  elsif
    exists(select 1 from public.vehicle_listing_documents d where d.product_id=v_doc.product_id and d.document_type='registration' and d.review_status='approved')
    and exists(select 1 from public.vehicle_listing_documents d where d.product_id=v_doc.product_id and d.document_type='ownership' and d.review_status='approved')
    and not exists(select 1 from public.vehicle_listing_documents d where d.product_id=v_doc.product_id and d.review_status<>'approved')
  then
    update public.vehicle_verification_records set verification_status='verified',ownership_checked_at=now(),updated_at=now() where product_id=v_doc.product_id;
    insert into public.public_vehicle_verification_status(product_id,verified_at) values(v_doc.product_id,now())
    on conflict(product_id) do update set verified_at=excluded.verified_at;
  end if;
end;
$$;
revoke all on function public.review_vehicle_listing_document(uuid,text,text) from public,anon;
grant execute on function public.review_vehicle_listing_document(uuid,text,text) to authenticated;

create or replace function public.invalidate_vehicle_verification_on_spec_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if row(old.make,old.model,old.year,old.mileage_km,old.transmission,old.fuel_type,old.body_type,old.engine_capacity,old.colour)
     is distinct from row(new.make,new.model,new.year,new.mileage_km,new.transmission,new.fuel_type,new.body_type,new.engine_capacity,new.colour) then
    update public.vehicle_verification_records set verification_status='under_review',ownership_checked_at=null,updated_at=now()
    where product_id=new.product_id and verification_status='verified';
    update public.vehicle_listing_documents
    set review_status='pending',review_notes='Vehicle specifications changed; re-review required.',reviewed_at=null,reviewed_by=null
    where product_id=new.product_id and review_status='approved';
    delete from public.public_vehicle_verification_status where product_id=new.product_id;
  end if;
  return new;
end;
$$;
