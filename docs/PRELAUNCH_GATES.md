# PURCHII Zambia launch-readiness register

**Current decision: NOT READY FOR PUBLIC COMMERCIAL LAUNCH.** The application can be used for controlled internal testing, but a successful build or working preview is not legal, operational, security or payment clearance. Do not promote to production until every critical gate below has evidence and the owner approves release.

This register is an engineering and operational checklist, not legal advice. Have a Zambian lawyer and the relevant regulators confirm the application of current laws to PURCHII's actual business model.

## 1. Zambia legal and regulatory gates — critical

- [ ] **Data Protection Commission registration before continuing live personal-data processing.** PURCHII collects account names, emails, phone numbers, delivery addresses, seller application data and identity/verification documents. Obtain written advice on whether PURCHII must register as a data controller, processor, or both for each processing activity, then complete the applicable DPC registration(s) and retain the certificate. The Data Protection Act 2021, sections 19–21, prohibits processing without registration, subject to any applicable statutory exemption confirmed by the DPC. The DPC registration guidance asks for processing purposes, categories of data subjects, sharing, overseas transfers, storage and security details.
- [ ] **Cross-border data hosting and transfers.** Confirm the Supabase project region, Vercel hosting/logging locations, email/storage/analytics providers and support access locations. Map every international transfer and obtain any DPC authorisation required before transferring personal data outside Zambia. Put appropriate processor agreements and safeguards in place.
- [ ] **Privacy governance.** Complete a data inventory and lawful-basis assessment; data minimisation; clear collection notices at each form; retention/deletion schedule; data-subject request workflow (access, correction, objection, restriction, portability and erasure as applicable); breach detection, response and regulator/data-subject notification procedure; staff access controls; and processor contracts. Do not collect NRC or other high-risk data unless the purpose, lawful basis, necessity, retention and access controls are documented.
- [ ] **Electronic commerce supplier registration.** Obtain written confirmation from the relevant Authority and complete any supplier registration required by section 63(8) of the Electronic Communications and Transactions Act 2021. Confirm the correct Authority and current application route rather than assuming.
- [ ] **Seller and platform disclosures.** Before any offer can be published, collect and display the supplier's full name/legal status, appropriate physical/service address for legal service, phone, email, website where applicable, company registration details and place of registration, accurate product characteristics, full price including delivery/taxes/fees, payment method, delivery timing, transaction records, returns/refunds/guarantees and privacy/security information. Confirm how PURCHII itself must disclose its own legal operator details.
- [ ] **Consumer rights and checkout.** Legal review and implementation of the pre-order review/correction/withdrawal flow; cancellation and cooling-off rights and exceptions; performance and unavailable-stock refunds; order record access; and complaint escalation. Do not use blanket “no refunds” or disclaimers that attempt to remove statutory rights. The Electronic Communications and Transactions Act 2021 includes supplier-information duties, transaction review/correction, cancellation, cooling-off and performance requirements.
- [ ] **Consumer protection oversight.** Finalise complaint handling, seller accountability, prohibited/fraudulent goods rules, price transparency, truthful advertising, review integrity, product safety/recall handling and cooperation with CCPC. No seller may hide identity/contact information behind a platform disclaimer.
- [ ] **Business identity and tax.** Confirm the operating legal entity, PACRA status where applicable, TPIN/tax obligations, business bank/mobile-money accounts, registered office and customer-service contact. Obtain tax advice on platform commissions, subscriptions, seller settlements, invoices and VAT/other tax treatment.
- [ ] **Category-specific regulation.** Review restrictions and licences for each category before enabling it (for example vehicles, medicines/health products, food, financial products, alcohol, telecom equipment and other regulated goods). Keep regulated categories disabled until approved rules and checks exist.
- [ ] **Cybersecurity and incident response.** Have a Zambian legal/security review of the current Cyber Security and Cyber Crimes laws and applicable regulator requirements. Establish incident ownership, evidence preservation, notification, recovery and law-enforcement escalation.

## 2. Seller onboarding and verification

- [x] Separate individual, registered-business and dealership application paths.
- [x] PACRA certificate required for registered-business applications; dealership authority required for dealership applications.
- [x] Proof-of-address document is optional in the application flow; it is not a universal barrier for online-first sellers.
- [ ] Collect a usable registered office, business premises or service address for supplier disclosure and legal service where required. A utility bill is only one possible verification method; use proportionate alternatives (for example PACRA record, lease/shared-workspace agreement, bank/business correspondence or manual verification) subject to legal advice.
- [ ] Verify the business name/registration against PACRA or an authoritative record before approval; record who checked it and when.
- [ ] Define proportionate identity verification for individuals, directors and authorised agents. Collect only what is necessary; restrict NRC access, encrypt/protect it, set retention and delete it when no longer needed.
- [ ] Verify seller phone/email, bank or mobile-money payout ownership, dealership authority and ownership/authority for high-risk goods or vehicles.
- [ ] Require seller terms acceptance, accurate listings, stock/availability, product authenticity, price, delivery, warranty and return commitments.
- [ ] Ensure seller approval, document review, suspension, appeal and audit trail are tested.

