import Link from 'next/link';
import { ArrowLeft, Check } from 'lucide-react';
import { formatPrice } from '../../../lib/catalog.mjs';
import { deliveryMethods } from '../../../lib/delivery-quote.mjs';
import { orderStatuses, paymentMethods } from '../../../lib/order.mjs';

const dateFormat = new Intl.DateTimeFormat('en-NP', { timeZone: 'Asia/Kathmandu', dateStyle: 'long', timeStyle: 'short' });
const steps = [
  { status: 'placed', label: 'Placed' },
  { status: 'confirmed', label: 'Confirmed' },
  { status: 'shipped', label: 'Shipped' },
  { status: 'delivered', label: 'Delivered' },
];
const statusNotes = {
  placed: 'The studio will contact you to confirm your delivery fee and arrange dispatch.',
  confirmed: 'Your order is confirmed and being prepared.',
  shipped: 'Your order is on its way.',
  delivered: 'Your order was delivered. We hope you love it.',
  cancelled: 'This order was cancelled. If you paid by transfer, the studio will arrange your refund.',
};

// Everything about one order, for the shopper who placed it. contact: the shop's direct contact links.
export function OrderDetails({ order, contact }) {
  const items = order.items ?? [];
  const discount = Number(order.discount) || 0;
  const fee = order.delivery_fee == null ? null : Number(order.delivery_fee);
  const cancelled = order.status === 'cancelled';
  const reached = steps.findIndex((step) => step.status === order.status);
  const gift = order.gift;

  return (
    <div className="container page-content account-page order-page">
      <Link className="text-link" href="/account"><ArrowLeft size={16} aria-hidden="true" /> Your orders</Link>
      <div className="page-intro order-intro">
        <h1>Order {order.reference}</h1>
        <p>Placed {dateFormat.format(new Date(order.created_at))}</p>
      </div>

      <section className="cart-summary order-status" aria-labelledby="order-status-heading">
        <h2 id="order-status-heading" className="visually-hidden">Status</h2>
        {cancelled ? <p className="studio-status" data-status="cancelled">{orderStatuses.cancelled}</p> : (
          <ol className="order-track">
            {steps.map((step, index) => {
              const state = index < reached ? 'done' : index === reached ? 'current' : 'next';
              return (
                <li key={step.status} data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
                  <span className="order-track-dot" aria-hidden="true">{state !== 'next' && <Check size={14} />}</span>
                  <span>{step.label}<span className="visually-hidden">{state === 'done' ? ', done' : state === 'current' ? ', current step' : ', not yet'}</span></span>
                </li>
              );
            })}
          </ol>
        )}
        <p className="order-status-note">{statusNotes[order.status]}</p>
      </section>

      <div className="order-columns">
        <section className="cart-summary" aria-labelledby="order-items-heading">
          <h2 id="order-items-heading">Items</h2>
          <ul className="order-items">
            {items.map((item) => (
              <li key={item.variantId}>
                <div>
                  {item.productSlug ? <Link href={'/products/' + item.productSlug}>{item.productName}</Link> : item.productName}
                  <p>{[item.colorName, item.size].filter(Boolean).join(' · ')} · {item.quantity} × {formatPrice(item.price)}</p>
                </div>
                <strong>{formatPrice(item.price * item.quantity)}</strong>
              </li>
            ))}
          </ul>
          <dl className="order-totals">
            <div><dt>Items</dt><dd>{formatPrice(order.subtotal)}</dd></div>
            {discount > 0 && <div className="discount-line"><dt>Member discount</dt><dd>−{formatPrice(discount)}</dd></div>}
            <div><dt>Delivery</dt><dd>{fee == null ? (cancelled ? '—' : 'Confirmed by the studio') : formatPrice(fee)}</dd></div>
            <div className="order-total"><dt>Total</dt><dd>{fee == null && !cancelled ? formatPrice(order.subtotal - discount) + ' + delivery' : formatPrice(order.subtotal - discount + (fee ?? 0))}</dd></div>
          </dl>
        </section>

        <div className="order-side">
          <section className="cart-summary" aria-labelledby="order-delivery-heading">
            <h2 id="order-delivery-heading">Delivery</h2>
            <dl className="order-facts">
              <div><dt>Deliver to</dt><dd>{gift?.recipient ? gift.recipient.name + ', ' + gift.recipient.phone : order.customer_name + ', ' + order.phone}</dd></div>
              <div><dt>Address</dt><dd>{order.address && <>{order.address}<br /></>}{order.city}, {order.district}</dd></div>
              <div><dt>Method</dt><dd>{deliveryMethods[order.method] ?? order.method}</dd></div>
            </dl>
          </section>
          <section className="cart-summary" aria-labelledby="order-payment-heading">
            <h2 id="order-payment-heading">Payment</h2>
            <p>{paymentMethods[order.payment_method] ?? order.payment_method}</p>
            {!cancelled && order.status !== 'delivered' && (
              <p className="small">{order.payment_method === 'transfer' ? 'The studio will message you bank or QR transfer details.' : 'Pay in cash when your order arrives.'}</p>
            )}
          </section>
          {gift && (
            <section className="cart-summary" aria-labelledby="order-gift-heading">
              <h2 id="order-gift-heading">Gift</h2>
              <dl className="order-facts">
                <div><dt>Gift wrapping</dt><dd>{gift.wrap ? 'Yes' : 'No'}</dd></div>
                {gift.note && <div><dt>Card note</dt><dd className="order-note">{gift.note}</dd></div>}
              </dl>
            </section>
          )}
        </div>
      </div>

      <p className="order-help">
        Questions about this order? Write to us{contact.length > 0 && <> at {contact.map((link, index) => (
          <span key={link.href}>{index > 0 && ' or '}<a className="text-link" href={link.href}>{link.label}</a></span>
        ))}</>} with your order reference. <Link className="text-link" href="/help#returns">Returns and refunds</Link>
      </p>
    </div>
  );
}
