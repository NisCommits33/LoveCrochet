# loveCrochet mobile wireframes

Status: Mobile flow accepted for design development. Illustrative products and labels represent layout only. See the [visual proposal](../../docs/DESIGN_SYSTEM.md#proposed-visual-design) and [requirements](../../docs/SRS.md).

## Home and catalog

```text
┌────────────────────────────┐
│ loveCrochet   Search  Cart │
│ [Close-up stitch photo]    │
│ Handmade crochet           │
│ [Shop ready to ship]       │
│ [Request a custom piece]   │
├────────────────────────────┤
│ Shop by category           │
│ [Bouquets] [Dolls] [Bags]  │
│ [Accessories] [Wearables]  │
│ [Filter and sort]          │
│ [Photo]        [Photo]     │
│ Item name      Item name   │
│ NPR price      NPR range   │
│ Ready to ship  Made to order│
└────────────────────────────┘
```

At narrow widths, product cards can stack when two columns would truncate their key information. Wearables lead to sweaters and hats. Category and availability controls must remain usable with zoom and keyboard.

## Product detail

```text
┌────────────────────────────┐
│ Back to catalog       Cart │
│ [Full piece photo]         │
│ [Detail] [In scale] [Back] │
│ Crochet hat                │
│ [Rating and review count]  │
│ Size [Select] Color [Select]│
│ Exact NPR price • In stock │
│ [Add to cart]              │
│ Custom price range         │
│ [Request customization]   │
│ Materials · sizing · care  │
│ Delivery estimate / terms  │
│ Customer reviews           │
└────────────────────────────┘
```

Selecting a size or color updates the visible stock and price. An unavailable variant keeps its status visible and disables the purchase action. The custom request remains available where the product supports it.

## Cart and checkout

```text
┌────────────────────────────┐
│ Cart                     2 │
│ [Product, variant, qty]    │
│ [Product, variant, qty]    │
│ [Continue as guest]        │
│ [Sign in]                  │
├────────────────────────────┤
│ Contact and delivery       │
│ [Destination / address]    │
│ [Cargo] [Air when offered] │
│ Fee · estimate · pickup    │
│ Payment [Eligible methods] │
│ Items + delivery = total   │
│ [Place order]              │
└────────────────────────────┘
```

For a priced route, place order goes to the order reference and the relevant payment state. If staff need to quote delivery, the primary action is **Request delivery quote**. The next screen shows the request reference and what happens next. After the quote is available, show the full payable amount before asking the customer to accept it or pay.

## Custom request

```text
┌────────────────────────────┐
│ Request customization      │
│ [Product or category]       │
│ [Color, size and design]    │
│ [Add reference photo]      │
│ [Contact details]           │
│ [Send custom request]       │
├────────────────────────────┤
│ Quote available             │
│ Design · price · due date   │
│ 50% deposit · balance      │
│ [Accept quote and continue]│
└────────────────────────────┘
```

The request and later quote are separate screens. Staff confirm the final specifications and terms. Show the customer's next action at each stage.

## Order and review

The order page shows its reference, payment and shipment status, and pickup or tracking details when available. The buyer sees **Leave a review** next to a received item. The rating control has numeric labels and a comment field. A guest arrives through a private order link under the proposed access approach.

## Admin priorities

The first admin screen lists new orders and enquiries, quotes to send, payments to verify, shipments to dispatch, and low stock. Product editing distinguishes ready-to-ship variants from custom ranges. Order detail keeps quote acceptance, payments, shipment and receipt visible to authorized staff.
