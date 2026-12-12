create or replace function public.review_product_listing(p_product_id uuid, p_decision text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_product public.products%rowtype;
  v_image_url text;
begin
  if auth.uid() is null or not public.is_marketplace_admin() then
    raise exception 'Administrator access is required';
  end if;
  if p_decision is null or p_decision not in ('publish','reject') then
    raise exception 'Decision must be approve or reject';
  end if;

  select * into v_product
  from public.products
  where id = p_product_id
  for update;

  if not found or v_product.status not in ('draft','pending_review') then
    raise exception 'Listing not found or is not awaiting review';
  end if;

  if p_decision = 'publish' then
    if not exists (
      select 1 from public.stores s
      where s.id = v_product.store_id and s.status = 'active'
    ) then
      raise exception 'The seller store must be active before a listing can be published';
    end if;

    v_image_url := lower(btrim(coalesce(v_product.attributes->>'image_url','')));
    if not exists (
      select 1 from public.product_images pi
      where pi.product_id = p_product_id
    ) and (v_image_url not like 'https://%' and v_image_url not like 'http://%') then
      raise exception 'A listing needs at least one product photo before publication. Ask the seller to upload a photo or add a valid HTTP(S) image URL.';
    end if;

    if exists (
      select 1 from public.vehicle_details vd
      where vd.product_id = p_product_id
    ) and not exists (
      select 1 from public.vehicle_verification_records vr
      where vr.product_id = p_product_id and vr.verification_status = 'verified'
    ) then
      raise exception 'Vehicle registration and ownership documents must be verified before publication';
    end if;

    update public.products
    set status = 'published', published_at = now(), updated_at = now()
    where id = p_product_id;
  else
    update public.products
    set status = 'rejected', published_at = null, updated_at = now()
    where id = p_product_id;
  end if;
end;
$$;

revoke all on function public.review_product_listing(uuid,text) from public, anon;
grant execute on function public.review_product_listing(uuid,text) to authenticated;
