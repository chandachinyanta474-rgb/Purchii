# PURCHII development plan

## Working agreement
- GitHub `main` remains the release branch. All current work stays on `development`.
- Vercel deployments from `development` are private previews. Do not promote or publicly launch without explicit owner approval.
- PURCHII must use a dedicated Supabase project. Never point it at NIRA/ZIN, ZEI-1.0, or nzeru.
- Never put Supabase service-role keys, payment secrets, or other private credentials in browser code or Git.
- Demo/sample listings, metrics, seller identities, reviews, and orders must be clearly labelled and must never be mistaken for live marketplace data.

## Current implementation status — 12 December 2026

### Customer marketplace — frontend preview implemented
- [x] Responsive homepage, category navigation, search, sorting and category filters.
- [x] Featured-product carousel with matching image, title and price; manual previous/next controls.
- [x] Product cards no longer crossfade to a different product on hover.
- [x] Product detail pages, image gallery, local cart and wishlist.
- [x] Vehicle category is a primary catalogue category, not a secondary accessory category.
- [x] Checkout preview with cash-on-delivery selection only, local order confirmation and order history.
- [x] Order tracking reflects the saved order status; unknown order references are not replaced by unrelated sample orders.
- [x] Guest profile editor, sign-in and sign-up screens prepared for Supabase Auth.
- [x] Local address book with create, edit, remove and default-address selection; checkout can prefill a saved address.
- [x] Local return request, review draft and support request flows.
- [x] Unmatched routes show a helpful recovery page rather than a blank screen.

### Vehicles — frontend preview implemented
- [x] Dedicated Cars & Vehicles catalogue route and prominent homepage entry.
- [x] Structured make, model, year, mileage, fuel, transmission and body-type fields.
- [x] Make, model, year, mileage, fuel and transmission filters.
- [x] Vehicle enquiry route and seller profile pages.
- [x] Buyer warning to inspect vehicles and verify ownership documents before any deposit.
- [x] All sample vehicle listings and seller profiles remain explicitly unverified.

### Seller workspace — local prototype implemented
- [x] Multi-step seller application draft with saved progress and verification-document checklist.
- [x] Payout preference only; no PINs, passwords or bank credentials collected.
- [x] Product and vehicle listing editor with vehicle-specific attributes.
- [x] Draft inventory list with editable price and stock and remove action.
- [x] Seller store settings saved locally.
- [x] Local seller order queue, status progression and dashboard metrics derived from recorded local orders.
- [x] Analytics and payouts no longer show invented sales or balances.
- [x] Supabase Storage upload path prepared and gated behind confirmed backend configuration and seller sign-in.
- [x] Seller application submission can write to the database only after backend opt-in and authenticated sign-in.

### Administration and trust — local preview implemented
- [x] Admin queues are derived from local seller applications, product drafts, orders, support requests and return requests.
- [x] Local review markers and queue search.
- [x] Sample sellers, product ratings, order histories and sales metrics no longer masquerade as verified activity.
- [ ] Real admin authentication, role checks and server-side moderation UI remain blocked on backend setup; server-side approval/moderation functions are staged.
- [ ] Persistent audit log and privileged admin actions remain to be wired to the live database.

## Important preview limitations
The current frontend workflows that are not connected to a confirmed backend use this browser's local storage. They do not sync between devices, browsers, sellers or customers. The catalogue is sample data, not confirmed stock or real prices. Delivery charges shown in the prototype are illustrative. No real payment is taken, no inventory is reserved by local checkout, and no seller application is sent to a review team unless the dedicated backend is explicitly enabled and the schema has been applied.

## Backend readiness and security
- [x] Supabase browser client is prepared and accepts only a publishable/legacy anon key.
- [x] An explicit `VITE_PURCHII_BACKEND_READY=true` opt-in is required before the client connects, preventing accidental connection to another Supabase project.
- [x] Initial schema draft includes profiles, stores, products, vehicle details, orders, order items, multi-seller order associations, wishlists, reviews, seller applications and support requests.
- [x] RLS policies restrict seller ownership and trusted admin actions; sellers cannot publish or feature their own listings.
- [x] Product image bucket and per-user upload policies are staged.
- [x] Atomic cash-on-delivery checkout RPC recalculates product prices, locks stock rows, blocks vehicles from standard cart checkout and creates multi-seller orders.
- [x] Seller-scoped order status RPC and admin-only seller approval/listing moderation functions are staged.
- [x] Direct browser writes to order headers/items are blocked; seller-order mapping and RLS policies are staged.
- [x] Drafted a server-side checkout RPC that recalculates prices, locks stock and creates multi-seller orders atomically; it has not yet been applied or tested.
- [x] Drafted a seller fulfilment RPC scoped to an explicitly owned active store; it has not yet been applied or tested.
- [ ] Apply and test the migration on a confirmed, dedicated PURCHII project.
- [ ] Run Supabase security/performance advisors and verify every RLS policy and storage rule against live test accounts.
- [ ] Configure the Vercel browser-safe variables only after project identity is confirmed.

A Supabase integration project reference is present in Vercel, but it does not match any project available through the currently connected Supabase account. Its identity and ownership therefore remain unverified. The Vercel project currently has no Vite-prefixed browser-safe Supabase URL/key and no backend-ready flag, so the frontend remains disconnected. Do not copy service-role, secret or database credentials into Vite variables. Do not apply the migration or enable the frontend connection until the owner confirms that this is the dedicated PURCHII database and the correct access is available.

## Remaining work before a genuine end-to-end release
1. Confirm access to the dedicated PURCHII Supabase project and apply the reviewed migration.
2. Connect authentication, customer profiles, seller applications, approved stores, products, vehicle details and image uploads.
3. Replace localStorage-only cart/checkout/order workflows with the secure checkout RPC and persistent order reads.
4. Wire seller order status updates and admin moderation to authenticated backend functions and trusted roles.
5. Select and sandbox-test a Zambian payment provider; keep COD as the only active option until then.
6. Agree delivery fees, delivery zones, returns and seller service-level rules.
7. Add email verification, password reset, support notifications and legal documents.
8. Run automated user-flow, mobile, accessibility, security and performance tests.
9. Obtain explicit owner approval before any production deployment.

## Database migration
The prepared schema is in `supabase/migrations/202612120001_initial_marketplace_schema.sql`. It has not been applied to any database. It must be reviewed and tested against the confirmed PURCHII project before activation.
