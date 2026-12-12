-- Prevent self-service profile edits from escalating a customer to seller/admin.
-- Seller role changes remain controlled by the SECURITY DEFINER approval workflow.
revoke update on table public.profiles from authenticated;
grant update (full_name, phone, avatar_url) on table public.profiles to authenticated;
