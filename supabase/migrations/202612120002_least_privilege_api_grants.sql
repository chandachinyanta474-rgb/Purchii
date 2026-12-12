-- Tighten browser-role privileges after the initial schema deployment.
-- The Supabase project had broad default grants; RLS alone is not a substitute
-- for least-privilege table and function grants.

revoke all privileges on all tables in schema public from anon, authenticated;
revoke all privileges on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant usage on schema public to anon, authenticated;

-- Anonymous visitors can read only the public catalogue surface.
grant select on public.stores, public.products, public.product_images,
  public.vehicle_details, public.reviews to anon;

-- Authenticated table privileges; row-level security restricts ownership and
-- keeps privileged moderation and fulfilment actions limited to trusted admins.
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.stores, public.products,
  public.product_images, public.vehicle_details, public.addresses,
  public.wishlists, public.vehicle_verification_records to authenticated;
grant select, insert, update, delete on public.orders, public.order_items,
  public.order_sellers, public.seller_applications, public.support_requests,
  public.reviews to authenticated;

-- Checked RPCs are callable only by signed-in users.
grant execute on function public.is_marketplace_admin() to authenticated;
grant execute on function public.place_order(jsonb, jsonb, text) to authenticated;
grant execute on function public.update_seller_order_status(uuid, uuid, text) to authenticated;
grant execute on function public.approve_seller_application(uuid, text) to authenticated;
grant execute on function public.review_product_listing(uuid, text) to authenticated;

-- Future public-schema objects remain private by default to browser roles.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated;
