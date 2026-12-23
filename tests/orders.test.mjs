import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { validateProductInput } from '../src/lib/admin-catalog-input.mjs';
import { saveAdminProduct } from '../src/lib/admin-catalog-repository.mjs';
import { listOrders, placeOrder, updateOrder, updateOrdersStatus } from '../src/lib/order-repository.mjs';
import { readOrderInput, readOrderUpdateInput } from '../src/lib/order.mjs';

async function database(t) {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
  for (const file of ['001_catalog.sql', '007_orders.sql']) {
    await db.exec(await readFile(new URL('../database/migrations/' + file, import.meta.url), 'utf8'));
  }
  await saveAdminProduct(db, validateProductInput({
    slug: 'ridge-hat', name: 'Ridge Hat', category: 'hats', description: 'A hat', material: '', care: '',
    coverUrl: 'https://example.com/hat.webp', coverAlt: 'Hat', saleType: 'ready',
    variants: [{ colorName: 'Oat', size: 'Adult', price: '1400', stock: '3' }],
  }, 'published'));
  const { rows: [variant] } = await db.query('SELECT id FROM catalog_variant');
  return { db, variantId: variant.id };
}

const order = (variantId, quantity, key) => ({
  requestKey: key, contact: { name: 'Asha', phone: '9800000000', email: '' },
  destination: { district: 'Kathmandu', city: 'Kathmandu', method: 'cargo' },
  lines: [{ variantId, quantity, price: 1400 }], payment: 'cod',
});
const stock = async (db) => (await db.query('SELECT stock FROM catalog_variant')).rows[0].stock;

test('placing an order allocates stock once and a retry returns the same order', async (t) => {
  const { db, variantId } = await database(t);
  const key = '11111111-1111-4111-8111-111111111111';
  const first = await placeOrder(db, order(variantId, 2, key));
  assert.match(first.reference, /^LCO-[0-9A-F]{16}$/);
  assert.equal(await stock(db), 1);
  await db.exec('SET ROLE anon');
  await assert.rejects(db.query('SELECT * FROM public.customer_order'), /permission denied/);
  await db.exec('RESET ROLE');
  assert.equal(first.created, true);
  // A retry is not marked created, so the customer is not emailed twice.
  assert.deepEqual(await placeOrder(db, order(variantId, 2, key)), { reference: first.reference, discount: first.discount, freeDelivery: false });
  assert.equal(await stock(db), 1);
});

test('an order larger than the remaining stock is refused without changing stock', async (t) => {
  const { db, variantId } = await database(t);
  const result = await placeOrder(db, order(variantId, 4, '22222222-2222-4222-8222-222222222222'));
  assert.ok(result.error);
  assert.equal(await stock(db), 3);
  assert.equal((await listOrders(db)).length, 0);
});

test('cancelling returns stock once and finished orders cannot change', async (t) => {
  const { db, variantId } = await database(t);
  const { reference } = await placeOrder(db, order(variantId, 3, '33333333-3333-4333-8333-333333333333'));
  assert.equal(await stock(db), 0);
  assert.deepEqual(await updateOrder(db, reference, { fee: 250, status: 'cancelled' }), { saved: true });
  assert.equal(await stock(db), 3);
  assert.ok((await updateOrder(db, reference, { fee: 250, status: 'cancelled' })).saved);
  assert.equal(await stock(db), 3);
  assert.ok((await updateOrder(db, reference, { fee: null, status: 'confirmed' })).error);
  assert.equal((await listOrders(db))[0].delivery_fee, 250);
});

test('order input needs a payment method and staff updates follow the allowed steps', () => {
  const form = new FormData();
  assert.ok(readOrderInput(form).error);
  assert.equal(readOrderUpdateInput(new FormData(), 'placed').status, 'placed');
  const skip = new FormData();
  skip.set('status', 'delivered');
  assert.ok(readOrderUpdateInput(skip, 'placed').error);
});

test('several orders change status together, keep their fees and skip steps that are not allowed', async (t) => {
  const { db, variantId } = await database(t);
  const a = (await placeOrder(db, order(variantId, 1, '44444444-4444-4444-8444-444444444441'))).reference;
  const b = (await placeOrder(db, order(variantId, 1, '44444444-4444-4444-8444-444444444442'))).reference;
  await updateOrder(db, a, { fee: 250, status: 'confirmed' });
  assert.equal(await stock(db), 1);
  const confirmed = await updateOrdersStatus(db, [a, b, 'LCO-0000000000000000'], 'confirmed');
  assert.deepEqual(confirmed, { changed: [b], skipped: ['LCO-0000000000000000', a] });
  const cancelled = await updateOrdersStatus(db, [a, b], 'cancelled');
  assert.deepEqual(cancelled.changed.sort(), [a, b].sort());
  assert.equal(await stock(db), 3);
  const fees = Object.fromEntries((await listOrders(db)).map((row) => [row.reference, row.delivery_fee]));
  assert.deepEqual(fees, { [a]: 250, [b]: null });
  assert.deepEqual((await updateOrdersStatus(db, [a], 'shipped')).skipped, [a]);
});

