# Business requirements

Status: Launch scope and requirements approved as the basis for implementation on 9 December 2026. Open operational decisions remain documented.

## Confirmed brief

loveCrochet is a handmade crochet brand seeking a premium website. The owner wants mobile-first product presentation and a strong customer experience, with attention to search discoverability, accessibility, security, performance, scalability, and maintenance.

## Stakeholder interview

The owner confirmed that visitors should be able to do all three at launch:

- Browse crochet pieces and send a general or product-specific enquiry.
- Request a custom crochet piece.
- Choose a listed item and place an order.

The owner wants to serve a broad audience at launch, including gift buyers and people shopping for themselves. A priority customer segment remains open.

The owner confirmed nationwide delivery across Nepal by cargo and air. Carrier partners, mode selection, pickup or door delivery, fees, and estimated delivery times are open.

The working launch catalog includes crochet bouquets, plush toys and dolls, bags, accessories, sweaters, and hats. Individual products, prices, sizes, and variants remain open.

Every launch product category can offer ready-to-ship stock and made-to-order pieces. On 10 December 2026 the owner decided that each product is sold one way only, either ready to ship or made to order. Actual availability and production lead time will need to be confirmed for each item or variant.

Buyers can request custom colors, sizes, or designs in any category. They can describe their idea or share a reference photo. The request channel and how staff confirm feasible specifications are open.

Custom product listings should show a price range. The range for each custom product and the prices for ready-to-ship items remain open.

The owner wants to accept QR payments, bank transfers, and cash on delivery (COD) at launch. An administrator controls whether COD is offered. Payment providers, verification, and the scope of the COD control remain open.

For ready-to-ship orders, hold stock for 24 hours from order confirmation while awaiting manual QR or bank transfer. At the deadline, release the hold if payment remains outstanding. Keep the hold while staff verify a reported payment. For gateway payments, follow the gateway expiry and release stock after it confirms that the payment attempt ended unpaid. For approved COD orders, keep the reservation until dispatch or cancellation. The gateway and manual verification procedure still need to be confirmed.

The [Nepal payment gateway comparison](PAYMENT_GATEWAYS.md) shortlists hosted web checkout and order-specific QR options. The provider is still open.

Custom orders require a 50% deposit. Customers can pay the remaining balance before dispatch or on delivery when the administrator offers COD. The deposit is refundable until work starts and non-refundable after. Return and refund terms are decided and published at `/help#returns`, which is the single source. The deposit due date remains open.

The owner confirmed that the administrator needs to manage products and prices, ready-to-ship inventory, customer orders, custom requests, payments, and shipment status, in addition to controlling COD availability.

Ready-to-ship orders confirm immediately on priced routes. The administrator manages cargo and air fees by destination. Before submission, the site shows the fee, estimated delivery time, and whether the order is for pickup or doorstep delivery. Payment verification and stock allocation at confirmation remain open.

On 23 December 2026 the owner approved free delivery by cargo or air for orders whose items come to NPR 5,000 or more after any member discount. Those orders are recorded with no delivery fee when placed. The policy is published at `/help`.

The owner approved a staff quote for routes or parcels without a published fee. The site immediately acknowledges the request. The customer accepts the fee before payment or dispatch. See [delivery fee research](COMPETITOR_ANALYSIS.md#how-nepali-sellers-quote-delivery).

The owner chose a warm, handcrafted feel with natural textures and close-up product photography as the working brand direction. See the [design system](DESIGN_SYSTEM.md#working-direction).

The owner confirmed that first-month success means completing the first online orders and seeing customers place them without needing help through messages. A numeric order target remains open.

The owner approved a shared cart for multiple ready-to-ship items. Customers place one order and see one delivery quote for the cart. Custom requests follow a separate process.

The owner asked for standard ecommerce product presentation. Shoppers should be able to compare items, see accurate prices and availability, select variants, and understand delivery and return terms before committing. The [catalog presentation requirements](DESIGN_SYSTEM.md#catalog-presentation-requirements) distinguish buyable stock from items priced by custom quote.

Product pages should show star ratings and written reviews. A customer can submit a star rating and comment for an item they purchased after receipt is recorded. How receipt is verified, how guests access review submission, and how reviews are moderated remain open for the detailed requirements.

## Recommended launch requirements

These items are proposed for review:

- Give each order a reference number, a status, and a history of key changes. Let the customer know when the order is received, when payment is due, and when it ships.
- Keep a record of the customer-approved design, final price, deposit, balance, and estimated completion date for each custom order.
- Reserve stock for pending orders. Release it after verified payment expiry or cancellation, accounting for late payment notifications and any manual payment flow.
- Let staff record a destination-specific delivery fee, estimated arrival or pickup details, and carrier reference when provided.
- Give authorized staff secure access to order and payment records. Record significant admin changes and provide clear cancellation, return, damage, and deposit terms.

## Scope decision

The owner approved the launch scope for detailed requirements drafting, including guest checkout and optional sign-in. The scope includes a catalog with enquiries, a separate custom-request process, and a shared cart for ready-to-ship online orders. See the [product requirements](PRD.md) and [software requirements](SRS.md) for the review draft. The custom-order acceptance process and payment verification remain open.

On 10 December 2026 the owner approved customer accounts with Google and email sign-in, alongside guest checkout. Signed-in customers receive a first-order discount that staff set in the studio as a percentage or a fixed NPR amount, with an optional minimum order. Other sign-in providers remain open.
