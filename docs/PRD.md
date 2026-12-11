# Product requirements

Status: Approved as the basis for implementation on 9 December 2026. Open operational decisions still require confirmation.

## Objective and launch outcomes

loveCrochet is a premium handmade crochet shop serving gift buyers and people shopping for themselves across Nepal. In the first month, the owner wants to complete the first online orders and see customers place orders without help over messages. Measure completed ready-to-ship orders and the share placed without staff help before submission. A numeric target and a way to record assisted orders remain open. [Business requirements](BRD.md)

## Launch capabilities

| ID | Capability | Customer or staff outcome |
| --- | --- | --- |
| CATALOG | Product discovery | Browse bouquets, plush toys and dolls, bags, accessories, sweaters, and hats. Compare photos, NPR prices, sizes, colors, and availability. Any category can support both stocked and custom pieces. |
| ENQUIRY | Product and general enquiries | Ask a question from a product page or a general contact entry point. Staff can tell which product the message concerns when applicable. |
| STOCK | Ready-to-ship orders | Add multiple stocked items to one cart. Check out as a guest or sign in. See one delivery quote for the cart and an immediate order confirmation when the shipping fee is known. |
| CUSTOM | Custom orders | Browse ranges, describe a custom color, size or design, and attach a reference photo. Review a final quote before paying a 50% deposit. Pay the balance before dispatch or on delivery when the admin offers COD. |
| DELIVERY | Nepal cargo and air delivery | See the available method, fee, estimate, and pickup or doorstep terms for priced routes. Get an immediate acknowledgement and accept a staff quote on routes or parcels without a published fee. |
| PAY | Payment and stock holds | Use QR, bank transfer, or eligible COD. Follow the [confirmed stock hold rules](BRD.md) for manual payments, gateway payments, and approved COD orders. |
| REVIEW | Verified customer reviews | See product ratings and comments. Submit a rating and comment for a purchased item after receipt is recorded. |
| ADMIN | Store operations | Manage photos, listings, prices, inventory, enquiries, orders, custom requests, payment verification, delivery rates and shipments. Control COD availability. |

## Product experience

- Use a warm, handcrafted visual direction with natural textures and close-up photography. Show accurate prices and variant availability, yarn or materials, size or fit, and care information. Give ready-to-ship purchases and custom requests distinct actions. [Catalog presentation requirements](DESIGN_SYSTEM.md#catalog-presentation-requirements)
- Keep account creation optional. Proposed account features are order history and saved addresses. Provide guests with private access to their order and eligible reviews.
- An order can be confirmed before payment has been verified. The customer should see which action is next, such as paying, accepting a shipping quote, or waiting for dispatch.

## Decisions for review

| Decision | Draft recommendation or remaining input |
| --- | --- |
| Gateway and payment methods | Select a provider after comparing which methods the merchant account can enable, expiry and payment status lookup, fees, settlements, and refunds. Define how staff verify manual QR and bank transfer payments and resolve late reports. [Gateway comparison](PAYMENT_GATEWAYS.md) |
| COD eligibility | Confirm whether the admin control is store-wide, by route or method, or per order. Confirm whether carriers can collect the custom balance. |
| Custom quote and deposit | Approve production after quote acceptance and verified deposit as the working flow. Set quote and deposit due dates and decide how to handle design changes. Cancellation and refund terms are decided; see `/help#returns`. |
| Shipping operations | Confirm carriers, service coverage, pickup arrangements, actual rates and times, quote expiry, and handling of failed delivery or damage. [Competitor research](COMPETITOR_ANALYSIS.md#how-nepali-sellers-quote-delivery) |
| Orders and reviews | Approve notification channels, the method for recording item receipt, guest access and account features, and the moderation policy. |
| Launch content | Supply real product photos, prices and ranges, variants, available quantities, lead times, customer support details, and approved store policies. |

The owner approved the custom storefront and proposed design as the implementation basis. Provider and integration choices are tracked in the [architecture](ARCHITECTURE.md). Functional and quality acceptance criteria are in the [software requirements](SRS.md).
