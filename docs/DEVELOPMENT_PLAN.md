# PURCHII development plan

## Working agreement
- All work remains on GitHub `development`. Keep `main` and production untouched until the owner explicitly approves release.
- Vercel development deployments are previews only. Do not promote or publicly launch without explicit approval.
- Use only the dedicated PURCHII Supabase project. Never connect this application to NIRA/ZIN or another project.
- Never put Supabase service-role keys, payment secrets, private seller documents or other credentials in browser code or Git.
- Sellers own and upload their own catalogues. PURCHII reviews listings; it does not act as the product seller.
- Demo/sample listings, identities, prices, reviews and orders must never be represented as real activity.

## Product direction
PURCHII is a balanced, nationwide Zambian multi-vendor marketplace. Main product areas include phones and technology, electronics and appliances, fashion, home and living, beauty, sports, groceries, wholesale and cars/vehicles. Cars are a major vertical, not the dominant homepage category. Ordinary products use cart checkout; vehicles use structured specifications, dealership/seller checks and buyer enquiries/viewings.

## Current implementation status — 12 December 2026

### Latest development increment
- Dealership storefronts now have optional public brand/make specialties, service areas, business hours, year established and appointment-based viewing details. Sellers can manage these from Store Settings; public profiles label the information as seller-supplied and remind buyers to confirm before travelling. Store phone and email are now directly actionable on the public profile. The fields are optional and do not affect seller verification.
- Buyers can cancel their own unpaid orders while still in `placed` status and before any seller accepts. Stock restoration, order/seller status changes, seller notifications and the audit record are handled atomically by an authenticated owner-checked RPC. The buyer order history only offers cancellation while the order is eligible.
- Category management is database-backed with ten initial categories, admin-only writes and public read access only for active categories. Browse filters/tabs, seller listing forms and CSV category validation now consume the managed active category list. The homepage category tiles now use that same active category list and admin-controlled display order.
- Admin can curate up to eight already-published listings for unpaid editorial featured placement. A guarded, audited database RPC enforces the eight-listing cap and active-store requirement. Customer browse prioritises featured listings; no sponsored-ad claim or charge is made. Admins can also edit the homepage announcement, hero eyebrow/description and CTA labels through a validated, audited content RPC; the content can be paused without removing the storefront.
- Support requests now include staff replies visible in the buyer's support history; sending a reply creates an in-app notification for the buyer. Replies do not execute refunds or promise a financial remedy.
- Added indexes for the previously unindexed marketplace foreign-key columns identified in the database review.
- Added a database trigger that prevents store owners from changing ownership, active/verification status, seller type, or creation identity fields; normal store profile edits remain available.
- Seller product-image records now require a matching uploaded object in the public product-images bucket and a storage path owned by the authenticated seller. Listing publication also checks the active store and a real photo or HTTP(S) image URL. The database protects the final image on a published listing and seller attributes are updated through the owner-checked listing RPC rather than direct column updates.
- Tightened public row-level visibility so published products, product images, vehicle details and vehicle-verification badges are visible only when their seller store is active; owners and admins retain their authorised views.
- Homepage listing links and cart lines now use canonical live product IDs rather than derived display IDs, preventing accidental sample/live collisions. Listing cards label live seller stock separately from illustrative samples, and the homepage announcement/trust copy reflects live marketplace state.
- Added a buyer-owned cancellation RPC for orders still in `placed` status with pending cash-on-delivery payment. It restores stock, marks seller allocations cancelled, emits the existing seller-status notification trigger and writes an audit record. The buyer order history exposes cancellation only while eligible.
- Added a managed marketplace category table with active/inactive visibility and admin-only write policies. The initial ten categories are seeded from the existing catalogue; the customer browse category filter and tabs now read the managed active list.
- Seller edit workflow now supports removing existing and newly uploaded gallery images, with the retained gallery saved atomically through the existing owner-checked RPC; removed storage objects are cleaned up after the database update.
- Seller edit workflow now exposes product option groups for variants such as storage, size and colour.
- Seller and dealership storefronts support optional official website and WhatsApp contact links; these are seller-editable and do not affect verification.
- Live product detail pages load related recommendations from the published catalogue instead of showing unrelated sample inventory.
- Approved sellers can now be asked by an administrator to replace an outdated verification document. The correction reason is mandatory; the old private file remains recorded until the seller uploads a replacement, and the replacement enters the normal admin review queue.
- Approved vehicle registration, ownership or inspection evidence can also be sent back for an administrator-requested update. The public verified status is withdrawn immediately, and server-side policies require a rejected document before replacement uploads are accepted.

