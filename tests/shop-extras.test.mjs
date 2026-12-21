import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { validateProductInput } from '../src/lib/admin-catalog-input.mjs';
import { readAdminProduct, saveAdminProduct } from '../src/lib/admin-catalog-repository.mjs';
import { readPublishedProducts } from '../src/lib/catalog-repository.mjs';
import { buildOrderEmail } from '../src/lib/order-email.mjs';
import { listOrders, placeOrder } from '../src/lib/order-repository.mjs';
import { readOrderInput } from '../src/lib/order.mjs';
import { buildRestockEmail, sendRestockEmails } from '../src/lib/restock-email.mjs';
import { saveRestockRequest } from '../src/lib/restock-repository.mjs';

const product = {
  slug: 'ridge-hat', name: 'Ridge Hat', category: 'hats', description: 'A hat', material: '', care: '',
  coverUrl: 'https://example.com/hat.webp', coverAlt: 'Hat', saleType: 'ready',
  makingHours: '14', makingStory: 'Ribbed by hand.',
  variants: [{ colorName: 'Oat', size: 'Adult', price: '1400', stock: '0' }, { colorName: 'Plum', size: 'Adult', price: '1400', stock: '3' }],
};

async function database(t, { extras = true } = {}) {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
  for (const file of ['001_catalog.sql', '007_orders.sql', '009_member_accounts.sql', ...(extras ? ['010_shop_extras.sql'] : [])]) {
    await db.exec(await readFile(new URL('../database/migrations/' + file, import.meta.url), 'utf8'));
  }
  await saveAdminProduct(db, validateProductInput(product, 'published'));
  const { rows } = await db.query('SELECT id FROM catalog_variant ORDER BY color_name');
  return { db, oat: rows[0].id, plum: rows[1].id };
}

function checkout(changes = {}) {
  const form = new FormData();
  const fields = {
    requestKey: '11111111-1111-4111-8111-111111111111', name: 'Asha', phone: '9800000000', email: '',
    district: 'Kaski', city: 'Pokhara', method: 'cargo', payment: 'cod',
    lines: JSON.stringify([{ variantId: 'x', quantity: 1, price: 1400 }]), ...changes,
  };
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  return readOrderInput(form);
}

test('gift details are optional, checked, and never leave the receiver to pay', () => {
  assert.equal('gift' in checkout({ giftNote: 'ignored' }).value, false);
  assert.deepEqual(checkout({ gift: '1', giftNote: ' Happy birthday ', giftWrap: '1' }).value.gift,
    { note: 'Happy birthday', wrap: true, recipient: null });
  const other = { gift: '1', giftRecipient: '1', recipientName: 'Sita', recipientPhone: '९८११११११११' };
  assert.match(checkout(other).error, /transfer/);
  assert.deepEqual(checkout({ ...other, payment: 'transfer' }).value.gift.recipient, { name: 'Sita', phone: '9811111111' });
  assert.match(checkout({ ...other, payment: 'transfer', recipientPhone: '12' }).error, /phone/);
  assert.match(checkout({ gift: '1', giftNote: 'a'.repeat(301) }).error, /300/);
});

test('a gift order keeps its details for staff and in the email', async (t) => {
  const { db, plum } = await database(t);
  const gift = { note: 'For <you>', wrap: true, recipient: { name: 'Sita', phone: '9811111111' } };
  const input = {
    requestKey: '22222222-2222-4222-8222-222222222222', contact: { name: 'Asha', phone: '9800000000', email: '' },
    destination: { district: 'Kaski', city: 'Pokhara', method: 'cargo' }, lines: [{ variantId: plum, quantity: 1, price: 1400 }],
    payment: 'transfer', gift,
  };
  const placed = await placeOrder(db, input);
  assert.equal(placed.created, true);
  const [order] = await listOrders(db);
  assert.deepEqual(order.gift, gift);
  assert.equal((await placeOrder(db, input)).reference, placed.reference);
  const email = buildOrderEmail('received', order);
  assert.match(email.text, /For: Sita, 9811111111\nGift wrapping: Yes\nNote: For <you>/);
  assert.match(email.html, /For &lt;you&gt;/);
});

