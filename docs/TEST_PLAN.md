# Test plan

Status: Discovery. Approval pending.

Map scenarios to approved requirements. Plan checks for customer and administrative flows, keyboard and assistive-technology access, responsive layouts, SEO, performance, and security. Record test evidence and release decisions before deployment.

## Storefront UI verification

| Requirement | Scenario |
| --- | --- |
| CAT-01 | Open the catalog, apply collection and stock filters, sort by price in NPR, and open an item. Confirm live listings use published catalog data. |
| ORD-01 | Choose a variant and quantity, add to the bag, then decrease and remove it. Confirm the badge and subtotal update. |
| REV-02 | Open an item without published reviews and confirm that its empty state is visible. |
| ACC-01, DEL-02 | As a guest, open checkout from the bag and request cargo or air delivery. Confirm that checkout displays a reference and the staff studio lists the requested items and destination. |
| ACC-01, DEL-02 | Issue a quote from the staff studio. Check that its private link shows the items, delivery fee, timing, and total. Revise the offer and confirm the previous link is unusable. Accept the revised offer as a guest and confirm that staff see it as accepted. |
| ORD-01, INV-01 | Submit a stale price or quantity and confirm rejection. Retry a valid submission and confirm that it returns the same reference. Check that the inventory count stays the same for a quote request. |
| ADM-02 | Verify that signed-out visitors cannot open the staff quote queue and Supabase browser roles cannot read quote requests directly. |
| Q-01 | Check 320 px and the 600, 760, and 960 px layout breakpoints. Open the mobile menu with the keyboard, confirm focus moves into it, and press Escape to return focus. Check the gallery and reduced-motion setting. |
| ORD-01 | On every multi-step form, press Next with the mouse and with Enter until the last step. Confirm the last step appears and nothing is submitted until its own button is pressed. |
| ORD-01 | Mark an order as a gift with a note and wrapping, then send it to someone else. Confirm the receiver's details are required, only bank or QR transfer is offered, and staff see the gift details. |
| CAT-01 | Save a piece from a card and from its page. Confirm it appears on Saved after a reload and can be removed. |
| CAT-01 | Choose a sold-out option and ask for a stock email. Restock it in the studio and confirm one email arrives and the request is deleted. |

This verification covers browsing, bag interaction, delivery quote requests, and customer acceptance. Order placement and payments have separate acceptance checks.

## Staff studio verification

| Requirement | Scenario |
| --- | --- |
| ADM-01 | Sign in to the Work queue, open a request directly, and navigate to the product catalog. Search by product URL, filter by category and publication status, then save, preview, publish, and unpublish a draft. |
| DEL-02, ADM-01 | Page through delivery requests, filter by destination and status, and open a request. Save and copy the quote link, issue a revision, and accept it as a guest. Confirm the accepted request remains available at its original staff link. |
| ADM-02, Q-01 | Open a staff quote link while signed out, verify that sign-in returns to the same request, and check the studio at 320, 760, and 1440 px. |
| CUS-01, ADM-02 | Request a custom piece as a guest with color, measurements and a reference photo. Verify the confirmation reference, retry behavior, staff details and authorized photo download. Confirm a signed-out guest cannot retrieve the photo. |
| CUS-01, ADM-02 | Issue a custom quote with a price, completion date and design terms. Approve it via its private link. Issue a revision and check that the old link is unavailable and the original approval remains in the staff quote history. |
