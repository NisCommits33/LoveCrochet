import { guestField as field } from './guest-input.mjs';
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

export function readOrderInput(form) {
  const { value, error } = readQuoteInput(form);
  if (error) return { error };
  const payment = field(form, 'payment');
  if (!Object.hasOwn(paymentMethods, payment)) return { error: 'Choose how you will pay.' };
  return { value: { ...value, payment } };
}

export function readOrderUpdateInput(form, currentStatus) {
  const rawFee = field(form, 'fee');
  const status = field(form, 'status') || currentStatus;
  if (rawFee && (!/^\d{1,10}$/.test(rawFee) || Number(rawFee) > 2147483647)) return { error: 'Enter the delivery fee in whole NPR.' };
  if (status !== currentStatus && !nextOrderStatuses[currentStatus]?.includes(status)) return { error: 'That status change is not allowed.' };
  return { fee: rawFee ? Number(rawFee) : null, status };
}