### Customer marketplace
- [x] Responsive storefront, category navigation, search, category and vehicle filters, sorting and product detail routes.
- [x] Homepage hero uses a smoother crossfade/scale transition; technology and everyday categories are prioritised ahead of vehicles in the featured rotation.
- [x] Browse catalogue reads published listings from the dedicated database when backend mode is enabled; otherwise it clearly remains a sample preview.
- [x] Live product detail pages can load directly from a shared product UUID.
- [x] Seller listings can be added to the cart; live checkout calls the atomic `place_order` RPC, requires a signed-in buyer and uses cash on delivery only.
- [x] Live orders can be viewed in the buyer's cross-device order history, confirmation and tracking pages.
- [x] Signed-in customer carts sync through the existing `cart_items` table; successful order placement clears purchased cart rows atomically.
- [x] Customer profile name/phone, saved addresses, wishlist and cart items use Supabase account records when signed in.
- [x] Verified-purchase reviews are submitted against delivered order items; review eligibility is enforced by RLS.
- [x] Buyer returns/refunds are submitted as order-linked support requests; refunds are not automatically executed.
- [x] Signed-in buyers can review their support-request status and read staff replies; staff replies generate an in-app notification. New support requests also generate a receipt notification, and buyers are notified when their reviews are approved or rejected.
- [x] In-app notifications cover order events, seller applications, vehicle enquiries, reviews and support status changes; external email/SMS delivery is still unconfigured.
- [x] Homepage featured rotation reads only the live published catalogue in connected mode. When no real listings exist, the hero displays an empty-state seller invitation rather than fabricated inventory; the standalone sample preview remains clearly labelled.

### Seller onboarding and catalogue
- [x] Seller, buyer portal and administrator workspace stylesheet is imported by the application entry point; responsive workspace styles are no longer orphaned.
- [x] Seller applications are persisted for signed-in applicants; approved active stores are required before seller catalogue access. Applicant writes are limited to their own editable details; submission state and review metadata are server-controlled by a document-validating RPC.
- [x] Private seller verification bucket is configured (`seller-documents`, private, 10 MB, PDF/JPG/PNG only).
- [x] Seller onboarding uploads NRC and proof-of-address documents, with optional PACRA/dealership authority documents. Files are private and visible only to the applicant and authorised admins.
- [x] Admin document review can approve/reject documents; seller activation is blocked until required documents and all submitted documents are approved. Vehicle-document rejection also requires a correction reason, notifies the seller and permits replacement only after rejection. Rejections require a correction reason, display that reason to the applicant and notify the seller. Approved seller identity/business documents can now be marked for update by an administrator with a mandatory reason; only that specific rejected document type can then be replaced, and the replacement returns to pending review. The database also enforces PACRA approval for registered businesses and dealership authority for dealership applicants before store activation.
- [x] Sellers can create product and vehicle listings, upload listing images, and upload their own CSV. CSV supports normal products and structured vehicle rows, including optional image URLs.
- [x] Seller CSV imports enforce a 500-row limit and validate condition, vehicle fuel, transmission and negotiable values before creating draft listings.
- [x] Seller CSV imports create draft records. They do not automatically publish to customers.
- [x] Admin publishing requires an active seller store and at least one uploaded product photo or HTTP(S) image URL; vehicle listings also require verified registration and ownership documents. These checks are enforced in the database, not only the interface.
- [x] Seller portal is guarded by signed-in seller role and an active store.
- [x] Seller portal includes live vehicle lead inbox and viewing appointment updates.
- [x] Seller fulfilment cards now show order date, seller-specific line quantities and prices, delivery recipient, customer phone and delivery address, alongside the current status and next permitted status action.
- [x] Vehicle listings accept private registration and ownership document uploads, with optional inspection reports.
- [x] Seller product inventory, price/stock edits, archive action, full listing editor, store settings, order assignments and analytics use live database records. Editing a published listing returns it to admin review.
- [x] Sellers can upload up to six product photos; catalogue, storefront and product detail pages render the full gallery.
- [x] Seller listing editor supports product option/variant groups such as storage, size and colour, plus removal of existing and newly uploaded photos.
- [x] Sellers can reorder existing and newly uploaded gallery photos with accessible move-up/move-down controls; the selected order is saved with the listing.
- [x] Admin can request an updated copy of an already-approved seller verification document with a mandatory correction reason; the seller can upload a replacement without losing the active store, and the new document returns to admin review.

