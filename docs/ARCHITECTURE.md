# Architecture

Status: Custom storefront approved as the basis for implementation on 9 December 2026. Detailed contracts and vendor choices remain open.

## What drives the decision

The launch needs immediate confirmation for priced ready-to-ship orders, a fee-quote path for exceptions, custom quotes with split payments, guest checkout, and reviews tied to receipt of a purchased item. Day-to-day catalog, stock, rates, COD, and fulfilment must be manageable by the owner.

| Option | What it provides | Main tradeoff |
| --- | --- | --- |
| Custom storefront and admin using Next.js and managed PostgreSQL | Direct control of the order, inventory, quote and review rules. Server routes handle trusted payment verification. A database transaction can serialize updates to competing stock rows. [Next.js route handlers](https://nextjs.org/docs/app/getting-started/route-handlers) · [PostgreSQL row locks](https://www.postgresql.org/docs/18/explicit-locking.html) | Highest initial engineering effort. The project owns the admin interface, security updates, recovery and monitoring. |
| WooCommerce with managed WordPress hosting | Existing catalog and admin, shipping zones, bank transfer and COD. [Shipping zones](https://woocommerce.com/document/setting-up-shipping-zones/) · [Bank transfers](https://woocommerce.com/document/bacs/) · [COD](https://woocommerce.com/document/cash-on-delivery/) | Could reduce initial build effort. Verify gateway expiry, custom deposit, delivery quote and received-item review support together before choosing plugins. The owner or maintainer must manage plugin compatibility and updates. |
| Shopify | Hosted storefront and store admin with manual payment methods. [Manual payments](https://help.shopify.com/en/manual/payments/manual-payments) · [Third-party providers](https://help.shopify.com/en/manual/payments/third-party-providers) | Lowest platform maintenance. The selected Nepal gateway and exact quote, stock hold, deposit, COD, and receipt rules would need a proof of fit on the chosen plan. |

**Selected direction for review.** The owner chose the custom storefront. The proposed baseline is one Next.js application for storefront and admin, with managed PostgreSQL as the transactional store. Hosting and payment providers remain open. Compare merchant and hosting quotes before committing recurring costs.

## Proposed system boundaries

```mermaid
flowchart LR
    Shopper[Mobile and desktop shop] --> App[Storefront and admin application]
    Staff[Owner and staff] --> App
    App --> DB[(Catalog, stock and order records)]
    App --> Media[Product photos and private attachments]
    App --> Gateway[Hosted payment gateway]
    Gateway --> App
    App --> Worker[Payment reconciliation and notifications]
```

- The shop displays catalog and route data. The server checks the current price, stock and payment eligibility before confirming an order. Staff manage operational data through authenticated admin workflows.
- Place an order and allocate stock in one database transaction. Store placed-order prices and delivery terms as snapshots. Keep order confirmation, payment, shipment and receipt as separate states.
- Let the gateway collect payment details. Record provider references and verify the expected amount and status server-side. A scheduled reconciliation process handles missing redirects, expiry and late payments. A duplicate notification must never duplicate a stock movement or mark a second installment paid.
- Keep product photos public and submitted reference photos private. Gate guest order links to one order. Check staff authorization and record significant changes.
- Start with staff-managed cargo and air rates and shipment references. An integration with a carrier can be assessed when coverage, data access, and operating needs are known.

## Proposed data model

```mermaid
erDiagram
    PRODUCT ||--o{ VARIANT : offers
    VARIANT ||--o{ STOCK_HOLD : reserves
    ORDER ||--|{ ORDER_ITEM : contains
    ORDER_ITEM ||--o{ STOCK_HOLD : allocates
    ORDER ||--o{ DELIVERY_QUOTE : records
    CUSTOM_REQUEST ||--o{ CUSTOM_QUOTE : receives
    CUSTOM_QUOTE o|--o| ORDER : accepted_into
    ORDER ||--o{ INSTALLMENT : owes
    INSTALLMENT ||--o{ PAYMENT_ATTEMPT : receives
    ORDER ||--o{ SHIPMENT : sends
    SHIPMENT ||--o{ SHIPMENT_ITEM : carries
    ORDER_ITEM ||--o{ SHIPMENT_ITEM : fulfills
    ORDER_ITEM ||--o{ REVIEW : qualifies
```

- Products carry the customer-facing content. Stocked variants have an exact NPR price and tracked quantity. Custom options have an advertised range and create a request, not a stock reservation.
- Order items retain the purchased product details and prices. A delivery quote records its revision, terms, and acceptance. A custom order links to the accepted version of its quote and tracks deposit and balance as distinct installments.
- Shipment items record which purchased items and quantities were received. Review eligibility is derived from receipt and verified access to the purchased item. The cap on reviews per order item remains a proposed requirement.

## Service boundaries for review

| Operation | Contract and authority |
| --- | --- |
| Submit cart | The client sends item identifiers, quantities, destination, delivery and payment selections, and a request key. The server calculates totals and rechecks eligibility. It returns either a confirmed order on a priced route or a delivery-quote request. A retry with the same key and inputs returns the same result. |
| Accept a quote | The server checks order access and quote revision, shows the agreed pricing and terms, and records acceptance. A changed or expired quote must be reviewed again. |
| Initiate and reconcile payment | A payment attempt belongs to one order installment and records its expected amount and provider expiry. Verify the final outcome against the provider. On a definitive unpaid expiry, release the stock only if no other payment attempt can still complete for that order. Route uncertain or late results to staff review. |
| Record receipt and submit review | Only an authorized receipt workflow can mark the quantity received. Require a matching account or private guest access and confirmed receipt before accepting a review. |

These interfaces describe the proposed behavior. The OpenAPI contract, database schema, and vendor choices belong to detailed design after review.

Before build approval, demonstrate or verify merchant support for a paid transaction, an expired unpaid attempt, a pending attempt around expiry, and a custom deposit. Confirm the operational fallback for manual transfers, COD eligibility and handoff to cargo or air carriers.
