-- Purchii is now an owner-operated storefront. Legacy multi-vendor RPCs
-- are not part of the active customer/owner application. Keep them unavailable
-- to browser-authenticated users until a future feature explicitly needs them.
-- SECURITY DEFINER routines retain their server-side definitions and are not
-- dropped; this only removes the authenticated role's ability to invoke them.

REVOKE EXECUTE ON FUNCTION public.admin_schedule_homepage_content(text,text,text,text,text,boolean,timestamptz,timestamptz) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_set_featured_listing(uuid,boolean) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_update_homepage_content(text,text,text,text,text,boolean) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_update_marketplace_category(uuid,text,text,jsonb,integer,boolean) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.approve_seller_application(uuid,text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.archive_seller_listing(uuid) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.cancel_buyer_order(uuid) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.place_order(jsonb,jsonb,text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.review_customer_review(uuid,text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.review_product_listing(uuid,text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.review_seller_application_document(uuid,text,text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.review_vehicle_listing_document(uuid,text,text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.submit_seller_application(uuid,text,text,text,text,text,text,text,text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.update_seller_listing_content(uuid,text,text,text,text,numeric,integer,text,jsonb,jsonb,text[]) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.update_seller_order_status(uuid,uuid,text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.update_vehicle_enquiry(uuid,text,timestamptz,text) FROM authenticated;
