'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { cartSummary } from '../../lib/cart.mjs';
import { formatPrice } from '../../lib/catalog.mjs';
import { deliveryMethods } from '../../lib/delivery-quote.mjs';
import { giftNoteLength, paymentMethods } from '../../lib/order.mjs';
import { computeMemberDiscount, describeDiscount } from '../../lib/member-discount.mjs';
import { qualifiesForFreeDelivery } from '../../lib/free-delivery.mjs';
import { FreeDeliveryProgress } from '../free-delivery-progress';
import { useStorefrontCart } from '../storefront-cart';
import { placeCustomerOrder } from './actions';
import { useActionToast } from '../toast';
import { useRequiredFields } from '../use-required-fields';
import { Field } from '../form-field';
import { PlaceFields } from './place-fields';
import { Step, StepActions, StepProgress } from '../multi-step';
import { useSteps } from '../use-steps';

const paymentNotes = {
  cod: 'Pay in cash when your order arrives.',
  transfer: 'The studio will message you bank or QR transfer details.',
};

export function CheckoutForm({ inventory, initialRequestKey, available, gifts, preview, member, address = false }) {
  const { cart, setCart } = useStorefrontCart();
  const [requestKey] = useState(initialRequestKey);
  const [result, submitAction, pending] = useActionState(placeCustomerOrder, {});
  const [details, setDetails] = useState({ name: member?.customer?.name ?? '', phone: '', email: member?.customer?.email ?? '', district: '', city: '', cityTyped: false, address: '', method: '', payment: 'cod',
    gift: false, giftNote: '', giftWrap: false, giftRecipient: false, recipientName: '', recipientPhone: '' });
  const confirmation = useRef(null);
  const steps = useSteps(['Contact', 'Delivery', 'Payment']);
  const requiredFields = useRequiredFields({ onStep: steps.go });
  const reference = result.reference;
  useActionToast(result, { success: 'Order placed', isSuccess: (value) => Boolean(value.reference) });
  useEffect(() => {
    if (!reference) return;
    confirmation.current?.focus();
    if (!result.preview) setCart([]);
  }, [reference]); // eslint-disable-line react-hooks/exhaustive-deps

  if (reference) {
    return (
      <section className="cart-summary checkout-confirmation" aria-labelledby="order-confirmation">
        <svg className="order-tick" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
          <circle className="order-tick-ring" cx="32" cy="32" r="29" pathLength="1" />
          <path className="order-tick-mark" d="M19 33.5l8.5 8.5L45.5 23" pathLength="1" />
        </svg>
        <h2 id="order-confirmation" ref={confirmation} tabIndex={-1}>{result.preview ? 'Demo order placed' : 'Order placed'}</h2>
        <p>Order reference <strong>{reference}</strong></p>
        {result.preview ? <p>This was a sample order. Nothing was saved and no stock changed.</p> : <>
          {result.discount > 0 && <p className="discount-line">Member discount applied: <strong>−{formatPrice(result.discount)}</strong></p>}
          <p>{result.freeDelivery
            ? 'Keep this reference. Your order qualifies for free delivery. The studio will contact you to arrange dispatch.'
            : 'Keep this reference. The studio will contact you to confirm your delivery fee and arrange dispatch.'}</p>
          {result.madeToOrder && <p>Your made-to-order pieces are made after you order. We will message you with the expected delivery date.</p>}
          <p>{paymentNotes[result.payment]}</p>
        </>}
        <Link className="text-link" href="/products">Back to the collection <ArrowRight aria-hidden="true" size={16} /></Link>
      </section>
    );
  }
  if (cart === null) return <p role="status">Loading your bag…</p>;
  const summary = cartSummary(cart, inventory);
  if (!summary.items.length) {
    return <section className="empty"><p>Your bag is empty.</p><Link className="button" href="/products">Explore the collection</Link></section>;
  }
  const variants = new Map(inventory.map((variant) => [variant.id, variant]));
  const orderLines = summary.items.map(({ variantId, quantity }) => ({ variantId, quantity, price: variants.get(variantId).price }));

  const eligible = Boolean(member?.customer && !member.used);
  const discount = eligible ? computeMemberDiscount(member.settings, summary.subtotal) : 0;
  const freeDelivery = qualifiesForFreeDelivery(summary.subtotal - discount);

  const toRecipient = details.gift && details.giftRecipient;
  // Cash on delivery would ask the person receiving the gift to pay.
  const payment = toRecipient ? 'transfer' : details.payment;

  function updateDetails(event) {
    const { name, type, checked, value } = event.target;
    setDetails((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  }

  return (
    <div className="checkout-layout">
      {available ? (
        <form className="checkout-form form-steps" action={submitAction} ref={steps.formRef} onKeyDown={steps.onKeyDown} {...requiredFields}>
          <StepProgress steps={steps} />
          {member?.settings && !member.customer && (
            <div className="member-offer">
              <p><strong>{describeDiscount(member.settings)} your first order</strong> when you sign in or create an account.</p>
              <Link className="text-link" href="/account/sign-in?next=/checkout">Sign in <ArrowRight aria-hidden="true" size={16} /></Link>
            </div>
          )}
          {member?.customer && member.settings && (
            <p className="member-offer">{member.used ? 'Your first-order discount has been used.' : discount > 0 ? 'Member discount applied to this order.' : 'Your member discount applies once your items reach the minimum order.'}</p>
          )}
          {preview && <p className="checkout-notice">Store preview. Use sample contact details. No order is saved.</p>}
          <input type="hidden" name="requestKey" value={requestKey} />
          <input type="hidden" name="lines" value={JSON.stringify(orderLines)} />
          <Step steps={steps} index={0} title="Contact details" disabled={pending}>
            <div className="checkout-field-pair">
              <Field label="Full name" required><input name="name" autoComplete="name" required maxLength={120} value={details.name} onChange={updateDetails} /></Field>
              <Field label="Phone" required hint="We use this to confirm delivery details."><input name="phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={32} value={details.phone} onChange={updateDetails} /></Field>
            </div>
            <Field label="Email" optional hint="For a copy of your order."><input name="email" type="email" autoComplete="email" maxLength={254} value={details.email} onChange={updateDetails} /></Field>
          </Step>
          <Step steps={steps} index={1} title="Delivery in Nepal" disabled={pending}>
            {gifts && <div className="gift-options">
              <label className="sale-type-option">
                <input type="checkbox" name="gift" value="1" checked={details.gift} onChange={updateDetails} />
                <span><strong>This is a gift</strong><span>Add a note, free wrapping, or send it to someone else.</span></span>
              </label>
              {details.gift && <div className="gift-details">
                <Field label="Gift note" optional hint="We write this on a card." counter={{ value: details.giftNote, max: giftNoteLength }}>
                  <textarea name="giftNote" rows={3} maxLength={giftNoteLength} value={details.giftNote} onChange={updateDetails} />
                </Field>
                <label className="check-row"><input type="checkbox" name="giftWrap" value="1" checked={details.giftWrap} onChange={updateDetails} /> Wrap it as a gift, free</label>
                <label className="check-row"><input type="checkbox" name="giftRecipient" value="1" checked={details.giftRecipient} onChange={updateDetails} /> Send it to someone else</label>
                {toRecipient && <div className="checkout-field-pair">
                  <Field label="Receiver’s name" required><input name="recipientName" autoComplete="off" required maxLength={120} value={details.recipientName} onChange={updateDetails} /></Field>
                  <Field label="Receiver’s phone" required hint="The carrier calls this number."><input name="recipientPhone" type="tel" inputMode="tel" autoComplete="off" required maxLength={32} value={details.recipientPhone} onChange={updateDetails} /></Field>
                </div>}
              </div>}
            </div>}
            <PlaceFields details={details} setDetails={setDetails} toRecipient={toRecipient} address={address} />
            <Field label="Delivery method" required hint={freeDelivery ? 'Delivery is free on this order.' : 'The studio confirms the delivery fee after you order.'}>
              <select name="method" required value={details.method} onChange={updateDetails}>
                <option value="">Choose cargo or air</option>
                {Object.entries(deliveryMethods).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
          </Step>
          <Step steps={steps} index={2} title="Payment and review" disabled={pending}>
            <dl className="step-recap">
              <div><dt>Name</dt><dd>{details.name}</dd></div>
              <div><dt>Phone</dt><dd>{details.phone}</dd></div>
              <div><dt>Deliver to</dt><dd>{toRecipient && details.recipientName + ', '}{address && details.address.trim() && details.address.trim() + ', '}{details.city}, {details.district}</dd></div>
              <div><dt>Method</dt><dd>{deliveryMethods[details.method]}</dd></div>
              {details.gift && <div><dt>Gift</dt><dd>{[details.giftWrap && 'Wrapped', details.giftNote.trim() && 'Note included'].filter(Boolean).join(', ') || 'No wrapping or note'}</dd></div>}
            </dl>
            <div className="sale-type">
              {Object.entries(paymentMethods).filter(([value]) => !toRecipient || value === 'transfer').map(([value, label]) => (
                <label key={value} className="sale-type-option">
                  <input type="radio" name="payment" value={value} checked={payment === value} onChange={updateDetails} />
                  <span><strong>{label}</strong><span>{paymentNotes[value]}</span></span>
                </label>
              ))}
            </div>
            {toRecipient && <p className="small gift-payment-note">Cash on delivery isn’t offered here, because the person receiving the gift would have to pay.</p>}
          </Step>
          <StepActions steps={steps} pending={pending} submit={
            <button className="button" type="submit" disabled={pending}>
              {pending ? 'Placing order…' : 'Place order'}
              <ArrowRight aria-hidden="true" size={16} />
            </button>
          } />
        </form>
      ) : <p className="empty">Ordering will open soon. You can still review or edit your bag.</p>}
      <aside className="cart-summary checkout-summary" aria-label="Bag summary">
        <h2>Bag summary</h2>
        <ul>
          {summary.items.map((line) => {
            const variant = variants.get(line.variantId);
            return <li key={line.variantId}>
              <span>{variant.productName}<small>{variant.colorName} · {variant.size} · Qty {line.quantity}</small></span>
              <strong>{formatPrice(line.lineTotal)}</strong>
            </li>;
          })}
        </ul>
        <p>Items subtotal <strong>{formatPrice(summary.subtotal)}</strong></p>
        {discount > 0 && <p className="discount-line">Member discount <strong>−{formatPrice(discount)}</strong></p>}
        {discount > 0 && <p>Items total <strong>{formatPrice(summary.subtotal - discount)}</strong></p>}
        {freeDelivery
          ? <p>Delivery <strong>Free</strong></p>
          : <p className="small">Delivery fee is confirmed by the studio after you order.</p>}
        <FreeDeliveryProgress itemsTotal={summary.subtotal - discount} />
        <p className="small">Nothing is charged online.</p>
        <p className="small">Damaged or wrong item? Tell us within 7 days. See <Link href="/help#returns">returns and refunds</Link>.</p>
      </aside>
    </div>
  );
}
