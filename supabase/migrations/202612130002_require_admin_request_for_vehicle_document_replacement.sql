-- Require an explicit administrator correction decision before replacing
-- approved vehicle evidence, and prevent duplicate pending/approved documents
-- from being inserted through the API.

drop policy if exists "Sellers upload vehicle listing documents" on public.vehicle_listing_documents;
create policy "Sellers upload vehicle listing documents"
on public.vehicle_listing_documents
for insert to authenticated
with check (
  uploaded_by = (select auth.uid())
  and review_status = 'pending'
  and reviewed_at is null
  and reviewed_by is null
  and exists (
    select 1
    from public.products p
    join public.stores s on s.id = p.store_id
    join public.vehicle_details v on v.product_id = p.id
    where p.id = product_id
      and s.id = store_id
      and s.owner_id = (select auth.uid())
      and s.status = 'active'
  )
  and not exists (
    select 1
    from public.vehicle_listing_documents existing
    where existing.product_id = vehicle_listing_documents.product_id
      and existing.document_type = vehicle_listing_documents.document_type
      and existing.review_status in ('pending','approved')
  )
);

drop policy if exists "Sellers upload private vehicle verification files" on storage.objects;
create policy "Sellers upload private vehicle verification files"
on storage.objects
for insert to authenticated
with check (
  bucket_id = 'seller-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (storage.foldername(name))[2] = 'vehicles'
  and exists (
    select 1
    from public.products p
    join public.stores s on s.id = p.store_id
    join public.vehicle_details v on v.product_id = p.id
    where p.id::text = (storage.foldername(name))[3]
      and s.owner_id = (select auth.uid())
      and s.status = 'active'
      and (
        not exists (
          select 1
          from public.vehicle_listing_documents any_doc
          where any_doc.product_id = p.id
            and any_doc.uploaded_by = (select auth.uid())
            and split_part(name, '/', 4) like any_doc.document_type || '-%'
        )
        or (
          exists (
            select 1
            from public.vehicle_listing_documents rejected
            where rejected.product_id = p.id
              and rejected.uploaded_by = (select auth.uid())
              and rejected.review_status = 'rejected'
              and split_part(name, '/', 4) like rejected.document_type || '-%'
          )
          and not exists (
            select 1
            from public.vehicle_listing_documents existing
            where existing.product_id = p.id
              and existing.uploaded_by = (select auth.uid())
              and existing.review_status in ('pending','approved')
              and split_part(name, '/', 4) like existing.document_type || '-%'
          )
        )
      )
  )
);
