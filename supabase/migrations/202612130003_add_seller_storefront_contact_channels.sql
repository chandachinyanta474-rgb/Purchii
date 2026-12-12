-- Optional public contact channels for seller and dealership storefronts.
-- These fields do not affect seller approval, ownership, or verification.
alter table public.stores add column if not exists website_url text, add column if not exists whatsapp_phone text;
alter table public.stores add constraint stores_website_url_http_check check (website_url is null or website_url ~* '^https?://[^[:space:]]+$');
comment on column public.stores.website_url is 'Seller-provided public website URL; displayed only when valid HTTP(S).';
comment on column public.stores.whatsapp_phone is 'Seller-provided public WhatsApp contact number in international format.';

-- Preserve least-privilege access: sellers may edit only public contact fields.
grant update (website_url, whatsapp_phone) on table public.stores to authenticated;
