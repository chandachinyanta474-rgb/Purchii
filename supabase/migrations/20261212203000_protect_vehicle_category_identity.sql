-- Keep the Cars & Vehicles identifier stable because vehicle-specific checkout,
-- moderation, verification and CSV import safeguards currently key off this name.
create or replace function public.admin_update_marketplace_category(
  p_category_id uuid,p_name text,p_short_name text,p_subcategories jsonb,p_sort_order integer,p_is_active boolean
)
returns void language plpgsql security definer set search_path = ''
as $function$
declare v_old_name text;
begin
  if not public.is_marketplace_admin() then raise exception 'Administrator access is required'; end if;
  if p_name is null or length(trim(p_name)) not between 2 and 80
     or p_short_name is null or length(trim(p_short_name)) not between 2 and 24
     or p_subcategories is null or jsonb_typeof(p_subcategories) <> 'array' then
    raise exception 'Category details are invalid';
  end if;
  select name into v_old_name from public.marketplace_categories where id=p_category_id for update;
  if not found then raise exception 'Category not found'; end if;
  if v_old_name='Cars & Vehicles' and trim(p_name)<>'Cars & Vehicles' then
    raise exception 'The Cars & Vehicles category name is reserved by vehicle verification and checkout safeguards.';
  end if;
  if v_old_name <> trim(p_name) then update public.products set category=trim(p_name) where category=v_old_name; end if;
  update public.marketplace_categories
  set name=trim(p_name),short_name=trim(p_short_name),subcategories=p_subcategories,
      sort_order=greatest(0,coalesce(p_sort_order,0)),is_active=coalesce(p_is_active,true),updated_at=now()
  where id=p_category_id;
  insert into public.admin_audit_log(actor_id,action,entity_type,entity_id,details)
  values(auth.uid(),'marketplace_category_updated','marketplace_category',p_category_id,
    jsonb_build_object('previous_name',v_old_name,'name',trim(p_name),'is_active',coalesce(p_is_active,true)));
end;
$function$;
revoke all on function public.admin_update_marketplace_category(uuid,text,text,jsonb,integer,boolean) from public;
revoke all on function public.admin_update_marketplace_category(uuid,text,text,jsonb,integer,boolean) from anon;
grant execute on function public.admin_update_marketplace_category(uuid,text,text,jsonb,integer,boolean) to authenticated;
