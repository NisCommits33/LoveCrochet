import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { readCustomRequestInput } from '../src/lib/custom-request.mjs';
import { getCustomRequest, getCustomRequestPhoto, listCustomRequests, submitCustomRequest } from '../src/lib/custom-request-repository.mjs';
import { acceptCustomQuote, createCustomQuote, listCustomQuotes, readCustomQuote } from '../src/lib/custom-quote-repository.mjs';
import { readCustomQuoteTerms } from '../src/lib/custom-quote.mjs';

const requestKey = randomUUID();
const photo = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aOGUAAAAASUVORK5CYII=', 'base64');

function requestForm(fields = {}, upload) {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    requestKey, name: 'Guest', phone: '9800000000', category: 'sweaters',
    color: 'Ivory', measurements: 'Chest 100 cm', design: 'Relaxed fit with a round neck.', ...fields,
  })) form.set(key, value);
  if (upload) form.set('photo', upload, 'sample.png');
  return form;
}

test('validates custom details and only accepts small supported photo files', async () => {
  assert.match((await readCustomRequestInput(requestForm({ design: '' }))).error, /describe/i);
  assert.match((await readCustomRequestInput(requestForm({ category: 'unknown' }))).error, /collection/i);
  assert.match((await readCustomRequestInput(requestForm({}, new Blob(['<svg/>'], { type: 'image/png' })))).error, /photo/i);
  const { value } = await readCustomRequestInput(requestForm({}, new Blob([photo], { type: 'image/png' })));
  assert.equal(value.photo.type, 'image/png');
  assert.equal(value.measurements, 'Chest 100 cm');
});

test('persists private custom requests and photos with idempotent retries', async () => {
  const db = await PGlite.create();
  try {
    await db.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
    await db.exec(await readFile(new URL('../database/migrations/005_custom_requests.sql', import.meta.url), 'utf8'));
    const { value } = await readCustomRequestInput(requestForm({}, new Blob([photo], { type: 'image/png' })));
    const [first, retry] = await Promise.all([submitCustomRequest(db, value, null), submitCustomRequest(db, value, null)]);
    assert.match(first.reference, /^LCC-[0-9A-F]{16}$/);
    assert.equal(first.reference, retry.reference);
    assert.match((await submitCustomRequest(db, { ...value, color: 'Plum' }, null)).error, /already/i);
    assert.equal((await listCustomRequests(db, 0)).length, 1);
    assert.equal((await getCustomRequest(db, first.reference)).has_photo, true);
    assert.deepEqual(Buffer.from((await getCustomRequestPhoto(db, first.reference)).photo), photo);
    await db.exec('SET ROLE anon');
    await assert.rejects(db.query('SELECT * FROM public.custom_request'), /permission denied/i);
  } finally {
    await db.close();
  }
});

test('validates custom quote dates in Nepal and whole NPR amounts', () => {
  const form = new FormData();
  form.set('revision', '0');
  form.set('price', '3200');
  form.set('completion', '2027-02-29');
  form.set('terms', 'Ivory wool sweater with a round neck.');
  const date = new Date('2026-12-10T20:00:00Z');
  assert.match(readCustomQuoteTerms(form, date).error, /completion date/i);
  form.set('completion', '2026-12-10');
  assert.match(readCustomQuoteTerms(form, date).error, /completion date/i);
  form.set('completion', '2026-12-11');
  assert.equal(readCustomQuoteTerms(form, date).terms.price, 3200);
  form.set('price', '3200.5');
  assert.match(readCustomQuoteTerms(form, date).error, /whole NPR/i);
});

test('retires previous custom quote links and preserves prior approvals', async () => {
  const db = await PGlite.create();
  try {
    await db.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
    for (const name of ['005_custom_requests.sql', '006_custom_quote_offers.sql']) {
      await db.exec(await readFile(new URL('../database/migrations/' + name, import.meta.url), 'utf8'));
    }
    const { value } = await readCustomRequestInput(requestForm());
    const { reference } = await submitCustomRequest(db, value, null);
    const terms = { price: 3200, completion: '2099-01-10', terms: 'Ivory sweater with a round neck.' };
    const adminId = randomUUID();
    const first = await createCustomQuote(db, reference, 0, terms, adminId);
    assert.equal((await readCustomQuote(db, first.token)).price, 3200);
    assert.equal(await acceptCustomQuote(db, first.token), true);
    assert.equal(await acceptCustomQuote(db, first.token), true);
    const second = await createCustomQuote(db, reference, 1, { ...terms, price: 3500 }, adminId);
    assert.equal((await readCustomQuote(db, second.token)).price, 3500);
    assert.equal(await readCustomQuote(db, first.token), null);
    assert.equal(await acceptCustomQuote(db, first.token), false);
    assert.match((await createCustomQuote(db, reference, 1, terms, adminId)).error, /changed/i);
    const [latest, previous] = await listCustomQuotes(db, reference);
    assert.equal(latest.accepted_at, null);
    assert.ok(previous.accepted_at);
    await db.exec("UPDATE custom_quote_offer SET expires_at = now() - interval '1 second' WHERE revision = 2");
    assert.equal(await acceptCustomQuote(db, second.token), false);
    await db.exec('SET ROLE anon');
    await assert.rejects(db.query('SELECT * FROM public.custom_quote_offer'), /permission denied/i);
  } finally {
    await db.close();
  }
});
