-- Sellers may edit catalogue content and stock, but never publish, feature, or reassign records.
revoke update on table public.products from authenticated;
grant update (title, slug, description, category, subcategory, attributes, price_zmw, compare_at_zmw, quantity_available, condition)
on table public.products to authenticated;

-- Sellers may edit store details, but cannot self-activate or self-verify a store.
revoke update on table public.stores from authenticated;
grant update (name, description, phone, email, town, province, logo_url, cover_url, website_url, whatsapp_phone)
on table public.stores to authenticated;

create or replace function public.archive_seller_listing(p_product_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Sign in before archiving a listing'; end if;
  update public.products p set status = 'archived', published_at = null, updated_at = now()
  where p.id = p_product_id
    and exists (select 1 from public.stores s where s.id = p.store_id and s.owner_id = auth.uid());
  if not found then raise exception 'Listing not found or not owned by your store'; end if;
end;
$$;
revoke all on function public.archive_seller_listing(uuid) from public, anon;
grant execute on function public.archive_seller_listing(uuid) to authenticated;
