alter table public.vehicle_verification_records
add column if not exists verification_status text not null default 'not_submitted'
check (verification_status in ('not_submitted','under_review','verified','rejected'));

create policy "Sellers view their private vehicle verification status"
on public.vehicle_verification_records for select to authenticated
using (exists (select 1 from public.products p join public.stores s on s.id=p.store_id where p.id=product_id and s.owner_id=(select auth.uid())));
create policy "Sellers create their vehicle verification record"
on public.vehicle_verification_records for insert to authenticated
with check (
  verification_status='not_submitted'
  and exists (select 1 from public.products p join public.stores s on s.id=p.store_id join public.vehicle_details v on v.product_id=p.id where p.id=product_id and s.owner_id=(select auth.uid()))
);
grant select,insert on public.vehicle_verification_records to authenticated;

create table public.vehicle_listing_documents (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.vehicle_verification_records(product_id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  document_type text not null check (document_type in ('registration','ownership','inspection','other')),
  file_name text not null,
  storage_path text not null unique,
  review_status text not null default 'pending' check (review_status in ('pending','approved','rejected')),
  review_notes text,
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  constraint vehicle_document_path_owner check (split_part(storage_path,'/',1)=uploaded_by::text)
);
create index vehicle_listing_documents_product_idx on public.vehicle_listing_documents(product_id,document_type);
alter table public.vehicle_listing_documents enable row level security;
create policy "Sellers and admins view vehicle listing documents"
on public.vehicle_listing_documents for select to authenticated
using (uploaded_by=(select auth.uid()) or exists (select 1 from public.stores s where s.id=store_id and s.owner_id=(select auth.uid())) or public.is_marketplace_admin());
create policy "Sellers upload vehicle listing documents"
on public.vehicle_listing_documents for insert to authenticated
with check (
  uploaded_by=(select auth.uid()) and review_status='pending' and reviewed_at is null and reviewed_by is null
  and exists (select 1 from public.products p join public.stores s on s.id=p.store_id join public.vehicle_details v on v.product_id=p.id where p.id=product_id and s.id=store_id and s.owner_id=(select auth.uid()))
);
create policy "Sellers remove pending or rejected vehicle documents"
on public.vehicle_listing_documents for delete to authenticated
using (uploaded_by=(select auth.uid()) and review_status in ('pending','rejected'));
create policy "Admins manage vehicle listing documents"
on public.vehicle_listing_documents for all to authenticated
using (public.is_marketplace_admin()) with check (public.is_marketplace_admin());
grant select,insert,delete on public.vehicle_listing_documents to authenticated;

create policy "Sellers upload private vehicle verification files"
on storage.objects for insert to authenticated
with check (
  bucket_id='seller-documents'
  and (storage.foldername(name))[1]=(select auth.uid())::text
  and (storage.foldername(name))[2]='vehicles'
  and exists (
    select 1 from public.products p join public.stores s on s.id=p.store_id join public.vehicle_details v on v.product_id=p.id
    where p.id::text=(storage.foldername(name))[3] and s.owner_id=(select auth.uid())
  )
);
create policy "Sellers remove pending vehicle verification files"
on storage.objects for delete to authenticated
using (
  bucket_id='seller-documents'
  and (storage.foldername(name))[1]=(select auth.uid())::text
  and (storage.foldername(name))[2]='vehicles'
  and exists (select 1 from public.vehicle_listing_documents d where d.storage_path=name and d.uploaded_by=(select auth.uid()) and d.review_status in ('pending','rejected'))
);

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
    update public.vehicle_verification_records set verification_status='under_review',updated_at=now() where product_id=v_doc.product_id;
  elsif
    exists(select 1 from public.vehicle_listing_documents d where d.product_id=v_doc.product_id and d.document_type='registration' and d.review_status='approved')
    and exists(select 1 from public.vehicle_listing_documents d where d.product_id=v_doc.product_id and d.document_type='ownership' and d.review_status='approved')
    and not exists(select 1 from public.vehicle_listing_documents d where d.product_id=v_doc.product_id and d.review_status<>'approved')
  then
    update public.vehicle_verification_records set verification_status='verified',ownership_checked_at=now(),updated_at=now() where product_id=v_doc.product_id;
  end if;
end;
$$;
revoke all on function public.review_vehicle_listing_document(uuid,text,text) from public,anon;
grant execute on function public.review_vehicle_listing_document(uuid,text,text) to authenticated;

create or replace function public.review_product_listing(
  p_product_id uuid,
  p_decision text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_marketplace_admin() then
    raise exception 'Administrator access is required';
  end if;
  if p_decision is null or p_decision not in ('publish','reject') then
    raise exception 'Decision must be publish or reject';
  end if;
  if p_decision = 'publish' and exists (select 1 from public.vehicle_details vd where vd.product_id = p_product_id)
     and not exists (select 1 from public.vehicle_verification_records vr where vr.product_id = p_product_id and vr.verification_status = 'verified') then
    raise exception 'Vehicle registration and ownership documents must be verified before publication';
  end if;
  if p_decision = 'publish' then
    update public.products
    set status = 'published', published_at = now(), updated_at = now()
    where id = p_product_id and status in ('draft','pending_review');
  else
    update public.products
    set status = 'rejected', published_at = null, updated_at = now()
    where id = p_product_id and status in ('draft','pending_review');
  end if;
  if not found then
    raise exception 'Listing not found or is not awaiting review';
  end if;
end;
$$;


revoke all on function public.review_product_listing(uuid,text) from public,anon;
grant execute on function public.review_product_listing(uuid,text) to authenticated;

create or replace view public.public_vehicle_verification_status as
select product_id, 'verified'::text as verification_status, ownership_checked_at
from public.vehicle_verification_records where verification_status='verified';
grant select on public.public_vehicle_verification_status to anon,authenticated;
