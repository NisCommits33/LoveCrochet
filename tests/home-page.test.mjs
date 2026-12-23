import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { validateProductInput } from '../src/lib/admin-catalog-input.mjs';
import { saveAdminProduct } from '../src/lib/admin-catalog-repository.mjs';
import { products as previewProducts } from '../src/lib/catalog.mjs';
import { freeDeliveryMinimum, freeDeliveryRemaining, qualifiesForFreeDelivery } from '../src/lib/free-delivery.mjs';
import { buildHomeSections, colourNames, mostLovedSize, newPiecesLimit, readHomeSettingsInput } from '../src/lib/home-page.mjs';
import {
  homeSettingsAvailable, listNewsletterSignups, readHomeData, readHomeSettings, saveHomeSettings, saveNewsletterSignup,
} from '../src/lib/home-repository.mjs';
import { placeOrder, updateOrder } from '../src/lib/order-repository.mjs';
import { buildOrderEmail } from '../src/lib/order-email.mjs';

const form = (values) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) for (const item of [].concat(value)) data.append(key, item);
  return data;
};

test('free delivery starts at NPR 5,000 and reports what is left', () => {
  assert.equal(freeDeliveryMinimum, 5000);
  assert.equal(qualifiesForFreeDelivery(4999), false);
  assert.equal(qualifiesForFreeDelivery(5000), true);
  assert.equal(qualifiesForFreeDelivery(Number.NaN), false);
  assert.equal(freeDeliveryRemaining(3200), 1800);
  assert.equal(freeDeliveryRemaining(7000), 0);
  assert.equal(freeDeliveryRemaining(undefined), 5000);
});

test('studio home settings only accept published pieces and a complete seasonal section', () => {
  const published = ['ridge-hat', 'loop-market-bag', 'heirloom-bunny', 'petal-bookmark', 'ripple-sweater'];
  const ok = readHomeSettingsInput(form({ storySlug: 'ridge-hat', seasonEnabled: 'on', seasonTitle: ' Winter warmth ', seasonMessage: 'Soft hats', seasonSlugs: ['ridge-hat', 'ridge-hat', 'loop-market-bag'] }), published);
  assert.deepEqual(ok.settings, { storySlug: 'ridge-hat', season: { enabled: true, title: 'Winter warmth', message: 'Soft hats', slugs: ['ridge-hat', 'loop-market-bag'] } });
  assert.equal(readHomeSettingsInput(form({}), published).settings.storySlug, null);
  assert.ok(readHomeSettingsInput(form({ storySlug: 'draft-piece' }), published).error);
  assert.ok(readHomeSettingsInput(form({ seasonEnabled: 'on', seasonSlugs: 'ridge-hat' }), published).error, 'needs a title');
  assert.ok(readHomeSettingsInput(form({ seasonEnabled: 'on', seasonTitle: 'Tihar' }), published).error, 'needs a piece');
  assert.ok(readHomeSettingsInput(form({ seasonSlugs: published }), published).error, 'at most four pieces');
  assert.ok(readHomeSettingsInput(form({ seasonTitle: 'x'.repeat(81) }), published).error);
  // A section that is switched off can be saved half finished.
  assert.equal(readHomeSettingsInput(form({ seasonTitle: 'Tihar' }), published).settings.season.enabled, false);
});

test('home sections hide what has nothing honest to show', () => {
  const now = Date.parse('2026-12-23T00:00:00Z');
  const sections = buildHomeSections(previewProducts, {
    newest: [
      { slug: 'ridge-hat', createdAt: '2026-12-20T00:00:00Z' },
      { slug: 'gone-piece', createdAt: '2026-12-19T00:00:00Z' },
      { slug: 'loop-market-bag', createdAt: '2026-10-01T00:00:00Z' },
    ],
    bestSellers: ['heirloom-bunny', 'ridge-hat', 'gone-piece'],
    secondPhotos: { 'ridge-hat': '/photos/ridge-hat/x' },
    settings: { storySlug: 'gone-piece', season: { enabled: false, title: 'Tihar', message: '', slugs: ['ridge-hat'] } },
  }, { now });
  assert.deepEqual(sections.newPieces.map(({ product, isNew }) => [product.slug, isNew]), [['ridge-hat', true], ['loop-market-bag', false]]);
  assert.equal(sections.newPieces[0].secondImage, '/photos/ridge-hat/x');
  assert.equal(sections.justFinished.slug, 'ridge-hat');
  assert.deepEqual(sections.mostLoved, [], 'fewer than four sold pieces stays hidden');
  assert.equal(sections.story, null, 'an unpublished story piece is not shown');
  assert.equal(sections.season, null, 'a switched-off season is not shown');
  assert.equal(sections.counts.hats, 1);

  const busy = buildHomeSections(previewProducts, {
    bestSellers: ['heirloom-bunny', 'ridge-hat', 'loop-market-bag', 'petal-bookmark', 'ripple-sweater'],
    settings: { storySlug: 'ripple-sweater', season: { enabled: true, title: 'Tihar', message: 'Gifts', slugs: ['ridge-hat'] } },
  }, { now });
  assert.equal(busy.mostLoved.length, mostLovedSize);
  assert.equal(busy.story.slug, 'ripple-sweater');
  assert.deepEqual(busy.season.products.map((product) => product.slug), ['ridge-hat']);
  assert.ok(busy.newPieces.length <= newPiecesLimit);
  assert.equal(busy.newPieces.some((piece) => piece.isNew), false, 'without dates nothing is labelled new');
  assert.deepEqual(colourNames(previewProducts.find((product) => product.slug === 'ripple-sweater')), ['Oat', 'Plum']);
});

