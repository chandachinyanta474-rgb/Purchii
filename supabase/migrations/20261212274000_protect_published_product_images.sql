revoke update (attributes) on public.products from authenticated;

create or replace function public.prevent_removing_last_published_product_image()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_status text;
  v_image_url text;
begin
  if tg_op = 'DELETE' or (tg_op = 'UPDATE' and old.product_id is distinct from new.product_id) then
    select status::text, lower(btrim(coalesce(attributes->>'image_url','')))
    into v_status, v_image_url
    from public.products
    where id = old.product_id;

    if v_status = 'published'
       and v_image_url not like 'https://%'
       and v_image_url not like 'http://%'
       and not exists (
         select 1
         from public.product_images pi
         where pi.product_id = old.product_id
           and pi.id <> old.id
       ) then
      raise exception 'A published listing must keep at least one product photo';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.prevent_removing_last_published_product_image() from public, anon, authenticated;
drop trigger if exists protect_last_published_product_image on public.product_images;
create trigger protect_last_published_product_image
before delete or update of product_id on public.product_images
for each row execute function public.prevent_removing_last_published_product_image();
