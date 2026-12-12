drop policy if exists "Store owners manage product images" on public.product_images;

create policy "Store owners manage product images"
on public.product_images
for all
to authenticated
using (
  exists (
    select 1
    from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = product_images.product_id
      and s.owner_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = product_images.product_id
      and s.owner_id = (select auth.uid())
  )
  and (storage.foldername(product_images.storage_path))[1] = (select auth.uid())::text
  and exists (
    select 1
    from storage.objects o
    where o.bucket_id = 'product-images'
      and o.name = product_images.storage_path
  )
);
