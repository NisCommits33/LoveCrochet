import { guestField as field, isGuestRequestKey, readGuestContact } from './guest-input.mjs';

export const deliveryMethods = { cargo: 'Cargo', air: 'Air' };
export const deliveryHandoffs = { pickup: 'Pickup from carrier', doorstep: 'Doorstep delivery' };

const sampleCargoRate = { fee: 250, timeframe: '2–3 business days', handoff: 'pickup' };

export function previewDeliveryRate({ district, method }) {
  return district.trim().toLowerCase() === 'kathmandu' && method === 'cargo' ? sampleCargoRate : null;
}

export function readDeliveryOfferInput(form) {
  const rawFee = field(form, 'fee');
  const rawRevision = field(form, 'revision');
  const fee = Number(rawFee);
  const revision = Number(rawRevision);
  const method = field(form, 'method');
  const timeframe = field(form, 'timeframe');
  const handoff = field(form, 'handoff');
  const notes = field(form, 'notes');
  if (!/^\d{1,10}$/.test(rawRevision) || revision >= 2147483647) return { error: 'Reload the request before saving.' };
  if (!/^\d{1,10}$/.test(rawFee) || fee > 2147483647) return { error: 'Enter a delivery fee in whole NPR.' };
  if (!Object.hasOwn(deliveryMethods, method) || !Object.hasOwn(deliveryHandoffs, handoff)) {
    return { error: 'Choose the carrier method and whether the customer receives delivery or picks up the parcel.' };
  }
  if (!timeframe || timeframe.length > 120) return { error: 'Enter the estimated delivery time.' };
  if (notes.length > 500) return { error: 'Keep the delivery notes within 500 characters.' };
  return { revision, terms: { fee, method, timeframe, handoff, notes } };
}

function parseLines(raw) {
  let lines;
  try {
    lines = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(lines) || lines.length < 1 || lines.length > 100) return null;
  if (lines.some((line) => !line || typeof line.variantId !== 'string'
    || line.variantId.length === 0 || line.variantId.length > 128
    || !Number.isSafeInteger(line.quantity) || line.quantity < 1
    || !Number.isSafeInteger(line.price) || line.price < 1)) return null;
  if (new Set(lines.map(({ variantId }) => variantId)).size !== lines.length) return null;
  return lines.map(({ variantId, quantity, price }) => ({ variantId, quantity, price }))
    .sort((a, b) => a.variantId < b.variantId ? -1 : Number(a.variantId !== b.variantId));
}

export function readQuoteInput(form) {
  const requestKey = field(form, 'requestKey').toLowerCase();
  if (!isGuestRequestKey(requestKey)) {
    return { error: 'Reload checkout and try again.' };
  }
  const { contact, error } = readGuestContact(form);
  if (error) return { error };
  const district = field(form, 'district');
  const city = field(form, 'city');
  const method = field(form, 'method');
  const address = field(form, 'address');

  if (!district || district.length > 80 || !city || city.length > 120) {
    return { error: 'Enter your district and city or municipality.' };
  }
  if (!Object.hasOwn(deliveryMethods, method)) return { error: 'Choose cargo or air delivery.' };
  if (address.length > 160) return { error: 'Keep the street and house number under 160 characters.' };

  const raw = field(form, 'lines');
  const lines = raw.length <= 30_000 ? parseLines(raw) : null;
  if (!lines) return { error: 'Review the items in your bag and try again.' };
  return { value: { requestKey, contact, destination: { district, city, method, ...(address && { address }) }, lines } };
}

export function buildQuoteSnapshot(lines, inventory) {
  const variants = new Map(inventory.map((variant) => [variant.id, variant]));
  const items = [];
  let subtotal = 0;
  for (const { variantId, quantity, price } of lines) {
    const variant = variants.get(variantId);
    if (!variant || variant.stock < quantity || variant.price !== price) {
      return { error: 'A price or availability changed. Review your bag and try again.' };
    }
    items.push({
      variantId, quantity, price,
      productSlug: variant.productSlug, productName: variant.productName,
      colorName: variant.colorName, size: variant.size,
      ...(variant.madeToOrder && { madeToOrder: true }),
    });
    subtotal += price * quantity;
  }
  if (!Number.isSafeInteger(subtotal) || subtotal < 1) return { error: 'Review the items in your bag and try again.' };
  return { items, subtotal };
}

