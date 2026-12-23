import Link from 'next/link';
import { formatPrice } from '../../../lib/catalog.mjs';
import { freeDeliveryMinimum } from '../../../lib/free-delivery.mjs';

const days = (count) => count + (count === 1 ? ' day' : ' days');

// Three steps under the buy button, so made-to-order and ready-to-ship pieces both read as a normal order.
export function OrderSteps({ madeToOrder, leadDays }) {
  const free = 'Free delivery on orders of ' + formatPrice(freeDeliveryMinimum) + ' or more.';
  const steps = madeToOrder ? [
    ['Order it like any other piece', 'Choose your colour and size, then pay by cash on delivery or bank or QR transfer.'],
    ['We crochet it for you', leadDays ? 'Your piece is made by hand in about ' + days(leadDays) + '.' : 'Your piece is made by hand after you order.'],
    ['We message you the delivery date', 'Then we send it by cargo or air. ' + free],
  ] : [
    ['Choose your colour and size', 'Ready to ship from our studio.'],
    ['Pay when it suits you', 'Cash on delivery, or bank or QR transfer. Nothing is charged online.'],
    ['We send it across Nepal', free + ' For smaller orders the studio confirms the fee.'],
  ];
  return (
    <section className="order-steps" aria-labelledby="order-steps-heading">
      <h2 id="order-steps-heading" className="visually-hidden">How ordering works</h2>
      <ol>
        {steps.map(([title, text]) => <li key={title}><strong>{title}</strong><span>{text}</span></li>)}
      </ol>
    </section>
  );
}

// A short version of the delivery and returns policy. The full policy stays on the help page.
export function DeliveryReturns({ madeToOrder }) {
  return (
    <details className="product-care">
      <summary>Delivery and returns</summary>
      <dl className="product-facts">
        <div><dt>Delivery</dt><dd>
          Across Nepal by cargo or air. Free on orders of {formatPrice(freeDeliveryMinimum)} or more; for smaller orders the studio confirms the fee after you order.
          {madeToOrder && ' This piece is made after you order, and we message you with the expected delivery date.'}
        </dd></div>
        <div><dt>Returns</dt><dd>
          {madeToOrder
            ? 'You can cancel until we start making your piece. Damaged or wrong pieces are repaired, replaced or refunded if you tell us within 7 days.'
            : 'Handmade pieces can’t be returned for a change of mind. Damaged or wrong pieces are repaired, replaced or refunded if you tell us within 7 days.'}
          {' '}<Link href="/help#returns">Full returns policy</Link>
        </dd></div>
      </dl>
    </details>
  );
}
