import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { buildQuoteSnapshot, previewDeliveryRate, readQuoteInput } from '../src/lib/delivery-quote.mjs';
import { listQuoteRequests, quoteRequestsAvailable, submitQuoteRequest } from '../src/lib/delivery-quote-repository.mjs';
import { acceptDeliveryOffer, createDeliveryOffer, readDeliveryOffer } from '../src/lib/delivery-offer-repository.mjs';

const validFields = {
  requestKey: randomUUID(),
  name: 'Guest Buyer',
  phone: '+977 9800000000',
  email: '',
  district: 'Kaski',
  city: 'Pokhara',
  method: 'cargo',
  lines: JSON.stringify([{ variantId: 'olive-small', quantity: 2, price: 1000 }]),
};

function quote(fields = {}) {
  const form = new FormData();
  for (const [name, value] of Object.entries({ ...validFields, ...fields })) form.set(name, value);
  return readQuoteInput(form);
}

test('provides the sample rate only for cargo pickup in Kathmandu district', () => {
  const rate = previewDeliveryRate({ district: ' Kathmandu ', method: 'cargo' });
  assert.equal(rate.fee, 250);
  assert.equal(rate.handoff, 'pickup');
  assert.equal(previewDeliveryRate({ district: 'Kathmandu', method: 'air' }), null);
  assert.equal(previewDeliveryRate({ district: 'Kaski', method: 'cargo' }), null);
});

test('validates guest contact, delivery method and unique cart lines', () => {
  assert.equal(quote().value.contact.phone, '+9779800000000');
  assert.match(quote({ method: 'anything' }).error, /cargo or air/i);
  assert.match(quote({ phone: 'abc' }).error, /phone/i);
  assert.match(quote({ lines: '[]' }).error, /bag/i);
  const [line] = JSON.parse(validFields.lines);
  assert.match(quote({ lines: JSON.stringify([line, line]) }).error, /bag/i);
});

test('rejects changed prices and stale stock instead of silently changing the bag', () => {
  const [line] = quote().value.lines;
  const variant = { id: line.variantId, price: 1000, stock: 2, productSlug: 'tote', productName: 'Tote', colorName: 'Olive', size: 'Small' };
  assert.equal(buildQuoteSnapshot([line], [variant]).subtotal, 2000);
  assert.match(buildQuoteSnapshot([line], [{ ...variant, stock: 1 }]).error, /bag/i);
  assert.match(buildQuoteSnapshot([line], [{ ...variant, price: 1200 }]).error, /bag/i);
});

test('stores one private request per retry and keeps quote requests out of stock allocation', async () => {
  const db = await PGlite.create();
  try {
    assert.equal(await quoteRequestsAvailable(db), false);
    await db.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
    for (const name of ['001_catalog.sql', '002_catalog_access.sql', '003_delivery_quote_requests.sql']) {
      await db.exec(await readFile(new URL('../database/migrations/' + name, import.meta.url), 'utf8'));
    }
    assert.equal(await quoteRequestsAvailable(db), true);
    await db.exec(`
      INSERT INTO catalog_product (slug, name, category_id, description, status)
      VALUES ('tote', 'Tote', 'bags', 'Handmade tote', 'published');
      INSERT INTO catalog_variant (id, product_slug, color_name, size_name, price, stock)
      VALUES ('olive-small', 'tote', 'Olive', 'Small', 1000, 2);
    `);
    const input = quote().value;
    const [first, retry] = await Promise.all([submitQuoteRequest(db, input), submitQuoteRequest(db, input)]);
    assert.match(first.reference, /^LCQ-[A-F0-9]+$/);
    assert.equal(first.reference, retry.reference);
    const conflict = await submitQuoteRequest(db, quote({ city: 'Different city' }).value);
    assert.match(conflict.error, /already used/i);
    const [record] = await listQuoteRequests(db);
    assert.equal(record.reference, first.reference);
    assert.equal(record.subtotal, 2000);
    assert.equal(record.items[0].productName, 'Tote');
    assert.equal(record.method, 'cargo');
    assert.equal((await listQuoteRequests(db, 0, false, { query: 'pokhara', status: 'needs-quote' })).length, 1);
    assert.equal((await listQuoteRequests(db, 0, false, { status: 'accepted' })).length, 0);
    assert.equal((await db.query('SELECT stock FROM catalog_variant')).rows[0].stock, 2);
    await db.exec('SET ROLE anon');
    await assert.rejects(db.query('SELECT * FROM delivery_quote_request'), /permission denied/i);
  } finally {
    await db.close();
  }
});

test('allows only the latest private quote to be accepted and keeps a record of revisions', async () => {
  const db = await PGlite.create();
  try {
    await db.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
    for (const name of ['003_delivery_quote_requests.sql', '004_delivery_quote_offers.sql']) {
      await db.exec(await readFile(new URL('../database/migrations/' + name, import.meta.url), 'utf8'));
    }
    await db.query(`
      INSERT INTO delivery_quote_request
        (request_key, request_hash, reference, customer_name, phone, district, city, method, items, subtotal)
      VALUES ($1, $2, 'LCQ-TEST', 'Guest', '9800000000', 'Kaski', 'Pokhara', 'cargo', '[{"quantity":1}]', 1500)
    `, [randomUUID(), '0'.repeat(64)]);
    const terms = { fee: 500, method: 'air', timeframe: '2 business days', handoff: 'pickup', notes: 'Collect at cargo desk.' };
    const first = await createDeliveryOffer(db, 'LCQ-TEST', 0, terms, randomUUID());
    assert.equal((await readDeliveryOffer(db, first.token)).fee, 500);
    const second = await createDeliveryOffer(db, 'LCQ-TEST', 1, { ...terms, fee: 650 }, randomUUID());
    assert.match((await createDeliveryOffer(db, 'LCQ-TEST', 1, terms, randomUUID())).error, /changed/i);
    assert.equal(await readDeliveryOffer(db, first.token), null);
    assert.equal(await acceptDeliveryOffer(db, first.token), false);
    assert.equal(await readDeliveryOffer(db, 'f'.repeat(64)), null);
    assert.equal(await acceptDeliveryOffer(db, second.token), true);
    assert.equal(await acceptDeliveryOffer(db, second.token), true);
    assert.equal((await readDeliveryOffer(db, second.token)).accepted, true);
    assert.equal((await listQuoteRequests(db, 0, true, { status: 'accepted' }))[0].reference, 'LCQ-TEST');
    assert.equal((await listQuoteRequests(db, 0, true, { status: 'attention' })).length, 0);
    assert.match((await createDeliveryOffer(db, 'LCQ-TEST', 2, terms, randomUUID())).error, /accepted/i);
    assert.equal((await db.query('SELECT count(*)::int AS count FROM delivery_quote_offer')).rows[0].count, 2);
    await db.exec("UPDATE delivery_quote_request SET accepted_revision = NULL, accepted_at = NULL; UPDATE delivery_quote_offer SET expires_at = NOW() - interval '1 second';");
    assert.equal(await acceptDeliveryOffer(db, second.token), false);
    assert.equal((await listQuoteRequests(db, 0, true, { status: 'attention' }))[0].quote_status, 'expired');
    await db.exec('SET ROLE authenticated');
    await assert.rejects(db.query('SELECT token_hash FROM delivery_quote_offer'), /permission denied/i);
  } finally {
    await db.close();
  }
});
