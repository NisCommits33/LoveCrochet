# loveCrochet storefront implementation plan

> Work in testable slices. Use the executing-plans workflow for implementation and link acceptance evidence to the [software requirements](../../SRS.md).

## Approval and scope

On 9 December 2026 the owner approved the requirements, custom storefront architecture, and design proposal as the basis for implementation. Payment, carrier, merchant policy, and actual catalog decisions remain open. [Requirements](../../SRS.md) · [Architecture](../../ARCHITECTURE.md) · [Design](../../DESIGN_SYSTEM.md)

## First slice

- [x] Write failing tests for multi-variant carts, stale entries, quantity limits and NPR totals in `tests/cart.test.mjs`.
- [x] Implement cart rules in `src/lib/cart.mjs` and clearly labeled preview fixtures in `src/lib/catalog.mjs`.
- [x] Build the home, catalog, product detail and cart routes in `src/app/`. Connect variant selection and browser-local cart persistence.
- [x] Run the unit tests and production build. Verify the browsing and cart flows at a mobile viewport.

Verified on 9 December 2026. All three cart tests passed. Next.js built the home, collection, six product pages and cart. Headless Edge at 320 CSS pixels verified image loading, category filtering, product search, variant stock limits, cart persistence, quantity changes, subtotal calculation and removal. This evidence covers the preview slice.

## Subsequent slices

1. Catalog persistence and admin
   - [x] Add a PostgreSQL migration and test the catalog query and database constraints.
   - [x] Read published products and variant inventory from PostgreSQL when configured, with a separate sample catalog and cart when no database is set.
   - [x] Build authenticated admin editing, private product previews, and publishing.
   - [ ] Configure the owner's admin user ID, verify live admin sign-in, and add approved product content.
   - [ ] Configure photo storage and direct uploads.

   Verified on 9 December 2026. The production build and all eight tests passed. A temporary database and local Auth test service verified browser sign-in, variant creation, private drafts, draft previews, publishing, and unpublishing. The production storefront redirected guest requests away from the protected admin routes. The live Supabase catalog was used only for storefront reads.
2. Add delivery rules, a quote flow, guest checkout, optional customer sign-in, order references and a consistent transactional stock ledger.
   - [x] Add guest delivery quote requests for cargo and air when rates have yet to be configured. Check current catalog prices and availability, return an immediate request reference, and show the submitted request in the staff studio. A retry returns the same reference. Requesting a quote leaves inventory unallocated.
   - [x] Verify that the quote-request and offer migrations are present on the hosted database.
   - [x] Let staff price delivery and revise quotes. Give shoppers a private link to accept the current terms within seven days.
   - [ ] Add delivery rates, immediate order confirmation and atomic stock allocation for priced routes.
   - [x] On 10 December 2026 the owner chose to replace the delivery quote request at checkout with an order placed immediately. Delivery fee and payment (cash on delivery or bank/QR transfer) are confirmed by staff afterwards. Migration `007_orders.sql` adds the order table; stock is allocated in one transaction and returned once on cancellation; staff manage orders at `/admin/orders`. Apply the migration to the hosted database before launch. Fixed delivery rates remain open.

   Verified on 10 December 2026. The production build and eleven tests passed. At 320 CSS pixels, a guest submitted a quote in an isolated database, kept form values after a validation error, received a reference, and retained the bag. A signed-in test admin could view the request, while a signed-out guest was redirected. The database contained one request and the stock count stayed unchanged. A separate browser check verified the labeled demo flow.
3. Implement the selected gateway and its expiry reconciliation, manual transfers, admin-controlled COD, and custom deposit and balance payments.
4. Add custom requests and quotes, fulfilment and item receipt, verified reviews, moderation and operational recovery. Complete launch verification and obtain deployment approval.
   - [x] Build the guest custom request form, optional private reference photo, immediate reference and protected staff queue.
   - [x] Verify custom intake is enabled in Supabase and browser roles cannot read submitted requests directly.
   - [x] Add staff pricing, estimated completion dates, terms, quote history, and customer approval through a private link.
   - [ ] Enable custom quote creation in hosted Supabase after authorization for migration 006. Payment and deposit collection are deferred.