### Admin and trust
- [x] Admin console is guarded by signed-in profile role `admin`; unauthorised users are denied.
- [x] Admin overview counts live applications, draft listings, orders and support requests.
- [x] Admin seller queue displays private documents, creates time-limited signed URLs and calls admin-only document-review and seller-approval RPCs. Store activation requires approval of the NRC, proof of address and every other document the applicant uploaded.
- [x] Admin product queue approves or rejects seller listings through the server-side moderation RPC.
- [x] Admin vehicle checks queue reviews private registration, ownership and optional inspection documents; server-side publication checks block unverified vehicles.
- [x] Customer review moderation queue publishes or hides verified-purchase reviews.
- [x] Admin order queue reads live orders; support queue can update request status and send a customer-visible written reply.
- [x] Buyer return/refund requests are written to the live support queue and linked to the originating order.
- [x] Database permissions prevent ordinary users from changing their profile role, activating stores, publishing/featuring products or changing store ownership.
- [ ] A first trusted admin account still needs to be bootstrapped manually after the owner creates a PURCHII account. Do not add a public self-service admin-registration path.
- [x] Persistent audit log records seller/store, product publication, seller and vehicle document reviews, customer reviews, order fulfilment, vehicle enquiries and support status changes. Audit details avoid storing private file paths or buyer message content.
- [x] Admin can manage marketplace categories in a dedicated RLS-protected table: add, rename, reorder, update subcategories and hide/show categories; customer browse filters and tabs read the active managed categories.
- [x] Admin can curate up to eight published marketplace listings for editorial featured placement; featured listings sort ahead in customer browse. This is not a paid placement and no fee is charged.
- [ ] Homepage campaign scheduling, commission and seller package settings still need owner-approved business rules and live configuration.

### Vehicles
- [x] Cars & Vehicles is a primary category with structured make/model/year/mileage/fuel/transmission/body-type details and search filters.
- [x] CSV imports can include vehicle specification columns; incomplete vehicle rows are rejected.
- [x] Vehicles are excluded from ordinary cart checkout and use a dedicated guest/signed-in enquiry and viewing-request flow; sellers manage leads in their portal.
- [x] Private seller verification is required before store activation.
- [x] Private vehicle registration, ownership and optional inspection document uploads, admin review workflow and a safe buyer-facing verification status are implemented. Sellers can submit private vehicle documents; only admins can approve or mark a vehicle verified. Admins can request updated copies of previously approved evidence with a mandatory reason; verification is withdrawn until corrected evidence is reviewed.
- [x] Add richer dealership profiles: optional vehicle makes/brands, service areas, opening hours, operating year and appointment-based viewing details. These are seller-supplied public fields and do not affect verification. Vehicle registration, ownership and inspection documents remain private and admin-reviewed.