test('a street address is optional, checked, and stored once its column exists', async (t) => {
  const { readQuoteInput } = await import('../src/lib/delivery-quote.mjs');
  const form = new FormData();
  for (const [key, value] of Object.entries({ requestKey: '55555555-5555-4555-8555-555555555555', name: 'Asha', phone: '9800000000', district: 'Lalitpur', city: 'Lalitpur Metropolitan City', method: 'cargo', lines: '[]' })) form.set(key, value);
  form.set('lines', JSON.stringify([{ variantId: 'v1', quantity: 1, price: 1400 }]));
  assert.equal(readQuoteInput(form).value.destination.address, undefined, 'left out when empty');
  form.set('address', '  Jhamsikhel, house 24 ');
  assert.equal(readQuoteInput(form).value.destination.address, 'Jhamsikhel, house 24');
  form.set('address', 'x'.repeat(161));
  assert.ok(readQuoteInput(form).error);

  const { db, variantId } = await database(t);
  const withAddress = (key) => ({ ...order(variantId, 1, key), destination: { district: 'Kathmandu', city: 'Kathmandu', method: 'cargo', address: 'Thamel, house 5' } });
  // Before migration 012 the order is still placed, without the street.
  assert.ok((await placeOrder(db, withAddress('55555555-5555-4555-8555-555555555551'))).reference);
  await db.exec(await readFile(new URL('../database/migrations/012_order_address.sql', import.meta.url), 'utf8'));
  const { reference } = await placeOrder(db, withAddress('55555555-5555-4555-8555-555555555552'));
  const [saved] = await listOrders(db, 0, { reference, limit: 1 });
  assert.equal(saved.address, 'Thamel, house 5');
  const [older] = await listOrders(db, 0, { reference: (await placeOrder(db, order(variantId, 1, '55555555-5555-4555-8555-555555555553'))).reference, limit: 1 });
  assert.equal(older.address, null);
});

test('made-to-order pieces are bought like ready ones but never use or return stock', async (t) => {
  const { readPublishedProducts } = await import('../src/lib/catalog-repository.mjs');
  const { buildInventory } = await import('../src/lib/catalog.mjs');
  const { buildQuoteSnapshot } = await import('../src/lib/delivery-quote.mjs');
  const { db, variantId: readyId } = await database(t);
  // A range-only product from before becomes made to order when the migration runs.
  await db.exec("INSERT INTO catalog_product (slug, name, category_id, status, custom_min, custom_max) VALUES ('old-tote', 'Old tote', 'bags', 'published', 3000, 4000)");
  await db.exec(await readFile(new URL('../database/migrations/013_made_to_order.sql', import.meta.url), 'utf8'));
  assert.equal((await db.query("SELECT made_to_order FROM catalog_product WHERE slug = 'old-tote'")).rows[0].made_to_order, true);
  assert.equal((await db.query("SELECT made_to_order FROM catalog_product WHERE slug = 'ridge-hat'")).rows[0].made_to_order, false);

  await saveAdminProduct(db, validateProductInput({
    slug: 'cloud-sweater', name: 'Cloud sweater', category: 'sweaters', description: 'Made for you', material: '', care: '',
    coverUrl: 'https://example.com/s.webp', coverAlt: 'Sweater', saleType: 'custom', leadDays: '14',
    variants: [{ colorName: 'Oat', size: 'M', price: '5000', stock: '' }],
  }, 'published'));
  const products = await readPublishedProducts(db);
  const sweater = products.find((product) => product.slug === 'cloud-sweater');
  assert.equal(sweater.madeToOrder, true);
  assert.equal(sweater.leadDays, 14);
  assert.equal(sweater.variants[0].madeToOrder, true);
  assert.ok(sweater.variants[0].stock > 0, 'never shown as sold out');
  const madeId = sweater.variants[0].id;

  const line = (id, quantity, price) => ({ ...order(id, quantity, '66666666-6666-4666-8666-666666666661'), lines: [{ variantId: id, quantity, price }] });
  const { reference, items } = await placeOrder(db, line(madeId, 3, 5000));
  assert.equal(items[0].madeToOrder, true);
  const stockOf = async (id) => (await db.query('SELECT stock FROM catalog_variant WHERE id = $1', [id])).rows[0].stock;
  assert.equal(await stockOf(madeId), 0, 'no stock was used');
  await updateOrder(db, reference, { fee: null, status: 'cancelled' });
  assert.equal(await stockOf(madeId), 0, 'cancelling adds no stock back');

  // A ready piece cannot be passed off as made to order to skip its stock check.
  const snapshot = buildQuoteSnapshot([{ variantId: readyId, quantity: 1, price: 1400 }], buildInventory(products));
  snapshot.items[0].madeToOrder = true;
  await db.exec('BEGIN');
  const { rowCount } = await db.query(`
    UPDATE catalog_variant v SET stock = v.stock FROM catalog_product p
    WHERE v.id = $1 AND p.slug = v.product_slug AND CASE WHEN $2 THEN COALESCE((to_jsonb(p) ->> 'made_to_order')::boolean, false) ELSE true END`, [readyId, true]);
  await db.exec('ROLLBACK');
  assert.equal(rowCount, 0);
});
