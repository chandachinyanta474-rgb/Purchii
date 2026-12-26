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

The storefront, product catalogue connection, shopping bag and private product-management UI are in place. The owner dashboard also includes an Orders & Fulfilment screen at /owner/orders and a separate Supplier Purchase Orders screen at /owner/supplier-orders.

## Order and payment architecture

The additive order migration creates:
- store_orders: customer/delivery snapshot, ZMW totals, payment state and fulfilment state
- store_order_items: immutable product name, unit price and quantity snapshots
- store_order_events: owner activity/audit history
- store_order_notifications: queued customer/owner notification records
- store_payment_events: provider event ledger with a unique provider/event ID to reject duplicate callbacks
- store_checkout_rate_limits: hashed-IP rate limiting for guest checkout

Guest order creation is server-side through the Supabase Edge Function create-order. It re-reads active product prices from the database, rejects invalid quantities, applies idempotency and rate limiting, and never trusts totals supplied by a browser. The function is intentionally gated: it returns 503 unless PURCHII_CHECKOUT_ENABLED=true is set after a payment provider has been selected and tested. It currently creates unpaid/awaiting-payment orders only; it does not mark orders paid or trigger supplier fulfilment. Payment status cannot be changed by the authenticated owner client: only the server-side provider webhook will receive the required database privileges. A database transition guard prevents unpaid orders from entering fulfilment and enforces the fulfilment sequence.

Supplier procurement is recorded separately in store_supplier_orders, store_supplier_order_items and store_supplier_order_events. The database blocks supplier PO creation unless the linked customer order is verified paid and in Processing. PO line totals and PO totals are database-derived; a PO cannot be marked placed until all selected lines have a confirmed positive supplier unit cost. The customer order cannot advance to Supplier Order Placed until all supplier POs linked to it are placed or further along.

## Before accepting customer orders

1. Choose a Zambia-supported payment provider and confirm settlement, fees, refund handling and webhook support.
2. Implement that provider's checkout initiation and signed webhook verification. Only a verified provider callback may set payment_status=paid and paid_at.
3. At that verified-payment event, create customer and owner notification records and send email through a verified sender domain (for example, with RESEND_API_KEY and PURCHII_FROM_EMAIL configured).
4. Add the owner account to store_admins. Do not place supplier orders until payment is verified.
5. Test success, failure, duplicate callbacks, amount mismatch, cancellation and refund flows in the provider's sandbox before enabling checkout.

No live payment method is connected yet. Do not accept real customer payments, mark orders paid manually, or promise delivery dates until the provider and fulfilment workflow have been tested. Supplier costs remain private and separate from customer-facing product prices.