### Payments, delivery and revenue
- [x] Atomic cash-on-delivery order placement, multi-seller order splitting, cart cleanup and per-store fulfilment updates are implemented in the database.
- [x] Sellers update only their own order assignment through a store-scoped RPC.
- [ ] Online payments and split payouts are not integrated. Do not claim escrow or automatic vendor settlement. Select and contract with a payment provider only after confirming Zambia marketplace eligibility, fees, split settlement and dispute terms.
- [ ] Define platform commissions, seller subscription tiers, featured placements and vehicle lead packages in admin settings.
- [ ] Delivery fees are not yet calculated from live zones. Sellers must confirm delivery arrangements and any fee for now.
- [ ] Courier integration, tracking events, refund execution and settlement ledger remain outstanding. Buyer return/refund requests are recorded in the live admin support queue, but no money is refunded automatically.

### Database and security
- [x] Dedicated PURCHII Supabase project: `fqvnzybospdtjkjuyyqk`, Frankfurt (`eu-central-1`), PostgreSQL 17, healthy.
- [x] Twenty-three public marketplace tables have RLS enabled, including seller application documents, cross-device cart items and vehicle enquiries.
- [x] Private seller-document bucket and public product-image bucket have separate access models.
- [x] Anonymous access cannot place orders, review seller documents, archive listings, read orders or read private seller documents.
- [x] Verified authenticated column privileges: customers cannot change profile role; sellers cannot publish/feature listings or activate/verify stores; sellers can edit permitted product price/stock and store-detail fields.
- [x] Critical Supabase security checks currently report no critical findings. Public vehicle verification is exposed through a minimal RLS-protected status table, not a SECURITY DEFINER view.
- [ ] Security/performance warning review remains: authenticated-only SECURITY DEFINER RPCs are intentional guarded endpoints but need positive/negative tests; multiple permissive RLS policies (44 warnings) remain and need query-by-query review; these currently represent overlapping admin and owner/customer visibility paths. The 14 authenticated SECURITY DEFINER warnings are intentional callable RPCs with authenticated-identity and admin/owner checks, empty search paths and no anonymous execute privilege. Trigger-only SECURITY DEFINER functions are not callable by anon or authenticated clients. Unused anonymous SECURITY DEFINER entry points and one duplicate vehicle enquiry index have been removed. Missing foreign-key indexes identified in the current review have now been added. Critical findings: zero.
- [ ] Test every policy with separate customer, seller, admin and anonymous accounts, including cross-store order access and private document URLs. The approved-seller and vehicle-document update policies have been applied to the dedicated database but still require positive/negative account tests.
- [ ] Reconcile migration filenames in Git with the applied Supabase migration history before using Supabase CLI migration workflows. The schema has been applied directly to the dedicated project and should not be blindly replayed.

### Build and preview
- [x] Browser-safe Supabase URL and publishable key are configured for Vercel Preview deployments from `development` only; production variables remain untouched.
- [x] GitHub CI workflow was changed to run typecheck and production build on development pushes and pull requests.
- [x] GitHub Actions typecheck and production build passed on development commit `d16bf70108c33c0e3856bebe39f7d559b43f272c`.
- [ ] Create and verify a fresh protected development preview after the current code freeze. The existing READY preview for commit `c5dacfa318b5cd8f2dbb2e1119476f8dbd5426f0` remains preserved but does not include the dealership-profile increment. The intermediate build for `60f065799ed609f32702df18c79096a3346a8554` failed on a URL-regex syntax error; corrected in `5619f95ce9ab0a8d17acae1af32e486c191d4c65`, whose GitHub CI typecheck and production build passed. A new Vercel preview for the corrected commit has not yet been verified. The Vercel project reports `live=false`; no production deployment has been made.
- [ ] Create and verify a fresh protected development preview only after the remaining release checks are complete and the owner authorises preview deployment.

## Live data status
The PURCHII database currently contains zero products, zero published listings, zero active stores and zero orders. The managed category table contains ten active categories. The homepage and browse pages now query the live catalogue; no fabricated stock is inserted. This is not a reason to insert fabricated stock. The marketplace will populate when real sellers and dealerships register, submit documents, receive approval, and upload their own catalogues.

