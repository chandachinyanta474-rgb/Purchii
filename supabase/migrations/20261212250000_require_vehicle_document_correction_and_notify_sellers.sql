create or replace function public.review_vehicle_listing_document(p_document_id uuid, p_decision text, p_notes text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_doc public.vehicle_listing_documents%rowtype;
begin
  if auth.uid() is null or not public.is_marketplace_admin() then
    raise exception 'Administrator access is required';
  end if;
  if p_decision not in ('approve','reject') then
    raise exception 'Decision must be approve or reject';
  end if;
  if p_decision = 'reject' and nullif(btrim(coalesce(p_notes,'')), '') is null then
    raise exception 'A correction reason is required when rejecting a vehicle document';
  end if;

  select * into v_doc
  from public.vehicle_listing_documents
  where id = p_document_id
  for update;
  if not found then
    raise exception 'Vehicle document not found';
  end if;

  update public.vehicle_listing_documents
  set review_status = case when p_decision = 'approve' then 'approved' else 'rejected' end,
      review_notes = nullif(btrim(coalesce(p_notes,'')), ''),
      reviewed_at = now(),
      reviewed_by = auth.uid()
  where id = p_document_id;

  if p_decision = 'reject' then
    update public.vehicle_verification_records
    set verification_status = 'under_review', ownership_checked_at = null, updated_at = now()
    where product_id = v_doc.product_id;
    delete from public.public_vehicle_verification_status
    where product_id = v_doc.product_id;
  elsif
    exists (
      select 1 from public.vehicle_listing_documents d
      where d.product_id = v_doc.product_id
        and d.document_type = 'registration'
        and d.review_status = 'approved'
    )
    and exists (
      select 1 from public.vehicle_listing_documents d
      where d.product_id = v_doc.product_id
        and d.document_type = 'ownership'
        and d.review_status = 'approved'
    )
    and not exists (
      select 1 from public.vehicle_listing_documents d
      where d.product_id = v_doc.product_id
        and d.review_status <> 'approved'
    )
  then
    update public.vehicle_verification_records
    set verification_status = 'verified', ownership_checked_at = now(), updated_at = now()
    where product_id = v_doc.product_id;
    insert into public.public_vehicle_verification_status(product_id,verified_at)
    values(v_doc.product_id,now())
    on conflict(product_id) do update set verified_at = excluded.verified_at;
  end if;
end;
$$;

create or replace function public.notify_seller_of_vehicle_document_correction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  if new.review_status = 'rejected'
     and new.review_status is distinct from old.review_status then
    select owner_id into v_owner
    from public.stores
    where id = new.store_id;
    if v_owner is not null then
      insert into public.notifications(recipient_id,title,body,notification_type,target_path)
      values(
        v_owner,
        'Vehicle document needs correction',
        left(coalesce(new.review_notes,'A vehicle verification document needs to be replaced.'),240),
        'vehicle_document_correction',
        '/seller-portal/products'
      );
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.notify_seller_of_vehicle_document_correction() from public, anon, authenticated;
drop trigger if exists vehicle_document_correction_notification on public.vehicle_listing_documents;
create trigger vehicle_document_correction_notification
after update of review_status on public.vehicle_listing_documents
for each row execute function public.notify_seller_of_vehicle_document_correction();

drop policy if exists "Sellers remove pending or rejected vehicle documents" on public.vehicle_listing_documents;
create policy "Sellers replace rejected vehicle documents"
on public.vehicle_listing_documents
for delete to authenticated
using (
  uploaded_by = (select auth.uid())
  and review_status = 'rejected'
);

drop policy if exists "Sellers remove pending or rejected vehicle verification files" on storage.objects;
drop policy if exists "Sellers remove pending vehicle verification files" on storage.objects;
create policy "Sellers replace rejected vehicle verification files"
on storage.objects
for delete to authenticated
using (
  bucket_id = 'seller-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (storage.foldername(name))[2] = 'vehicles'
  and exists (
    select 1 from public.vehicle_listing_documents d
    where d.storage_path = name
      and d.uploaded_by = (select auth.uid())
      and d.review_status = 'rejected'
  )
);
