# Competitor analysis

Status: Initial Nepal market scan, 9 December 2026.

## Research scope

Compare how Nepal-based sellers present handmade crochet, explain custom orders, and set delivery expectations. The sample covers two crochet specialists and one adjacent gift retailer. The findings describe their published pages. Launch product categories and prices will determine which sellers are the closest comparators.

| Comparator | Published evidence | Question for loveCrochet |
| --- | --- | --- |
| Moonlight Collection Nepal, Biratnagar | Customers select a piece from the catalog and contact the seller by WhatsApp or email. The seller publishes delivery estimates by destination and confirms the final charge after receiving the address. [Ordering and delivery page](https://moonlightcollection.store/contact) | Can staff confirm cargo or air charges after an order request, or can the website quote them upfront? |
| Maya Ko Doree, Kathmandu | The studio shows examples of bespoke pieces and explains how it collects an idea or photo before confirming size, materials and turnaround. [Studio and commission process](https://mayakodoree.com/) | What information should a customer include in an initial custom request, and what can staff confirm afterward? |
| Naulo Koseli, adjacent gift retailer | The crochet tulip listing offers an online cart and shows a Kathmandu Valley delivery restriction on the product page. [Crochet product listing](https://naulokoseli.com/product/tulip-crochet-flower/) | Will any loveCrochet items have packing or delivery limits that customers should see before ordering? |

## Implications for discovery

- Treat listed orders and bespoke commissions as separate customer journeys. Compare the information each needs before customers can make a commitment.
- Confirm what nationwide service means at the destination level. The requirements should establish how cargo and air availability, fees, delivery estimates, and collection are communicated.
- Validate product listings against the final launch catalog. This sample does not establish market demand, achievable delivery times, merchant sales, or suitable prices for loveCrochet.

## How Nepali sellers quote delivery

Checked 9 December 2026. These examples describe published policies. No orders or carrier bookings were placed.

| Approach | Published example | Implication for loveCrochet |
| --- | --- | --- |
| Destination-based fee before payment | Bunaika shows an estimate after the customer chooses a location, then confirms the fee at checkout using district courier rates. [Bunaika delivery information](https://www.bunaika.com/delivery-info) | Show the charge early for destinations with reliable rates. |
| Address, delivery option and weight band | We Shop displays the delivery charge and total before order placement. Its policy ties the fee to address, selected service and applicable weight band. [We Shop shipping policy](https://weshopnepal.com/shipping-delivery/) | Keep destination and service as separate rate inputs. Add package weight bands when carrier tariffs require them. |
| Staff quote after receiving a destination | Moonlight Collection publishes regional estimates and confirms the final fee after the customer shares the exact location. [Moonlight ordering and delivery](https://moonlightcollection.store/contact) | An address-specific quote can cover destinations and parcels outside the published rate table. |
| Delivery fee paid separately from COD | Himalayan Outfits describes a flow in which the customer prepays the shipping fee and the courier collects the product amount on delivery. This is that retailer's policy. [Himalayan Outfits delivery](https://himalayanoutfits.com/delivery/) | COD eligibility and the timing of the shipping fee can be separate settings if the business wants that arrangement. |
| Domestic air cargo by served destination | Buddha Air advertises cargo at its served domestic destinations. The service page describes transport to designated destinations. [Buddha Air cargo](https://www.buddhaair.com/about-us/cargo/cargo) | Confirm available air routes and whether customers collect at a cargo counter or receive a separate local delivery. |

### Launch rule accepted during discovery

The owner accepted the staff-quote exception described in the [business requirements](BRD.md#stakeholder-interview). Priced routes keep immediate confirmation. Routes or parcels requiring a quote receive immediate acknowledgement and a price for the customer to accept before payment or dispatch.

## Global crochet, craft and clothing stores

Checked 23 December 2026. Homepages were read for most stores, so product-page details are unverified unless a source says otherwise. Reformation, Uniqlo, Jaypore and Etsy's seller pages blocked or failed automated reading and are excluded.

| Store | Type | What they show shoppers |
| --- | --- | --- |
| [Wool and the Gang](https://www.woolandthegang.com/) | Knit and crochet kits, UK | Gift guides by budget and recipient, size and level guides, video tutorials, a community hashtag page, referral programme, first-subscriber discount. |
| [TOFT](https://www.toftuk.com/) | Crochet animals and kits, UK | Gift boxes and vouchers, a sizing guide, colour chart, beginner videos, seasonal crochet-alongs. |
| [We Are Knitters](https://www.weareknitters.com/) | Knit and crochet kits, Spain and US | Cards show difficulty and making time ("Easy 20h"), review counts, bundle discounts, a loyalty programme, a free-shipping threshold. |
| [Jellycat](https://us.jellycat.com/gifting-options) | Plush toys, UK | Free 70-character gift card, paid gift box, an option to bag items separately, and a "send this as a gift?" prompt on product pages. |
| [Everlane](https://www.everlane.com/) | Clothing, US | Free-shipping progress bar in the bag, fabric-led shops, verified-materials story, customer-photo tiles that open a shop-the-look overlay. |
| [TOAST](https://www.toa.st/uk/) | Slow fashion, UK | Maker-story magazine, care and materials guides, a repair and resale programme, gift wrap in Nepalese lokta paper, free-delivery progress bar. |
| [Okhai](https://www.okhai.org/) | Artisan clothing, India | Navigation by craft technique, maker-named collections, "Handwoven" and "Best Seller" badges, gifts under fixed price bands, a "One of a kind" collection, video shop. |
| [Nicobar](https://www.nicobar.com/) | Design-led clothing, India | WhatsApp chat with support hours, COD, gift wrap and a gifting concierge, product tags ("Limited Edition", "Almost Gone"), shop-the-set bundles, a homepage warning that staff never ask for PINs or payments by phone. |
| [Bunaika](https://www.bunaika.com/) | Marketplace, Nepal | Delivery-location picker in the header, COD with 7-day returns, low-stock labels, refer-and-earn points. |

[Baymard Institute's apparel research](https://baymard.com/blog/apparel-size-information) finds sizing uncertainty a common reason shoppers abandon apparel. It recommends a size guide linked beside the size selector, photos on a person, and an aggregate [fit score in reviews](https://baymard.com/research-articles/apparel-provide-aggregate-fit-subscore-in-reviews).

### Already covered by the site

Gift wrap and gift notes at checkout, a size guide, care details, filters and search, photo zoom, saved pieces, back-in-stock alerts, reviews, related pieces, lead times and the "How it was made" section.

### Proposed features

These are proposals for owner review, not approved scope. Each needs approval before implementation.

**Now: small additions to existing flows**

| Feature | Seen at | UI and UX |
| --- | --- | --- |
| Free-delivery progress bar | Everlane, TOAST, WATG | Thin bar at the top of the cart: "NPR 850 away from free delivery". Becomes a confirmation once the threshold is met. Needs an owner-set threshold, editable in the studio. |
| Making time on product pages | We Are Knitters | One line under the price, such as "About 14 hours of hand stitching". Explains handmade pricing. Staff enter it per product. |
| Fit details for sweaters and hats | Baymard, clothing stores | Under the size selector: finished measurements in cm, plus "Model is 165 cm, wears M". Keep the size-guide link beside the selector. |
| Product tags | Nicobar, Okhai, Bunaika | One small tag per card at most: New, Last one, One of a kind, Made to order. Tags come from stock and listing data, never set by hand, so they stay accurate. |
| WhatsApp chat with hours | Nicobar | Floating button on mobile, hidden during checkout so it doesn't cover the pay button. Show support hours, such as "Replies 10am to 6pm". |
| Payment safety notice | Nicobar | Short line beside QR and bank-transfer details: "We only accept payment to the details shown here and never ask for your PIN." Important because manual payments are common. |
| Natural variation note | Handmade storefront guides | One line on product pages: "Each piece is stitched by hand, so yours may differ slightly from the photo." Reduces returns over small differences. |

**Next: new features of moderate size**

| Feature | Seen at | UI and UX |
| --- | --- | --- |
| Gift guides | WATG, Okhai, Nicobar | Collections by budget (under NPR 1,500, 3,000, 5,000) and recipient (baby, partner, friend). Add a homepage tile, more visible before festivals and Valentine's Day. |
| Gift prompt on product pages | Jellycat | Under the add-to-cart button: "Sending this as a gift? Add a note and wrapping at checkout." Points to the existing gift options. |
| Customer photos linked to products | Everlane | Let reviewers attach a photo. The gallery shows customer photos, and tapping one opens the products in it. Staff approve photos before they appear. |
| Fit rating in reviews | Baymard | For wearables, ask "Runs small / True to size / Runs large" and show the summary above the reviews. |
| Sets and bundles | Nicobar, We Are Knitters | "Complete the set" on matching pieces, such as a hat and scarf, with an optional set price. |
| Recently viewed | Common ecommerce pattern | A row at the bottom of product and cart pages, stored on the device, with no account needed. |

**Later: larger decisions for the owner**

| Feature | Seen at | Decision needed |
| --- | --- | --- |
| Repair promise | TOAST Circle | Offer free repair of loose stitches for a set period? Strong trust signal for handmade goods, with an operating cost. |
| Studio journal | TOAST, Okhai | Maker stories, care tips and the making process. Helps search visibility, but needs regular writing. |
| Referral points | Bunaika, WATG | Refer-and-earn credit. Needs accounts and fraud rules. |
| Kits and patterns | WATG, TOFT, We Are Knitters | A new product line selling DIY kits or patterns. This is a business decision, not a feature. |
| Short texture videos | Okhai | 5 to 10 second clips that show drape and stitch detail. Depends on photography capacity and page weight. |

Implication: the competitive edge for a handmade brand comes from explaining the craft (making time, natural variation, repair, maker stories) and making gifting easy. Most of the "Now" items reuse data and flows the site already has.

### Home page references

Checked 23 December 2026 at the owner's request. Both are Nepali clothing brands that price in NPR. Only page text was read, so colours, type and motion are unverified.

| Section | [RULE](https://www.ruleclo.com/) | [Phasezero](https://www.phasezeroclothing.com/) | loveCrochet today |
| --- | --- | --- | --- |
| Announcement | Scrolling bar: "Free delivery on orders over NPR 5,000" | Seasonal offer link in the nav ("Santa's Surprise") | Store-preview notice only |
| Hero | Headline, two buttons, a "Just dropped" card linking to the newest piece | Full-width seasonal banner | Headline, two buttons, slideshow |
| New pieces | "New Arrivals" grid of 12 with New badges, hover photo swap, add to bag | Season intro paragraph | 3 featured pieces |
| Categories | Numbered cards with piece counts and "Coming soon" | Collection image tiles | Collection journey |
| Product stories | — | Each hero product gets a heading, a story or spec line ("400 GSM cotton sherpa") and a row of its colourways | "How it was made" on product pages only |
| Proof | "Bestsellers: the pieces our customers keep coming back for" | Stock notes on cards ("Limited pieces · XXL only") | Ratings on product pages |
| Community | Instagram feed, "Join us on Instagram" | Social links in the footer | Studio gallery |
| Newsletter | "Notes from Rule." signup | "Get early access to new drops" | None |

#### Proposed home page order

Approved by the owner on 23 December 2026 with free delivery at NPR 5,000, and built. The piece story sits after the made-to-order card rather than before it, so the decorative yarn trail that runs from the collections into that card doesn't cross it. Newsletter sign-ups are kept in the site's own database and listed in the studio; no email list provider was chosen.

1. Announcement bar (*new*): free-delivery threshold or the current festival message. Needs the threshold.
2. Hero (keep): add a "Just finished" card that links to the newest piece.
3. New pieces (*new*): 6 to 8 newest pieces with a New badge and a second photo on hover. Replaces the 3 featured pieces.
4. Shop by collection (keep): show the piece count per collection, or "Coming soon".
5. Piece story (*new*): one chosen piece with a short story, a material and making-time line ("Milk cotton · about 18 hours"), and its colour options. Staff choose the piece in the studio.
6. Made to order (keep).
7. Most loved (*new*): best-rated or best-selling pieces. Needs enough orders or reviews to be honest. Hide the section until then.
8. Seasonal edit (*new*): Dashain and Tihar, Valentine's Day, Mother's Day. Staff switch it on and off.
9. Studio gallery (keep): add an Instagram follow link.
10. Newsletter (*new*): "Hear first when new pieces are finished". Needs an email list provider and a consent line.

Not recommended: a one-tap "Add to bag" on cards. Most crochet pieces need a size or colour choice, so it would only suit single-option ready-to-ship pieces.
