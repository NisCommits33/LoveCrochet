# Software requirements

Status: Approved as the basis for implementation on 9 December 2026. Proposed rules and thresholds are marked below. Capability IDs map to the [PRD](PRD.md#launch-capabilities).

## Catalog and customer access

| ID | Requirement | Acceptance criteria | PRD |
| --- | --- | --- | --- |
| CAT-01 | Publish a browsable catalog with product cards and detail pages. | A published item has a photo, name, category, NPR price or custom range, and availability. A product detail page shows applicable material, care, measurements, images, and variants. Drafts and unpublished items are unavailable to shoppers. | CATALOG, ADMIN |
| CAT-02 | Present stocked and custom options clearly. | Selecting a stocked variant displays its exact price and availability. A custom option shows a price range and a request action. Each listing is either ready to ship or made to order and exposes only that journey. An unavailable stocked variant cannot be added. | CATALOG, STOCK, CUSTOM |
| ENQ-01 | Accept general and product enquiries. | A visitor can submit a message and contact details without signing in, receives an acknowledgement, and staff see the product reference when the enquiry came from a listing. A failed submission offers a retry and preserves the entered message. | ENQUIRY |
| ACC-01 | Offer both guest checkout and optional sign-in. | A guest can complete checkout without creating an account. A customer can create an account with email and password or Google. A signed-in customer's first order receives the member discount set by staff (percent or NPR amount, optional minimum), enforced once per account on the server. A signed-in buyer can complete the same steps. Proposed private access allows a guest to see only the order linked to their verified access, and a signed-in customer can see only their own order history. | STOCK, REVIEW |

## Orders, delivery, stock and payment

| ID | Requirement | Acceptance criteria | PRD |
| --- | --- | --- | --- |
| ORD-01 | Support a shared cart for stocked items. | A shopper adds different in-stock variants, changes quantities or removes items, and sees updated line totals and one order total. Pricing and sellable stock are revalidated at submission. If anything changes, the shopper sees the difference before resubmitting. | STOCK |
| DEL-01 | Show delivery terms for priced cargo and air routes. | For a configured destination and method, the shopper sees the fee, estimated timeframe, and pickup or doorstep terms before submitting. The confirmed order records those terms even if published rates later change. | STOCK, DELIVERY |
| DEL-02 | Request a quote for destinations or parcels with no published rate. | The site immediately gives the shopper a request reference. Staff can attach a quote and the shopper can accept it. The flow requests no payment and offers no dispatch before acceptance. | STOCK, DELIVERY |
| ORD-02 | Confirm priced ready-to-ship orders immediately. | Successful submission on a priced route returns an order reference and confirmation in the same customer flow. A verified payment is recorded separately. Repeated submission of the same request creates one order and one allocation. | STOCK, PAY |
| PAY-01 | Offer QR and bank transfer and apply admin-controlled COD. | Only eligible active methods appear for the order. The system rejects an ineligible COD selection at submission even if the checkout page is stale. Staff can distinguish unpaid, verified and COD orders. Provider selection and COD rule scope are open. | PAY, ADMIN |
| PAY-02 | Match payments to the order or custom installment. | The system records payment against the expected amount and reference only after authoritative verification. A pending, mismatched, unverified or duplicate update does not mark another order or installment paid. Manual payments stay pending until verified by authorized staff under the approved procedure. | PAY, CUSTOM, ADMIN |
| INV-01 | Prevent overselling and release stock according to the payment method. | Two customers cannot reserve the last unit simultaneously. A ready-to-ship order awaiting manual QR or bank transfer releases stock once after 24 hours from confirmation if payment is still outstanding. A reported payment keeps the hold while staff verify it. Gateway payments release stock once the gateway confirms expiry and a definitive unpaid outcome. If verification is pending or unavailable, route the order for follow-up. Approved COD reserves stock until dispatch or cancellation. A late payment cannot silently allocate stock already reserved by another buyer. | STOCK, PAY, ADMIN |
| CUS-01 | Capture and quote custom orders separately. | A buyer can describe color, size and design and submit an optional reference photo. Staff can issue a final price, terms and estimated completion date linked to the request. The buyer can confirm the quoted terms. Staff can see the confirmed quote alongside any later revision. | CUSTOM, ADMIN |
| CUS-02 | Track a 50% custom deposit and balance separately. | On a confirmed NPR 2,000 custom order, the deposit is NPR 1,000 and the remaining balance is NPR 1,000 for that quoted total. Balance may be prepaid or collected on delivery when the admin offers COD. Staff can see which installments are due and verified. How shipping is included in the deposit calculation and rounding for fractional amounts must be agreed before launch. | CUSTOM, PAY |
| SHP-01 | Track shipment and receipt. | Staff can update shipment status and record carrier references and pickup or delivery details where available. Order status distinguishes dispatched from received. The approved receipt method records which items were received so split shipments do not unlock unrelated reviews. | DELIVERY, REVIEW, ADMIN |

## Reviews and administration

| ID | Requirement | Acceptance criteria | PRD |
| --- | --- | --- | --- |
| REV-01 | Accept ratings and comments only for eligible purchases. | A buyer can submit a star rating and comment for their purchased item once receipt is recorded. The system rejects attempts before receipt or by a different user. Proposed default is one review per received order item. | REVIEW |
| REV-02 | Display published reviews accessibly. | A product with published reviews shows the average, count and comments. The average and count match published ratings. A product without published ratings shows an empty state. The rating can be read without relying on star icons or color alone. Moderation rules remain open. | CATALOG, REVIEW |
| ADM-01 | Support routine store operations. | An authorized admin can draft, preview, publish, edit and unpublish a listing with images, exact prices, ranges and variant stock. They can handle enquiries and custom quotes, check payment records, update shipments, and maintain delivery and COD settings. | ADMIN |
| ADM-02 | Protect and trace administrative work. | An unauthenticated or unauthorized user cannot read private records or change settings. Proposed audit coverage records actor, time and change for manual payment verification, stock adjustments, COD configuration and shipment receipt corrections. | ADMIN |

## Quality acceptance criteria

| ID | Area | Acceptance criteria |
| --- | --- | --- |
| Q-01 | Mobile and accessibility | Catalog, cart, checkout, requests and reviews work at a 320 CSS pixel viewport without page-level horizontal scrolling. Target WCAG 2.2 AA. Verify keyboard use, focus visibility, labeled inputs and errors, accessible variant selectors, and screen-reader operation on critical flows. |
| Q-02 | Search discoverability | Publish crawlable category and product URLs with distinct page titles, descriptions and canonical URLs. Public purchase-eligible listings provide valid structured data aligned with visible price, currency and availability. Private order pages are protected by access controls and excluded from the public sitemap. |
| Q-03 | Security and privacy | Verify server-side access controls for orders, reviews and admin actions. Rate-limit public submissions, validate uploaded reference photos and keep them private, store secrets securely, and avoid collecting raw card data. Confirm retention for customer data and photos before launch. |
| Q-04 | Performance | Proposed target for mobile catalog and product pages is Largest Contentful Paint of 2.5 seconds or less at the 75th percentile once field data is available. Before release, measure against an agreed mobile profile with representative images and record the results. |
| Q-05 | Reliability and capacity | Retried order submissions and duplicate payment notifications create no duplicate orders, charges or stock movements. Test competing checkouts for a last unit, delayed payments, interrupted gateway requests and staff recovery. Set initial volume and concurrency targets after the launch catalog and traffic assumptions are agreed. |
| Q-06 | Maintainability | Staff can update products, stock, delivery rates and COD options without a code change. Maintain documented procedures for unresolved payments, stock discrepancies, shipment issues and recovery. |

The [PRD decision table](PRD.md#decisions-for-review) tracks business inputs that affect acceptance. The [architecture](ARCHITECTURE.md) tracks integration and data decisions. Acceptance criteria here provide the source for the project test plan.