test('the order email shows free delivery as soon as the order is placed', () => {
  const order = { reference: 'LCO-1', items: [], subtotal: 6000, discount: 0, payment_method: 'cod', city: 'Kathmandu', district: 'Kathmandu', method: 'cargo' };
  const free = buildOrderEmail('received', { ...order, delivery_fee: 0 });
  assert.match(free.text, /Delivery fee: Free/);
  assert.match(free.text, /Total: NPR 6,000/);
  assert.match(buildOrderEmail('received', { ...order, delivery_fee: null }).text, /Confirmed by the studio/);
});

async function database(t) {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
  for (const file of ['001_catalog.sql', '007_orders.sql', '009_member_accounts.sql', '014_home_page.sql']) {
    await db.exec(await readFile(new URL('../database/migrations/' + file, import.meta.url), 'utf8'));
  }
  for (const [slug, name, price] of [['ridge-hat', 'Ridge Hat', 3000], ['loop-bag', 'Loop Bag', 1500]]) {
    await saveAdminProduct(db, validateProductInput({
      slug, name, category: 'hats', description: 'Handmade', material: '', care: '',
      coverUrl: 'https://example.com/' + slug + '.webp', coverAlt: name, saleType: 'ready',
      variants: [{ colorName: 'Oat', size: 'Adult', price: String(price), stock: '9' }],
    }, 'published'));
  }
  const { rows } = await db.query('SELECT id, product_slug FROM catalog_variant');
  return { db, variants: Object.fromEntries(rows.map((row) => [row.product_slug, row.id])) };
}

const order = (key, lines) => ({
  requestKey: key, contact: { name: 'Asha', phone: '9800000000', email: '' },
  destination: { district: 'Kathmandu', city: 'Kathmandu', method: 'cargo' }, lines, payment: 'cod',
});
const fee = async (db, reference) => (await db.query('SELECT delivery_fee FROM public.customer_order WHERE reference = $1', [reference])).rows[0].delivery_fee;

test('orders of NPR 5,000 or more are recorded with free delivery, smaller ones wait for a fee', async (t) => {
  const { db, variants } = await database(t);
  const big = await placeOrder(db, order('11111111-1111-4111-8111-111111111111', [{ variantId: variants['ridge-hat'], quantity: 2, price: 3000 }]));
  assert.equal(big.freeDelivery, true);
  assert.equal(await fee(db, big.reference), 0);
  const retry = await placeOrder(db, order('11111111-1111-4111-8111-111111111111', [{ variantId: variants['ridge-hat'], quantity: 2, price: 3000 }]));
  assert.equal(retry.freeDelivery, true, 'a repeated submission reports the same free delivery');

  const small = await placeOrder(db, order('22222222-2222-4222-8222-222222222222', [{ variantId: variants['loop-bag'], quantity: 1, price: 1500 }]));
  assert.equal(small.freeDelivery, false);
  assert.equal(await fee(db, small.reference), null);
});

