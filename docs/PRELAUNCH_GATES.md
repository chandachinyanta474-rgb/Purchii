# PURCHII pre-launch gates

This checklist separates work that can be completed in code from decisions or real-world checks that require the business owner, actual users, a payment provider or qualified advisers. A green build is not proof of a launch-ready marketplace.

## Product and technical work
- [x] Buyer catalogue, search, product pages, cart and COD order placement.
- [x] Seller applications, private verification documents, product and vehicle listing tools, seller order fulfilment and vehicle lead inbox.
- [x] Admin seller/document/product/review/order/support queues, category controls, homepage content controls and audit trail.
- [x] Dealership storefront profile details and direct public contact channels.
- [ ] Run browser-based journeys with real buyer, seller and administrator accounts on desktop and mobile.
- [ ] Test cross-account isolation for orders, carts, seller documents, vehicle documents, seller leads and admin-only actions.
- [ ] Confirm password reset, email confirmation and redirect URLs on the protected preview.
- [ ] Verify all pages, buttons, empty states, error states, file uploads, CSV import and mobile navigation in a browser.
- [ ] Complete accessibility and performance review on representative mobile devices and slower connections.

## Owner actions required
- [ ] Create the owner's PURCHII account, confirm the email and sign in once. Then follow ADMIN_BOOTSTRAP.md to grant the first trusted administrator role from the PURCHII database owner account. Do not share passwords or service-role keys in chat.
- [ ] Create separate test buyer and seller accounts; submit seller documents and listings using test data, then review them as the trusted admin. Do not use fabricated real-world seller identities or documents.
- [ ] Approve the operating business name, registered operator details, contact address and customer support channel for the legal pages and footer.
- [ ] Have the seller agreement, privacy notice, returns/refunds, buyer protection, vehicle terms and platform terms reviewed by a qualified Zambian legal adviser before public launch.

## Commercial and operational decisions required
- [ ] Choose and obtain written approval from a payment provider for a Zambian multi-vendor marketplace, including split settlement, merchant onboarding, refunds, chargebacks/disputes, fees and payout timelines. No online payment or escrow claim is active.
- [ ] Approve category-specific commission rates, the event that makes commission payable, refund/cancellation treatment and COD reconciliation.
- [ ] Approve seller package tiers, listing limits, prices and any trial/free tier.
- [ ] Approve whether vehicle leads or dealership packages will be charged, and the pricing unit.
- [ ] Approve sponsored placement rules, duration, labelling and pricing. Editorial featured listings must not be described as paid unless they are.
- [ ] Decide delivery operating model: seller-managed delivery, platform coordination or courier partners; then approve delivery zones, rates, service levels, proof of delivery and failed-delivery handling.
- [ ] Define staff dispute resolution and refund authorisation. Refunds are not executed by the current COD-only system.

## Release controls
- Keep all work on development; do not merge to main, change production environment variables, promote a deployment or publish a public launch without explicit owner approval.
- Preserve prior protected previews. Share a new preview only after CI passes and the latest Vercel deployment reaches READY.
- Do not populate the live catalogue with sample products, seller identities, reviews or orders. Real sellers must upload their own inventory and pass moderation.
