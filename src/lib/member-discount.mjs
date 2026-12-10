import { guestField as field } from './guest-input.mjs';

export const discountKinds = { percent: 'Percent off', amount: 'NPR off' };

// Whole-NPR discount on the items subtotal. Used for the checkout preview and again on the server.
export function computeMemberDiscount(settings, subtotal) {
  if (!settings?.enabled || !Number.isSafeInteger(subtotal) || subtotal < 1) return 0;
  if (subtotal < (settings.min_subtotal ?? 0)) return 0;
  const raw = settings.kind === 'percent' ? Math.floor(subtotal * settings.value / 100) : settings.value;
  return Math.max(0, Math.min(raw, subtotal));
}

export function readDiscountInput(form) {
  const kind = field(form, 'kind');
  const rawValue = field(form, 'value');
  const rawMinimum = field(form, 'minimum');
  if (!Object.hasOwn(discountKinds, kind)) return { error: 'Choose percent or a fixed amount.' };
  if (!/^\d{1,9}$/.test(rawValue) || Number(rawValue) < 1) return { error: 'Enter a discount value of at least 1.' };
  const value = Number(rawValue);
  if (kind === 'percent' && value > 90) return { error: 'A percentage discount can be at most 90.' };
  if (rawMinimum && !/^\d{1,9}$/.test(rawMinimum)) return { error: 'Enter the minimum order in whole NPR or leave it blank.' };
  return { settings: { enabled: form.get('enabled') === 'on', kind, value, min_subtotal: rawMinimum ? Number(rawMinimum) : 0 } };
}

export function describeDiscount(settings) {
  if (!settings?.enabled) return '';
  return settings.kind === 'percent' ? settings.value + '% off' : 'NPR ' + settings.value.toLocaleString('en-US') + ' off';
}
