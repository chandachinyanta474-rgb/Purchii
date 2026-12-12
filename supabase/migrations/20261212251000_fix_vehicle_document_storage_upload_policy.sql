drop policy if exists "Sellers upload private vehicle verification files" on storage.objects;
create policy "Sellers upload private vehicle verification files"
on storage.objects
for insert to authenticated
with check (
  bucket_id = 'seller-documents'
  and (storage.foldername(storage.objects.name))[1] = (select auth.uid())::text
  and (storage.foldername(storage.objects.name))[2] = 'vehicles'
  and exists (
    select 1
    from public.products p
    join public.stores s on s.id = p.store_id
    join public.vehicle_details v on v.product_id = p.id
    where p.id::text = (storage.foldername(storage.objects.name))[3]
      and s.owner_id = (select auth.uid())
      and s.status = 'active'
  )
);