test('before the migration, stories stay empty and gift orders are refused without taking stock', async (t) => {
  const { db, plum } = await database(t, { extras: false });
  const [listed] = await readPublishedProducts(db);
  assert.deepEqual([listed.makingHours, listed.makingStory], [null, '']);
  const input = {
    requestKey: '33333333-3333-4333-8333-333333333333', contact: { name: 'Asha', phone: '9800000000', email: '' },
    destination: { district: 'Kaski', city: 'Pokhara', method: 'cargo' }, lines: [{ variantId: plum, quantity: 1, price: 1400 }], payment: 'cod',
  };
  assert.match((await placeOrder(db, { ...input, gift: { note: '', wrap: true, recipient: null } })).error, /Gift options/);
  assert.equal((await readPublishedProducts(db))[0].variants.find(({ id }) => id === plum).stock, 3);
  assert.equal((await placeOrder(db, input)).created, true);
  assert.equal((await listOrders(db))[0].gift, null);
  assert.equal(await sendRestockEmails(db, async () => assert.fail('nothing to send'), true), 0);
});

test('making stories are saved, shown and checked', async (t) => {
  const { db } = await database(t);
  const [listed] = await readPublishedProducts(db);
  assert.deepEqual([listed.makingHours, listed.makingStory], [14, 'Ribbed by hand.']);
  await saveAdminProduct(db, validateProductInput({ ...product, makingHours: '', makingStory: '' }, 'published'), 'ridge-hat');
  assert.equal((await readAdminProduct(db, 'ridge-hat')).makingHours, null);
  assert.throws(() => validateProductInput({ ...product, makingHours: '2001' }, 'draft'), /1 to 2000/);
  assert.throws(() => validateProductInput({ ...product, makingStory: 'a'.repeat(1501) }, 'draft'), /1500/);
});

test('a restock request is stored once, private, and only for sold-out listed options', async (t) => {
  const { db, oat, plum } = await database(t);
  assert.deepEqual(await saveRestockRequest(db, oat, 'Asha@Example.com'), { saved: true });
  assert.deepEqual(await saveRestockRequest(db, oat, 'asha@example.com'), { saved: true });
  assert.equal((await db.query('SELECT * FROM restock_request')).rows.length, 1);
  assert.match((await saveRestockRequest(db, plum, 'asha@example.com')).error, /back in stock/);
  assert.match((await saveRestockRequest(db, 'missing', 'asha@example.com')).error, /no longer listed/);
  await db.exec('SET ROLE anon');
  await assert.rejects(db.query('SELECT * FROM public.restock_request'), /permission denied/);
  await db.exec('RESET ROLE');
});

test('restocking emails each person once, and a failed send is kept for later', async (t) => {
  const { db, oat } = await database(t);
  await saveRestockRequest(db, oat, 'asha@example.com');
  await saveRestockRequest(db, oat, 'refused@example.com');
  await saveRestockRequest(db, oat, 'sita@example.com');
  const sent = [];
  const send = async (mail) => {
    if (mail.to.startsWith('refused')) throw Object.assign(new Error('refused'), { response: '550 5.1.1 No such user' });
    sent.push(mail.to);
  };
  assert.equal(await sendRestockEmails(db, send, true), 0);
  await db.query('UPDATE catalog_variant SET stock = 2 WHERE id = $1', [oat]);
  assert.equal(await sendRestockEmails(db, send, false), 0);
  assert.equal(await sendRestockEmails(db, async () => { throw new Error('offline'); }, true), 0);
  assert.equal((await db.query('SELECT * FROM restock_request')).rows.length, 3);
  assert.equal(await sendRestockEmails(db, send, true), 2);
  assert.deepEqual(sent, ['asha@example.com', 'sita@example.com']);
  assert.equal(await sendRestockEmails(db, send, true), 0);
  assert.equal((await db.query('SELECT * FROM restock_request')).rows.length, 0);
  assert.match(buildRestockEmail({ slug: 'ridge-hat', name: '<b>', color_name: 'Oat', size_name: 'Adult', price: 1400 }).html, /&lt;b&gt;/);
});
