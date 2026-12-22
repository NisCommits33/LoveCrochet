import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { validateProductInput } from '../src/lib/admin-catalog-input.mjs';
import { saveAdminProduct } from '../src/lib/admin-catalog-repository.mjs';
import { computeMemberDiscount, readDiscountInput } from '../src/lib/member-discount.mjs';
import { hasUsedMemberDiscount, readMemberOrder, saveDiscountSettings } from '../src/lib/member-discount-repository.mjs';
import { listOrders, placeOrder, updateOrder } from '../src/lib/order-repository.mjs';
import { safeNext } from '../src/lib/customer-auth-input.mjs';

test('discount maths rounds down, respects the minimum and never exceeds the subtotal', () => {
  const percent = { enabled: true, kind: 'percent', value: 10, min_subtotal: 0 };
  assert.equal(computeMemberDiscount(percent, 1999), 199);
  assert.equal(computeMemberDiscount({ ...percent, min_subtotal: 2000 }, 1999), 0);
  assert.equal(computeMemberDiscount({ enabled: true, kind: 'amount', value: 500, min_subtotal: 0 }, 300), 300);
  assert.equal(computeMemberDiscount({ ...percent, enabled: false }, 5000), 0);
  assert.equal(computeMemberDiscount(null, 5000), 0);
});

test('admin discount input is validated', () => {
  const form = (values) => Object.entries(values).reduce((data, [key, value]) => (data.set(key, value), data), new FormData());
  assert.equal(readDiscountInput(form({ kind: 'percent', value: '15', minimum: '1000', enabled: 'on' })).settings.enabled, true);
  assert.ok(readDiscountInput(form({ kind: 'percent', value: '95' })).error);
  assert.ok(readDiscountInput(form({ kind: 'other', value: '5' })).error);
  assert.ok(readDiscountInput(form({ kind: 'amount', value: '0' })).error);
  assert.equal(readDiscountInput(form({ kind: 'amount', value: '200' })).settings.enabled, false);
});

test('safeNext only allows paths on this site', () => {
  assert.equal(safeNext('/checkout'), '/checkout');
  assert.equal(safeNext('//evil.example'), '/account');
  assert.equal(safeNext('https://evil.example'), '/account');
  assert.equal(safeNext('/\\evil'), '/account');
  assert.equal(safeNext(undefined), '/account');
});

async function database(t) {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
  for (const file of ['001_catalog.sql', '007_orders.sql', '009_member_accounts.sql']) {
    await db.exec(await readFile(new URL('../database/migrations/' + file, import.meta.url), 'utf8'));
  }
  await saveAdminProduct(db, validateProductInput({
    slug: 'ridge-hat', name: 'Ridge Hat', category: 'hats', description: 'A hat', material: '', care: '',
    coverUrl: 'https://example.com/hat.webp', coverAlt: 'Hat', saleType: 'ready',
    variants: [{ colorName: 'Oat', size: 'Adult', price: '1000', stock: '9' }],
  }, 'published'));
  await saveDiscountSettings(db, { enabled: true, kind: 'percent', value: 10, min_subtotal: 0 }, null);
  const { rows: [variant] } = await db.query('SELECT id FROM catalog_variant');
  return { db, variantId: variant.id };
}

const user = '5d3c8f0e-0000-4000-8000-000000000001';
const order = (variantId, key, userId = user) => ({
  requestKey: key, contact: { name: 'Asha', phone: '9800000000', email: '' },
  destination: { district: 'Kathmandu', city: 'Kathmandu', method: 'cargo' },
  lines: [{ variantId, quantity: 2, price: 1000 }], payment: 'cod', userId,
});
const keys = ['a1111111-1111-4111-8111-111111111111', 'b2222222-2222-4222-8222-222222222222', 'c3333333-3333-4333-8333-333333333333'];

test('only the first order of an account is discounted, and a cancelled one gives it back', async (t) => {
  const { db, variantId } = await database(t);
  const first = await placeOrder(db, order(variantId, keys[0]));
  assert.equal(first.discount, 200);
  assert.equal(await hasUsedMemberDiscount(db, user), true);
  const second = await placeOrder(db, order(variantId, keys[1]));
  assert.equal(second.discount, 0);
  await updateOrder(db, first.reference, { fee: null, status: 'cancelled' });
  assert.equal(await hasUsedMemberDiscount(db, user), false);
  assert.equal((await placeOrder(db, order(variantId, keys[2]))).discount, 200);
  const stored = await listOrders(db);
  assert.deepEqual(stored.map((row) => row.discount).sort(), [0, 200, 200]);
});

test('guests are never discounted and browser roles cannot read orders or settings', async (t) => {
  const { db, variantId } = await database(t);
  assert.equal((await placeOrder(db, order(variantId, keys[0], null))).discount, 0);
  await db.exec('SET ROLE anon');
  await assert.rejects(db.query('SELECT * FROM public.member_discount'), /permission denied/);
  await assert.rejects(db.query('SELECT user_id FROM public.customer_order'), /permission denied/);
});

test('orders still work before the accounts migration is applied', async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
  for (const file of ['001_catalog.sql', '007_orders.sql']) {
    await db.exec(await readFile(new URL('../database/migrations/' + file, import.meta.url), 'utf8'));
  }
  await saveAdminProduct(db, validateProductInput({
    slug: 'ridge-hat', name: 'Ridge Hat', category: 'hats', description: 'A hat', material: '', care: '',
    coverUrl: 'https://example.com/hat.webp', coverAlt: 'Hat', saleType: 'ready',
    variants: [{ colorName: 'Oat', size: 'Adult', price: '1000', stock: '9' }],
  }, 'published'));
  const { rows: [variant] } = await db.query('SELECT id FROM catalog_variant');
  const result = await placeOrder(db, order(variant.id, keys[0]));
  assert.equal(result.discount, 0);
  assert.equal((await listOrders(db))[0].discount, 0);
});

test('a shopper can open their own order details, and only their own', async (t) => {
  const { db, variantId } = await database(t);
  const { reference } = await placeOrder(db, order(variantId, keys[0]));
  const mine = await readMemberOrder(db, user, reference);
  assert.equal(mine.reference, reference);
  assert.equal(mine.items[0].productName, 'Ridge Hat');
  assert.equal(mine.items[0].quantity, 2);
  assert.equal(mine.discount, 200);
  assert.equal(mine.city, 'Kathmandu');
  assert.equal(mine.address, null);
  assert.equal(await readMemberOrder(db, '5d3c8f0e-0000-4000-8000-000000000002', reference), null, 'another account sees nothing');
  const guest = await placeOrder(db, order(variantId, keys[1], null));
  assert.equal(await readMemberOrder(db, user, guest.reference), null, 'guest orders are not attached to an account');
});
