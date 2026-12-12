create or replace function public.admin_set_featured_listing(p_product_id uuid, p_is_featured boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current_featured boolean;
  v_store_status text;
  v_featured_count integer;
begin
  if auth.uid() is null or not public.is_marketplace_admin() then
    raise exception 'Administrator access is required';
  end if;
  if p_is_featured is null then
    raise exception 'Choose whether the listing should be featured';
  end if;

  perform pg_advisory_xact_lock(72841, 1);

  select p.is_featured, s.status
  into v_current_featured, v_store_status
  from public.products p
  join public.stores s on s.id = p.store_id
  where p.id = p_product_id and p.status = 'published'
  for update of p;

  if not found then
    raise exception 'Only a published listing from an existing store can be featured';
  end if;

  if p_is_featured and v_store_status <> 'active' then
    raise exception 'The seller store must be active before its listing can be featured';
  end if;

  if p_is_featured and not coalesce(v_current_featured,false) then
    select count(*)::integer into v_featured_count
    from public.products p
    join public.stores s on s.id = p.store_id
    where p.is_featured = true
      and p.status = 'published'
      and s.status = 'active';

    if v_featured_count >= 8 then
      raise exception 'PURCHII can feature up to eight published listings at a time';
    end if;
  end if;

  update public.products
  set is_featured = p_is_featured, updated_at = now()
  where id = p_product_id;

  insert into public.admin_audit_log(actor_id,action,entity_type,entity_id,details)
  values(auth.uid(),'featured_listing_updated','product',p_product_id,
    jsonb_build_object('is_featured',p_is_featured));
end;
$$;

revoke all on function public.admin_set_featured_listing(uuid,boolean) from public, anon;
grant execute on function public.admin_set_featured_listing(uuid,boolean) to authenticated;