test('home data lists newest pieces, best sellers without cancelled orders, settings and sign-ups', async (t) => {
  const { db, variants } = await database(t);
  assert.equal(await homeSettingsAvailable(db), true);
  await db.query("UPDATE catalog_product SET created_at = now() - interval '2 days' WHERE slug = 'ridge-hat'");
  const sold = await placeOrder(db, order('33333333-3333-4333-8333-333333333333', [{ variantId: variants['ridge-hat'], quantity: 1, price: 3000 }]));
  await placeOrder(db, order('44444444-4444-4444-8444-444444444444', [{ variantId: variants['loop-bag'], quantity: 3, price: 1500 }]));
  const cancelled = await placeOrder(db, order('55555555-5555-4555-8555-555555555555', [{ variantId: variants['ridge-hat'], quantity: 5, price: 3000 }]));
  await updateOrder(db, cancelled.reference, { fee: null, status: 'cancelled' });
  assert.ok(sold.reference);

  const data = await readHomeData(db, { newestLimit: 8, bestSellerLimit: 12 });
  assert.deepEqual(data.newest.map((entry) => entry.slug), ['loop-bag', 'ridge-hat']);
  assert.deepEqual(data.bestSellers, ['loop-bag', 'ridge-hat']);
  assert.deepEqual(data.secondPhotos, {}, 'no gallery table yet, so no hover photos');
  assert.deepEqual(data.settings, { storySlug: null, season: { enabled: false, title: '', message: '', slugs: [] } });

  const settings = { storySlug: 'ridge-hat', season: { enabled: true, title: 'Winter warmth', message: 'Hats', slugs: ['ridge-hat', 'loop-bag'] } };
  await saveHomeSettings(db, settings, null);
  assert.deepEqual(await readHomeSettings(db), settings);
  await assert.rejects(db.query("UPDATE public.home_setting SET season_title = '' WHERE id"), /home_setting_season/);

  await saveNewsletterSignup(db, 'Asha@Example.com');
  await saveNewsletterSignup(db, 'asha@example.com');
  assert.deepEqual((await listNewsletterSignups(db)).map((row) => row.email), ['asha@example.com']);
  await db.exec('SET ROLE anon');
  await assert.rejects(db.query('SELECT * FROM public.newsletter_signup'), /permission denied/);
  await db.exec('RESET ROLE');
});

test('descriptions keep paragraphs, bullets and bold words without letting HTML through', async () => {
  const { parseRichText, plainText, firstParagraph } = await import('../src/lib/rich-text.mjs');
  const text = 'Plum & Slate tote.\n\nSlouchy and roomy.\nFits a laptop.\n\n- Cotton yarn\n• Lined inside\n\n**Handmade.** <b>So you.</b> **unclosed';
  assert.deepEqual(parseRichText(text), [
    { type: 'p', lines: [[{ text: 'Plum & Slate tote.' }]] },
    { type: 'p', lines: [[{ text: 'Slouchy and roomy.' }], [{ text: 'Fits a laptop.' }]] },
    { type: 'ul', items: [[{ text: 'Cotton yarn' }], [{ text: 'Lined inside' }]] },
    { type: 'p', lines: [[{ text: 'Handmade.', bold: true }, { text: ' <b>So you.</b> **unclosed' }]] },
  ]);
  assert.equal(plainText('**Soft** tote\n\n- Cotton'), 'Soft tote Cotton');
  assert.equal(firstParagraph('One line.\n\nMore.'), 'One line.');
  assert.deepEqual(parseRichText('  '), []);
});

test('order emails promise a delivery date message for made-to-order pieces', () => {
  const order = { reference: 'LCO-2', subtotal: 3000, discount: 0, payment_method: 'cod', city: 'Kathmandu', district: 'Kathmandu', method: 'cargo', delivery_fee: null };
  const made = buildOrderEmail('received', { ...order, items: [{ productName: 'Tote', colorName: 'Plum', size: 'One size', quantity: 1, price: 3000, madeToOrder: true }] });
  assert.match(made.text, /message you with the expected delivery date/);
  const ready = buildOrderEmail('received', { ...order, items: [{ productName: 'Hat', colorName: 'Oat', size: 'Adult', quantity: 1, price: 3000 }] });
  assert.doesNotMatch(ready.text, /expected delivery date/);
});

test('the New label lasts 30 days from when a piece is added', async () => {
  const { isNewPiece } = await import('../src/lib/home-page.mjs');
  const now = Date.parse('2026-12-23T00:00:00Z');
  assert.equal(isNewPiece('2026-12-01T00:00:00Z', now), true);
  assert.equal(isNewPiece('2026-11-20T00:00:00Z', now), false);
  assert.equal(isNewPiece(null, now), false);
  assert.equal(isNewPiece('2027-01-01T00:00:00Z', now), false, 'a date in the future is not trusted');
});
