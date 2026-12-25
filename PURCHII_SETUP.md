# Purchii setup

Purchii is now structured as a single-owner online retail store. Customers browse the catalogue; only an authenticated account explicitly listed in public.store_admins can manage products, suppliers and private costs.

## 1. Restore the existing Supabase project

The existing PURCHII Supabase project is currently paused. Restore it in the Supabase dashboard before applying the new schema or connecting the website. Restoring a paused project may affect billing depending on the plan.

Project reference: fqvnzybospdtjkjuyyqk

## 2. Apply the store migration

Deploy supabase/migrations/20261225000100_single_owner_store.sql to the PURCHII project using the Supabase CLI migration workflow. The migration is additive: it creates the new store tables and image bucket without deleting the old marketplace tables or records.

## 3. Configure the frontend

Copy .env.example to .env.local for local development and set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.

Add the same two values to the Purchii Vercel project's Environment Variables for Preview and Production, then redeploy. Use the project's publishable key, never a service-role or secret key in browser code.

## 4. Create the store owner account

In Supabase Dashboard, create the owner's user under Authentication. Public sign-ups should remain disabled because Purchii is not a multi-vendor platform.

Copy that user's UUID and run this once in the SQL Editor:

    insert into public.store_admins (user_id)
    values ('PASTE_OWNER_AUTH_USER_UUID_HERE');

Only users in store_admins can access the private owner dashboard at /owner. The table has no public insert policy, so visitors cannot grant themselves admin access.

## 5. Manage products

Sign in at /owner using the owner account. Add products, update ZMW selling prices, upload product images, set products to draft or published, and record supplier and fulfilment costs. Supplier costs are stored separately from public product data and are protected by Row Level Security.

## Current implementation boundary

The storefront, product catalogue connection, shopping bag and private product-management UI are in place. Checkout/payment processing, order management, delivery integrations, customer accounts and newsletter subscriptions are not enabled yet. Do not accept real payments or advertise guaranteed delivery times until those workflows have been configured and tested.