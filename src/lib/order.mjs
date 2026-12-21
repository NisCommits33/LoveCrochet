import { guestField as field, guestPhone } from './guest-input.mjs';
import { readQuoteInput } from './delivery-quote.mjs';

export const paymentMethods = { cod: 'Cash on delivery', transfer: 'Bank or QR transfer' };
export const orderStatuses = {
  placed: 'New order', confirmed: 'Confirmed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled',
};
export const nextOrderStatuses = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export const giftNoteLength = 300;

// Returns { gift: null } for an ordinary order.
function readGift(form) {
  if (field(form, 'gift') !== '1') return { gift: null };
  const note = field(form, 'giftNote').replace(/\r\n/g, '\n');
  if (note.length > giftNoteLength) return { error: 'Keep the gift note within ' + giftNoteLength + ' characters.' };
  const gift = { note, wrap: field(form, 'giftWrap') === '1', recipient: null };
  if (field(form, 'giftRecipient') === '1') {
    const name = field(form, 'recipientName');
    const phone = guestPhone(form, 'recipientPhone');
    if (!name || name.length > 120) return { error: 'Enter the name of the person receiving the gift.' };
    if (!phone) return { error: 'Enter a valid phone number for the person receiving the gift.' };
    gift.recipient = { name, phone };
  }
  return { gift };
}

export function readOrderInput(form) {
  const { value, error } = readQuoteInput(form);
  if (error) return { error };
  const payment = field(form, 'payment');
  if (!Object.hasOwn(paymentMethods, payment)) return { error: 'Choose how you will pay.' };
  const { gift, error: giftError } = readGift(form);
  if (giftError) return { error: giftError };
  // Otherwise the person receiving the gift would be asked to pay for it.
  if (gift?.recipient && payment !== 'transfer') return { error: 'Gifts sent to someone else are paid by bank or QR transfer.' };
  return { value: { ...value, payment, ...(gift && { gift }) } };
}

export function readOrderUpdateInput(form, currentStatus) {
  const rawFee = field(form, 'fee');
  const status = field(form, 'status') || currentStatus;
  if (rawFee && (!/^\d{1,10}$/.test(rawFee) || Number(rawFee) > 2147483647)) return { error: 'Enter the delivery fee in whole NPR.' };
  if (status !== currentStatus && !nextOrderStatuses[currentStatus]?.includes(status)) return { error: 'That status change is not allowed.' };
  return { fee: rawFee ? Number(rawFee) : null, status };
}
