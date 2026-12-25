# Purchii setup

Purchii is a single-owner online retail store. Customers browse the catalogue; only an authenticated account explicitly listed in public.store_admins can manage products, suppliers and private costs.

## Existing backend

The PURCHII Supabase project is active and healthy.

Project reference: fqvnzybospdtjkjuyyqk

The additive single-owner store migration has been applied. It creates:
- public.store_admins
- public.store_products
- public.store_suppliers
- public.store_product_costs
- the public purchii-products image bucket and restricted upload policies

The migration does not delete or modify the legacy marketplace tables.

## Configure the owner account

In Supabase Dashboard, create the owner's user under Authentication. Public sign-ups should remain disabled because Purchii is not a multi-vendor platform.

Copy that user's UUID and run this once in the SQL Editor:

    insert into public.store_admins (user_id)
    values ('PASTE_OWNER_AUTH_USER_UUID_HERE');

Only users in store_admins can access the private owner dashboard at /owner. The table has no public insert policy, so visitors cannot grant themselves admin access.

## Manage products

Sign in at /owner using the owner account. Add products, update ZMW selling prices, upload product images, set products to draft or published, and record supplier and fulfilment costs. Supplier costs are stored separately from public product data and are protected by Row Level Security.

## Frontend environment

The Vercel preview branch has the required VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY variables configured. The publishable key is safe for browser use; never expose a service-role or secret key in frontend code.

For local development, copy .env.example to .env.local and set the same two variables.

## Current implementation boundary

The storefront, product catalogue connection, shopping bag and private product-management UI are in place. Checkout/payment processing, order management, delivery integrations, customer accounts and newsletter subscriptions are not enabled yet. Do not accept real payments or advertise guaranteed delivery times until those workflows have been configured and tested.
