import { formatPrice } from '../../lib/catalog.mjs';
import { freeDeliveryMinimum } from '../../lib/free-delivery.mjs';
import { getContact } from '../../lib/site-config.mjs';

export const metadata = {
  title: 'Payment, delivery and returns',
  description: 'How ordering, payment and delivery work at loveCrochet, and how to reach the studio.',
};

export default function HelpPage() {
  const contact = getContact();
  return (
    <section className="container home-section help-page" style={{ maxWidth: 760 }}>
      <h1>Payment, delivery <em>and returns</em></h1>
      <h2>Payment</h2>
      <p>Nothing is charged online. At checkout you choose cash on delivery, or bank or QR transfer, in which case the studio messages you the transfer details.</p>
      <h2>Delivery</h2>
      <p>We deliver across Nepal by cargo and air. Delivery is free when your items come to {formatPrice(freeDeliveryMinimum)} or more, after any member discount. For smaller orders, the studio confirms your delivery fee and estimated arrival after you order, then arranges dispatch. Pickup may be available for some locations.</p>
      <h2 id="returns">Returns and refunds</h2>
      <h3>Ready-to-ship pieces</h3>
      <p>Each piece is handmade, so we don't accept change-of-mind returns. If your piece arrives damaged or isn't what you ordered, contact us within 7 days of delivery with your order reference and a photo. We will repair, replace or refund it, and we cover the return shipping.</p>
      <h3>Made-to-order pieces</h3>
      <p>Made-to-order pieces are paid the same way as ready-to-ship pieces, with no deposit. You can cancel until we start making your piece. After that it can't be cancelled, because it is made for you, but damaged or wrong pieces are covered as above.</p>
      <h3>Cancelling</h3>
      <p>You can cancel a ready-to-ship order before it is dispatched, and unpaid transfer orders are released after 24 hours.</p>
      <h3>How refunds are paid</h3>
      <p>Approved refunds go back by bank or QR transfer, or in cash for cash on delivery orders, within 7 days of approval. Delivery fees are refunded only when the mistake was ours.</p>
      <h2>Contact the studio</h2>
      <ul>{contact.map((item) => <li key={item.href}><a href={item.href} {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{item.label}</a></li>)}</ul>
    </section>
  );
}
