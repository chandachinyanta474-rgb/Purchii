# PURCHII development plan

## Working agreement
- The GitHub `main` branch is the release branch. Development happens on `development`.
- Vercel previews are for private review; do not make a public launch or promote a deployment without explicit owner approval.
- Purchii must use a dedicated Supabase project. Never point it at NIRA/ZIN, ZEI-1.0, or nzeru.
- Never put Supabase service-role keys, payment secrets, or other private credentials in browser code or Git.
- Demo/sample listings, metrics, seller identities, reviews, and orders must be clearly labelled and must never be mistaken for live marketplace data.

## Platform acceptance checklist
### Customer marketplace
- [ ] Responsive home, category browsing, full-text search, sorting and filters
- [ ] Product detail pages, image galleries, stock/variation handling
- [ ] Cart with per-seller delivery calculations
- [ ] Customer accounts, profile and saved addresses
- [ ] Checkout and order history/tracking
- [ ] Wishlist, verified-purchase reviews, returns/disputes and support

### Vehicles (core category)
- [ ] Dedicated Cars & Vehicles landing and search experience
- [ ] Make, model, year, price, mileage, fuel, transmission, body type and location filters
- [ ] Vehicle-specific details, multiple images, seller/dealer profile and enquiry flow
- [ ] Clear sample/demo labels until real dealers and inventory are onboarded
- [ ] Buyer guidance to inspect vehicle and verify ownership/documentation before payment

### Sellers
- [ ] Seller application and review workflow
- [ ] Seller store profile and settings
- [ ] Product and vehicle listing creation/edit/archive
- [ ] Image uploads and stock management
- [ ] Seller order fulfilment and customer messaging
- [ ] Accurate analytics based on real orders only

### Administration and trust
- [ ] Role-protected admin area (never rely on hidden links in the UI)
- [ ] Seller, product, vehicle and review moderation
- [ ] Order oversight, returns/disputes and support queues
- [ ] Audit trail for privileged actions
- [ ] Privacy, terms, delivery and returns documents reviewed before launch

### Integrations and launch gates
- [ ] Dedicated database, schema, Row Level Security and storage policies tested
- [ ] Email verification, password reset and account lifecycle tested
- [ ] Payment provider selected and sandbox-tested; no fake paid status
- [ ] Delivery rules and seller fees agreed
- [ ] Automated build, typecheck, lint and core user-flow tests pass
- [ ] Mobile, desktop, accessibility, security and performance review
- [ ] Owner explicitly approves public launch

## Current code audit (12 December 2026)
The current Vite/React project has a substantial visual prototype and routes for browse, product, cart, checkout, account, seller and admin. Several important paths are still prototype-only:
- Product/catalogue and seller data are hard-coded in `marketplace.ts`.
- Cart, orders, wishlist and seller drafts are stored in browser localStorage, not shared between devices or users.
- Checkout creates a local demo order; it does not reserve stock or create a server-side order.
- Payment options are labels only; Airtel Money and MTN MoMo are not integrated.
- Seller and admin screens contain hard-coded sample names, statistics and queues. The admin route is not yet protected by server-side role checks.
- Seller onboarding says document handling and payout details are not connected to live services.
- Vehicle entries are explicitly examples and not real inventory.

These are development tasks, not launch-ready features. The platform should remain protected until all launch gates pass.

## Database
The initial schema is staged at `supabase/migrations/202612120001_initial_marketplace_schema.sql`. It is a draft for the dedicated Purchii Supabase project and has not been applied or security-tested against a live database yet.
