drop policy if exists "Published products are public" on public.products;
create policy "Published products are public"
on public.products
for select to anon, authenticated
using (
  (status = 'published' and exists (
    select 1 from public.stores s
    where s.id = products.store_id and s.status = 'active'
  ))
  or exists (
    select 1 from public.stores s
    where s.id = products.store_id and s.owner_id = (select auth.uid())
  )
);

drop policy if exists "Product images follow product visibility" on public.product_images;
create policy "Product images follow product visibility"
on public.product_images
for select to anon, authenticated
using (
  exists (
    select 1
    from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = product_images.product_id
      and (
        (p.status = 'published' and s.status = 'active')
        or s.owner_id = (select auth.uid())
      )
  )
);

drop policy if exists "Vehicle details follow product visibility" on public.vehicle_details;
create policy "Vehicle details follow product visibility"
on public.vehicle_details
for select to anon, authenticated
using (
  exists (
    select 1
    from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = vehicle_details.product_id
      and (
        (p.status = 'published' and s.status = 'active')
        or s.owner_id = (select auth.uid())
      )
  )
);

drop policy if exists "Public read verified vehicle status" on public.public_vehicle_verification_status;
create policy "Public read verified vehicle status"
on public.public_vehicle_verification_status
for select to anon, authenticated
using (
  exists (
    select 1
    from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = public_vehicle_verification_status.product_id
      and p.status = 'published'
      and p.category = 'Cars & Vehicles'
      and s.status = 'active'
  )
);
