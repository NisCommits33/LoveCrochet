import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { formatPrice } from '../../../lib/catalog.mjs';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { deliveryHandoffs, deliveryMethods } from '../../../lib/delivery-quote.mjs';
import { deliveryOffersAvailable, readDeliveryOffer } from '../../../lib/delivery-offer-repository.mjs';
import { AcceptForm } from './accept-form';

export const metadata = { title: 'Delivery quote', robots: { index: false, follow: false }, referrer: 'no-referrer' };
const expiryFormat = new Intl.DateTimeFormat('en-NP', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' });

export default async function DeliveryOfferPage({ params }) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  await connection();
  const database = getCatalogDatabase();
  const quote = database && await deliveryOffersAvailable(database) && await readDeliveryOffer(database, token);

  return (
    <div className="container page-content delivery-offer-page">
      <div className="page-intro">
        <h1>Delivery quote</h1>
        {quote && <p>Request {quote.reference}</p>}
      </div>
      {!quote ? <p className="empty">This quote link is unavailable. Ask the studio for the current link.</p> : (
        <div className="checkout-layout">
          <section aria-labelledby="offer-delivery-heading">
            <h2 id="offer-delivery-heading">Delivery details</h2>
            <p>{quote.city}, {quote.district} · {deliveryMethods[quote.method]}</p>
            <dl className="product-facts">
              <div><dt>Estimated delivery time</dt><dd>{quote.timeframe}</dd></div>
              <div><dt>Handoff</dt><dd>{deliveryHandoffs[quote.handoff]}</dd></div>
              {quote.notes && <div><dt>Delivery notes</dt><dd>{quote.notes}</dd></div>}
              {!quote.accepted && <div><dt>Quote expires</dt><dd>{expiryFormat.format(quote.expires_at)} Nepal time</dd></div>}
            </dl>
            {quote.accepted ? <p className="checkout-notice" role="status">Delivery quote accepted. The studio will follow up about your order.</p>
              : quote.expired ? <p className="empty">This quote has expired. Ask the studio for an updated quote.</p>
              : <AcceptForm token={token} />}
          </section>
          <aside className="cart-summary checkout-summary" aria-label="Quote summary">
            <h2>Quote summary</h2>
            <ul>{quote.items.map((item) => (
              <li key={item.variantId}>
                <span>{item.productName}<small>{item.colorName} · {item.size} · Qty {item.quantity}</small></span>
                <strong>{formatPrice(item.price * item.quantity)}</strong>
              </li>
            ))}</ul>
            <dl className="quote-fees">
              <div><dt>Items subtotal</dt><dd>{formatPrice(quote.subtotal)}</dd></div>
              <div><dt>Delivery fee</dt><dd>{formatPrice(quote.fee)}</dd></div>
              <div><dt>Total</dt><dd>{formatPrice(quote.subtotal + quote.fee)}</dd></div>
            </dl>
            <small>Accepting records agreement to the delivery terms. No payment is due here.</small>
          </aside>
        </div>
      )}
    </div>
  );
}