## Remaining work before genuine end-to-end release
1. [x] Cart persistence uses canonical live product IDs across homepage, browse, product detail and checkout; listings with variants must be opened to select options before carting. Customer profile defaults no longer assume Lusaka, sign-up requires a name, and support/review receipt and moderation events notify buyers.
2. [x] Complete the vehicle verification submission and review workflow, including private uploads, admin correction reasons, seller notifications, admin-requested replacement of approved evidence, server-side duplicate-upload prevention and a corrected storage-path policy. End-to-end evidence testing remains blocked until the owner creates dedicated seller and admin test accounts.
3. Finish homepage campaign scheduling, commissions and seller package settings; category and editorial featured-listing controls are now database-backed.
4. [x] Buyers can submit order-linked cancellation requests after seller acceptance; all affected store owners receive in-app alerts and the request enters the admin support queue. Early-stage cancellation still restores stock atomically before seller acceptance. Remaining: formal dispute handling, staff-controlled cancellation outcomes and actual refund execution. No refund is processed automatically.
5. Confirm payment provider approval for Zambia marketplace/split payouts; implement sandbox, webhook signature verification, reconciliation and settlement ledger only after approval.
6. Define delivery zones, rates, seller fulfilment SLAs and courier integrations.
7. [x] Add clear pre-launch drafts for buyer protection, delivery/payment, returns/refunds, vehicles, privacy, seller agreement and platform terms. Remaining: insert the registered operator's details and obtain qualified Zambian legal review and regulatory/business readiness confirmation before launch.
8. Bootstrap the first trusted admin account manually after account creation.
9. Run typecheck/build, browser flows, mobile/accessibility, security and performance tests with test accounts.
10. Recruit real vendors and dealerships and test seller CSV imports with their own catalogues.
11. Obtain explicit owner approval before any production deployment.

## Migration and environment notes
The initial schema and least-privilege grants are applied to the dedicated PURCHII Supabase project. Follow-up applied migrations cover profile-role protection, private seller verification documents, seller application submission, admin document review/approval (including approval of every submitted document), document replacement, and seller listing/store column privileges and in-app notification triggers. Vercel Preview variables point to the dedicated project only. Never expose service-role or secret keys in browser variables.

## Verification checkpoint — 12 December 2026

This checkpoint records read-only checks performed against the dedicated PURCHII project and the connected GitHub/Vercel projects. It does not replace signed-in browser tests with real customer, seller and administrator accounts.

- GitHub development head at checkpoint: `e75096b32d98ed3d5760814636b512fe3833c6f8` (seller fulfilment detail improvements). The PURCHII CI workflow completed successfully for this exact commit (typecheck and production build).
- Latest Vercel deployment observed: `dpl_6xcMNzfn5escd4eBneRgY8po7QBN`, state `READY`, branch `development`, commit `eb6d8b45c5066a214ae9e488e0d9063d8587b5a1`. This deployment is behind the GitHub development head above. It is a protected preview, not production; do not treat it as the latest build or as publicly accessible.
- Read-only live database counts: 0 products, 0 active stores, 0 orders and 10 active marketplace categories. No sample inventory has been inserted into the live database.
- Read-only role simulation: anonymous access can read the active category catalogue and public product/store tables, but has no table-level SELECT privilege on orders, profiles or private seller/vehicle document tables. An authenticated non-admin test identity with no matching account rows saw zero orders, profiles or private verification documents. This is a limited policy smoke test, not a substitute for real account-to-account isolation tests.
- SECURITY DEFINER inventory review: 15 authenticated-callable functions were reported by the Supabase linter; each inspected function uses an empty search path and none of those functions is executable by `anon`. The function bodies inspected include authentication and admin/owner checks. Keep the linter warnings visible until positive and negative tests are run with actual buyer, seller and administrator accounts; do not dismiss them solely because the current checks look guarded.
- Migration history is not yet fully reconciled. Git currently has 55 migration files and Supabase records 53 applied migrations. The dealership profile migration and the unused-definer/index migration filenames are aligned to their recorded versions. Four repository files still have no exact migration-history name match (`grant_vehicle_enquiry_insert`, `seller_listing_content_updates`, `vehicle_enquiry_rpc_hardening`, `seller_type_eligibility`), while the applied `support_request_staff_responses` migration has no exact source file. Live schema checks confirm the seller-listing RPC, vehicle-enquiry RPC/policy and seller-type columns exist, but do not prove which historical file created them. Keep this as a reconciliation task; do not blindly replay migrations, reset the database or bulk-sync history. Reconcile each change against the live schema and Git history first.
- Preview refresh remains pending until the owner approves a new protected preview after the outstanding release checks. Production/main remains untouched.


