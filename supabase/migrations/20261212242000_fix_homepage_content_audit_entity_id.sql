create or replace function public.admin_update_homepage_content(
  p_announcement_text text,
  p_hero_eyebrow text,
  p_hero_description text,
  p_primary_cta_text text,
  p_secondary_cta_text text,
  p_is_active boolean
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
  if length(btrim(coalesce(p_announcement_text,''))) not between 5 and 160
     or length(btrim(coalesce(p_hero_eyebrow,''))) not between 3 and 70
     or length(btrim(coalesce(p_hero_description,''))) not between 20 and 240
     or length(btrim(coalesce(p_primary_cta_text,''))) not between 2 and 24
     or length(btrim(coalesce(p_secondary_cta_text,''))) not between 2 and 24 then
    raise exception 'Homepage text is outside the allowed length. Please review each field.';
  end if;

  update public.marketplace_homepage_content
  set announcement_text = btrim(p_announcement_text),
      hero_eyebrow = btrim(p_hero_eyebrow),
      hero_description = btrim(p_hero_description),
      primary_cta_text = btrim(p_primary_cta_text),
      secondary_cta_text = btrim(p_secondary_cta_text),
      is_active = coalesce(p_is_active,true),
      updated_at = now(),
      updated_by = auth.uid()
  where id = 'main';

  insert into public.admin_audit_log(actor_id,action,entity_type,entity_id,details)
  values(
    auth.uid(),
    'updated_homepage_content',
    'homepage_content',
    '00000000-0000-0000-0000-000000000001'::uuid,
    jsonb_build_object('is_active',coalesce(p_is_active,true))
  );
end;
$$;

revoke all on function public.admin_update_homepage_content(text,text,text,text,text,boolean) from public, anon;
grant execute on function public.admin_update_homepage_content(text,text,text,text,text,boolean) to authenticated;