## 3. Product, UX and technical readiness

- [x] Buyer catalogue, search, product pages, cart and COD order placement.
- [x] Seller applications, private verification-document uploads, product and vehicle listing tools, seller fulfilment and vehicle lead inbox.
- [x] Admin seller/document/product/review/order/support queues, category controls, homepage content controls and audit trail.
- [x] Owner account has trusted admin role in Supabase; account navigation now includes an Admin console link when the profile role is admin.
- [x] Successful sign-in and sign-up with an active session now return to the marketplace home page.
- [ ] Real-account browser journeys with buyer, seller and administrator accounts on desktop and mobile.
- [ ] Cross-account isolation tests for orders, carts, seller documents, vehicle documents, seller leads and admin-only actions.
- [ ] Password reset, email confirmation, session refresh, admin access and logout tests on production-like domains.
- [ ] Test every route, button, form, upload, CSV import, empty state and error state. Confirm no sample data can be mistaken for live inventory.
- [ ] Accessibility, keyboard navigation, screen-reader labels, colour contrast, reduced motion and performance checks on lower-end mobile devices and slower Zambian connections.
- [ ] Backup and restore drill, migration review, dependency vulnerability scan, secrets review, logging/monitoring and documented rollback.
- [ ] Confirm no service-role key, secret key, private document URL or sensitive customer data is exposed to browser clients or public logs.

## 4. Payments, settlement and operations

- [ ] Obtain written approval from a payment provider for a Zambian multi-vendor marketplace, including merchant onboarding, split settlement, refunds, chargebacks/disputes, fees and payout timelines. Do not claim escrow or online payments are live.
- [ ] Approve category-specific commissions, commission trigger, refunds/cancellations, chargebacks and COD reconciliation.
- [ ] Approve seller packages, listing limits, pricing, trials and paid placements. Clearly label sponsored inventory.
- [ ] Choose delivery model and approve service zones, rates, delivery time estimates, proof of delivery, failed delivery and lost/damaged parcel procedures.
- [ ] Define returns, exchanges, statutory cooling-off rights, refunds, warranty, seller response times and escalation.
- [ ] Define customer support hours, support ownership, complaints SLA, seller suspension and emergency product takedown.
- [ ] Define fraud monitoring: suspicious sellers, stolen goods, counterfeit products, fake reviews, manipulated prices, account takeover and payment scams.

## 5. Public legal pages and trust

- [ ] Replace all policy drafts with Zambian-lawyer-reviewed versions: platform terms, buyer terms, seller agreement, privacy notice, cookie/analytics notice where relevant, returns/refunds, delivery, vehicle listing/enquiry terms, acceptable-use/prohibited-items policy and complaint procedure.
- [ ] Identify the legal operator on every relevant page with registered name, physical/service address, email, phone and company registration details where applicable.
- [ ] Explain PURCHII's role accurately: marketplace intermediary versus seller/supplier; do not imply PURCHII owns, inspects, guarantees or fulfils goods unless it actually does.
- [ ] Publish seller identity and contact information required by law before checkout; provide clear final price, delivery charges, order review, correction and transaction record.
- [ ] Add a clear privacy contact and working data-subject request channel.

## 6. Owner actions and release controls

- [ ] Owner to complete DPC registration/confirm applicable categories and obtain written confirmation of any cross-border transfer authorisation.
- [ ] Owner to confirm legal operating entity, PACRA/TPIN/tax position, statutory registrations and regulated-category permissions.
- [ ] Owner to appoint Zambian legal adviser and approve final legal documents.
- [ ] Owner to choose payment, settlement, delivery, commissions and support operating model.
- [ ] Create separate test buyer and seller accounts; test with synthetic data only. Never use fabricated real-world seller identities or documents.
- [ ] Keep work on development. Do not merge to main, change production variables, promote deployment or publicly launch without explicit owner approval.
- [ ] Preserve previews and avoid generating new previews for every code change. Share a consolidated preview only after the agreed test batch is complete and the latest deployment is verified READY.
- [ ] Never populate the live catalogue with fake products, seller identities, reviews or orders. Sellers upload their own real inventory and pass moderation.
