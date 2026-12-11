# Design system

Status: The supplied editorial design system is implemented in the storefront. The mobile flows remain the basis for the shopping journey.

## Working direction

The owner chose a warm, handcrafted feel with natural textures and close-up product photography for the current exploration. Show the stitching, yarn texture, and handmade details of each piece when product photography is available.

## Catalog presentation requirements

- **Product cards.** Show a representative photo, product name, price or custom price range in NPR, and clear availability or made-to-order status. Indicate available colors or sizes when they help buyers compare items. [Baymard product-listing research](https://baymard.com/research-articles/product-listing-information)
- **Product pages.** Include clear overall and close-up photos, a scale reference where useful, yarn or materials, dimensions or fit, care instructions, and applicable variants. Show whether the selected variant can ship now or must be made. Keep the price, delivery information, returns or deposit terms, and main action easy to find on mobile. [Baymard product-page research](https://baymard.com/research/product-page)
- **Buying and commissioning.** Show the exact configured price for a buyable variant and use an Add to cart action. Explain the displayed range for custom work and use a Request customization action. Each product has one sales type, chosen by staff: ready to ship or made to order. The product page shows only that type's panel and action. Checkout must show the selected items, shipping charge when available, and payable total before commitment. Checkout places the order immediately and states that the studio confirms the delivery fee and payment afterwards.
- **Product reviews.** Show the average star rating and review count when published ratings exist. Give the stars a readable numeric label. Show published customer comments on the product page and a clear empty state for products without reviews. Offer review submission only to an eligible customer after receipt is recorded.
- **Accessibility and search.** Use descriptive alternative text for informative photos, text labels for colors and sizes, and keyboard-operable selection controls. Structured product data must match the customer-visible price and availability. Use merchant listing markup where eligible for direct purchase. [W3C image guidance](https://www.w3.org/WAI/tutorials/images/) · [Google product structured data](https://developers.google.com/search/docs/appearance/structured-data/product)

## Storefront visual design

| Role | Value |
| --- | --- |
| Page background | Paper, `#FCF8F3` |
| Fields and raised surfaces | Light, `#FFFCF9` |
| Main and secondary text | Ink, `#291727`, and muted plum, `#65535D` |
| Main action | Plum, `#68264F`, with light text |
| Hero and purchase summaries | Petal, `#F7EDF0` |
| Custom work and in-stock badges | Sage, `#DAE2CD` |
| Footer | Dark plum, `#3C1A34` |

Use self-hosted Instrument Serif regular and italic for display headings and the wordmark. Use DM Sans for body text, prices, and controls. Start body text at 16 CSS pixels. The supplied [design tokens](../src/app/design-tokens.css) are the source for colors, type scale, gutters, radii, focus, and control dimensions.

The storefront follows the published [LoveCrochet reference](https://github.com/NisCommits33/LoveCrochet/tree/3bda21110940f21e6b6d88e06aab9ef717cccbba). The home page pairs two views of an ivory crochet pullover, followed by collection tiles, featured products when available, a custom work section, and a studio gallery preview. The gallery has its own route. The wordmark, bag counter, and staff masthead follow the reference layout. Collection tiles use three columns, and product grids use two columns below 600 px and three above. The hero, custom section, product detail, and bag summary use two columns from 760 px. The header switches from a sticky mobile menu to centered desktop navigation at 960 px.

The catalog, product detail, and bag use Supabase product data, NPR pricing, and actual availability. The featured section uses catalog order until sales ranking is available. The custom link leads to the made-to-order information on the home page. Checkout and other transactional screens can adopt the reference once their workflows are implemented.

## Title sizes

Titles use a small scale in `design-tokens.css`: page 36–64 px (product and studio titles top out at 56 px), hero 40–96 px, section 39–72 px, card 23–36 px, sub-title 26–32 px (step titles, form legends, studio cards) and small title 24 px (cart lines, admin lists, account steps). Use a token rather than a one-off size. All headings wrap long words so a long name cannot overflow a 320 px screen, and headings under 40 px use a line height of at least 1.12.

## Dark theme

The storefront and studio start in the visitor's system theme. A sun or moon button in the header (`aria-pressed`, labelled Dark mode) switches themes and remembers the choice in the browser. A small script in the page head applies the theme before first paint, which avoids a flash. Only semantic roles in [design-tokens.css](../src/app/design-tokens.css) change, so components stay token-driven. Contrast was calculated per pair: body text 13:1 or more on every surface, secondary text 6.3:1 or more, action text 8.2:1 or more, and button text 9.9:1. Field borders are 4.3:1 on the surface. Product color swatches keep dark ink text because their paper colors are light in both themes. Photographs are shown unchanged.

## Toasts

Use a toast for brief, non-blocking feedback: added to bag, removed (with Undo), quantity limit reached, copied link, saved, and form problems. Keep persistent content inline, such as request references.

- **Timing and stacking.** 4 s, or 6 s for errors and toasts with an action. They pause on hover and focus. Three at most, with identical messages merged.
- **Position.** Top right at every width, below the device safe area, sliding in from the right. The toast is an inverted card (dark plum in light mode, petal in dark mode) with a tinted icon badge, a pill action and a progress bar that pauses with the timer.
- **Accessibility.** Each tone has an icon, text and a timer bar. Errors use `role="alert"` and others a polite live region. A toast never takes focus. Controls are 44 px and motion is off under reduced motion.
- **Required fields.** Forms use `useRequiredFields` (`src/app/use-required-fields.js`) instead of browser bubbles. Leaving an empty required field shows "{Field} is required" as a toast. Submitting lists up to three missing fields, focuses the first, and marks each with `aria-invalid` and an error border. There are no inline error messages; server errors also appear only as toasts.

## Forms

Every field uses the shared `Field` component (`src/app/form-field.jsx`): a visible label, a red asterisk for required fields or an "Optional" tag, helper text below, and a character counter for long text. Controls are 48 px tall with 12 px corners and a clear hover, focus and invalid state. Longer forms are split into steps (`src/app/use-steps.js`, `src/app/multi-step.jsx`): a progress bar with numbered dots, one card per step, and Back and Next buttons. Next checks only the current step and shows the toast if a required field is empty. Completed steps can be tapped to edit, and Enter on a text field moves to the next step instead of submitting. All steps stay in the page, so every value is submitted together. Steps: checkout (Contact, Delivery, Payment with a recap), custom request (Your piece, Contact, Review), product editor (Basics, Photo, Selling, with Save draft always available), delivery and custom quotes (two steps each) and sign-up (details, then password). Sign-in has a show-password button, the product editor fills the product URL from the name, and the staff save buttons stay pinned to the bottom of the screen. Phone and amount fields request the matching mobile keypad.

## Accounts and member discount

Sign-in (`/account/sign-in`) offers Continue with Google first, then Sign in and Create account tabs for email. Guests always see Continue as a guest. The header shows a user icon, with the first name from 600 px, that opens the account page: member benefit status, order history and sign-out. At checkout a guest sees a sage card offering the discount with a Sign in link; a signed-in customer sees the discount as a labelled line in the bag summary and on the confirmation. Staff set the discount at Studio > Member discount, with a live example amount.

## Screens still to build

Apply the existing tokens, 44 px controls and 3 px focus ring. Show state with a text label as well as color.

- **Order status.** A private link or reference lookup shows a vertical step list on mobile: Received, Payment confirmed, Making or packing, Shipped, Delivered. Mark the current step with `aria-current="step"` and a text label. Put the reference, item list and delivery handoff in a petal summary card.
- **Custom quote approval.** Mirror the delivery quote page. Show the studio's price, timing and any revision note in a petal card, then Accept as the single primary action and Ask a question as a text link. State the expiry date in words. After acceptance, show a confirmation with the reference and focus its heading.
- **Delivery rates and order confirmation.** Reuse the bag summary layout with an itemised fee list (`quote-fees`) and a payable total in bold. Place the confirmation reference in a focused heading, as the quote confirmation does.
- **Status badges.** Use the sage surface for positive or in-stock states, petal for neutral or pending, and the error surface with an icon and text for problems. Do not rely on color alone.

## Staff studio

The studio opens on the Work queue and links to Products and Delivery quotes from the same navigation. Navigation uses a sidebar from 960 px and a wrapping row below that width. Use Instrument Serif for page and section headings and DM Sans for lists and forms. Use text labels with status colors, visible focus indicators, and a dedicated page for each quote request so staff can save a revision and copy the customer link without leaving the request.

The [mobile wireframes](../design/wireframes/MOBILE_FLOWS.md) document browsing, checkout, custom requests, and order status. Apply the same controls and status labels as those features become available.

## Auth pages

Sign in, forgot password, reset password and staff sign-in share `AuthShell` (`src/app/auth-shell.jsx`): an art panel beside the form card on desktop, a short banner above it on phones. The panel holds `CrochetArt` (`src/app/crochet-art.jsx`), a pure SVG/CSS loop of yarn drawing a thread while a hook works five rows of stitches, with floating hearts and sparkles. It is decorative (`aria-hidden`), uses theme tokens, and shows the finished static swatch under `prefers-reduced-motion`.
