import { guestField as field } from './guest-input.mjs';

const nepalDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu', year: 'numeric', month: '2-digit', day: '2-digit' });
const completionDate = new Intl.DateTimeFormat('en-NP', { timeZone: 'UTC', dateStyle: 'medium' });

export function customQuoteToday(now = new Date()) {
  return nepalDate.format(now);
}

export function formatCustomCompletion(date) {
  return completionDate.format(new Date(date + 'T00:00:00Z'));
}

export function readCustomQuoteTerms(form, now = new Date()) {
  const rawRevision = field(form, 'revision');
  const rawPrice = field(form, 'price');
  const price = Number(rawPrice);
  const completion = field(form, 'completion');
  const date = new Date(completion + 'T00:00:00Z');
  const terms = field(form, 'terms');
  if (!/^\d{1,10}$/.test(rawRevision) || Number(rawRevision) >= 2147483647) return { error: 'Reload the request before saving.' };
  if (!/^\d{1,10}$/.test(rawPrice) || price < 1 || price > 2147483647) return { error: 'Enter a price in whole NPR.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(completion) || !Number.isFinite(date.getTime())
      || date.toISOString().slice(0, 10) !== completion || completion < customQuoteToday(now)) {
    return { error: 'Choose a valid estimated completion date, today or later.' };
  }
  if (!terms || terms.length > 1500) return { error: 'Enter the agreed design and terms in up to 1,500 characters.' };
  return { revision: Number(rawRevision), terms: { price, completion, terms } };
}