## Latest code verification — 12 December 2026

- Development head: `5619f95ce9ab0a8d17acae1af32e486c191d4c65`.
- GitHub Actions run `49018504148` completed successfully: TypeScript check and Vite production build passed after correcting a malformed URL-validation regex in the dealership settings form.
- Supabase migration `20261212194751_add_dealership_storefront_profile_details` applied successfully. Read-only checks confirmed all five new columns and four constraints exist; anonymous SELECT and authenticated UPDATE column privileges match the intended public-profile/owner-edit model.
- The failed Vercel deployment for the intermediate commit `60f065799ed609f32702df18c79096a3346a8554` is retained as a failed preview record. The prior READY preview remains intact. The corrected commit has not yet been confirmed in a READY Vercel preview.


- Read-only schema inspection confirmed `update_seller_listing_content` and `update_vehicle_enquiry` exist as authenticated-only SECURITY DEFINER functions, with anonymous execution revoked. The vehicle-enquiry INSERT policy restricts submissions to live vehicles and matching store/product IDs. These checks confirm live objects exist, not that all original migration source files are recoverable.


## Latest verification — 12 December 2026

- Development commit `3f1e4733d5c559f6945d43e02881680fc1c5c1ea` passed GitHub Actions run `49019205793` (TypeScript check and Vite production build).
- Homepage copy scheduling migration `20261212195603_schedule_homepage_content` is applied. Read-only checks confirmed both schedule columns, the end-after-start constraint, anonymous read access for display, and no anonymous execution of the admin scheduling RPC.
- Security linter: zero critical security findings. The current database has 25 SECURITY DEFINER functions, all with an empty search path; none is executable by `anon`. Fifteen are intentionally callable by `authenticated` for guarded marketplace workflows, and all fifteen inspected bodies include an authenticated identity or administrator guard. The linter still reports 44 multiple-permissive-policy performance warnings, mainly where admin visibility overlaps with owner/customer access. These require careful per-table review and real-account tests before any consolidation.
- Browser journeys and account-to-account isolation remain unverified because no dedicated buyer, seller and first admin test accounts have been created. The latest READY Vercel preview remains the preserved earlier build; do not treat it as containing these latest changes.


## Final development checkpoint — 12 December 2026

- Latest development head before this documentation update: `26ad9ca02c6ff780424645f54b2d0d4521881226`; GitHub Actions run `49019318649` passed TypeScript and Vite production build.
- Homepage schedule migration is recorded in both Git (`20261212195603_schedule_homepage_content.sql`) and Supabase migration history. The legacy homepage-copy RPC remains available for the preserved older preview; the current app uses the new guarded scheduling RPC.
- Live catalogue remains empty: zero real products, zero active seller stores and zero orders; ten active categories. Do not seed fake listings.
- The last READY Vercel preview is still the earlier commit `c5dacfa318b5cd8f2dbb2e1119476f8dbd5426f0`; no new READY preview for the current code head has been verified. Prior preview deployments have not been deleted or promoted.
- No production deployment has been made. `main` remains untouched.
