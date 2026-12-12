-- Sellers can edit listing content without bypassing admin moderation.
-- Changes to published/rejected listings return them to admin review.
-- A seller may maintain a gallery of up to six privately uploaded product images.
drop function if exists public.update_seller_listing_content(uuid,text,text,text,text,numeric,integer,text,jsonb,jsonb,text);
create or replace function public.update_seller_listing_content(
  p_product_id uuid,
  p_title text,
  p_description text,
  p_category text,
  p_subcategory text,
  p_price_zmw numeric,
  p_quantity_available integer,
  p_condition text,
  p_attributes jsonb,
  p_vehicle jsonb default null,
  p_image_paths text[] default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_store_id uuid;
  v_current_status public.listing_status;
begin
  if auth.uid() is null then raise exception 'Sign in before editing a listing'; end if;
  if p_title is null or length(trim(p_title)) < 2 or length(trim(p_title)) > 180
     or p_description is null or length(trim(p_description)) < 5
     or p_price_zmw is null or p_price_zmw <= 0
     or p_quantity_available is null or p_quantity_available < 0
     or p_condition is null or p_condition not in ('new','pre_owned','refurbished')
     or p_category is null or p_category not in (
       'Cars & Vehicles','Phones & Technology','Fashion & Clothing',
       'Home & Living','Electronics & Appliances','Beauty & Personal Care',
       'Sports & Outdoors','Automotive','Groceries & Essentials','Business & Wholesale'
     ) then
    raise exception 'Check the listing title, description, category, price, stock and condition';
  end if;
  if p_category = 'Cars & Vehicles' and (
    p_vehicle is null or coalesce(trim(p_vehicle->>'make'),'') = ''
    or coalesce(trim(p_vehicle->>'model'),'') = ''
    or coalesce((p_vehicle->>'year')::integer,0) < 1950
    or coalesce((p_vehicle->>'year')::integer,0) > 2100
    or (nullif(p_vehicle->>'mileage_km','') is not null and (p_vehicle->>'mileage_km')::integer < 0)
  ) then raise exception 'Vehicle listings require a valid make, model, year and mileage'; end if;
  if p_image_paths is not null and (
    cardinality(p_image_paths) > 6
    or exists (select 1 from unnest(p_image_paths) as paths(path) where split_part(paths.path,'/',1) <> auth.uid()::text)
    or exists (
      select 1 from unnest(p_image_paths) as paths(path)
      left join storage.objects o on o.bucket_id='product-images' and o.name=paths.path
      where o.id is null
    )
  ) then raise exception 'Product photos must be existing uploads owned by your seller account (maximum six)'; end if;

  select store_id,status into v_store_id,v_current_status from public.products where id=p_product_id for update;
  if not found then raise exception 'Listing not found'; end if;
  if not exists(select 1 from public.stores s where s.id=v_store_id and s.owner_id=auth.uid() and s.status='active') then
    raise exception 'You can only edit listings owned by your active store';
  end if;

  update public.products
  set title=trim(p_title),description=trim(p_description),category=p_category,
      subcategory=nullif(trim(coalesce(p_subcategory,'')),''),
      price_zmw=p_price_zmw,quantity_available=p_quantity_available,
      condition=p_condition,attributes=coalesce(p_attributes,'{}'::jsonb),
      status=case when v_current_status in ('published','rejected') then 'pending_review'::public.listing_status else v_current_status end,
      published_at=case when v_current_status in ('published','rejected') then null else published_at end,
      updated_at=now()
  where id=p_product_id;

  if p_category='Cars & Vehicles' then
    insert into public.vehicle_details(product_id,make,model,year,mileage_km,transmission,fuel_type,body_type,engine_capacity,colour,viewing_town,negotiable)
    values(p_product_id,trim(p_vehicle->>'make'),trim(p_vehicle->>'model'),(p_vehicle->>'year')::smallint,
      nullif(p_vehicle->>'mileage_km','')::integer,nullif(p_vehicle->>'transmission',''),
      nullif(p_vehicle->>'fuel_type',''),nullif(p_vehicle->>'body_type',''),
      nullif(p_vehicle->>'engine_capacity',''),nullif(p_vehicle->>'colour',''),
      nullif(p_vehicle->>'viewing_town',''),coalesce((p_vehicle->>'negotiable')::boolean,true))
    on conflict(product_id) do update set make=excluded.make,model=excluded.model,year=excluded.year,
      mileage_km=excluded.mileage_km,transmission=excluded.transmission,fuel_type=excluded.fuel_type,
      body_type=excluded.body_type,engine_capacity=excluded.engine_capacity,colour=excluded.colour,
      viewing_town=excluded.viewing_town,negotiable=excluded.negotiable;
  else
    delete from public.vehicle_details where product_id=p_product_id;
  end if;

  if p_image_paths is not null then
    delete from public.product_images where product_id=p_product_id;
    insert into public.product_images(product_id,storage_path,alt_text,sort_order)
    select p_product_id,paths.path,trim(p_title),(paths.ordinality-1)::integer
    from unnest(p_image_paths) with ordinality as paths(path,ordinality);
  end if;
end;
$$;
revoke all on function public.update_seller_listing_content(uuid,text,text,text,text,numeric,integer,text,jsonb,jsonb,text[]) from public,anon;
grant execute on function public.update_seller_listing_content(uuid,text,text,text,text,numeric,integer,text,jsonb,jsonb,text[]) to authenticated;
