import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { validateProductInput, isAllowedAdmin } from '../src/lib/admin-catalog-input.mjs';
import { listAdminProducts, readAdminProduct, saveAdminProduct } from '../src/lib/admin-catalog-repository.mjs';
import { readPublishedProducts } from '../src/lib/catalog-repository.mjs';

const input = {
  slug: 'ridge-hat', name: 'Ridge Hat', category: 'hats',
  description: 'A handmade hat', material: 'Wool blend', care: 'Dry flat',
  coverUrl: 'https://example.com/hat.webp', coverAlt: 'Oat crochet hat',
  customMin: '1200', customMax: '2500',
  variants: [{ colorName: 'Oat', size: 'Adult', price: '1400', stock: '3' }],
};

test('admin allowlist matches the verified user ID and fails closed', () => {
  assert.equal(isAllowedAdmin('owner', 'staff, owner'), true);
  assert.equal(isAllowedAdmin('unknown', 'staff, owner'), false);
  assert.equal(isAllowedAdmin('owner', ''), false);
  assert.equal(isAllowedAdmin(null, 'owner'), false);
});

test('validates prices, stock, option uniqueness and cover image URLs on the server', () => {
  assert.equal(validateProductInput(input, 'published').variants[0].price, 1400);
  assert.throws(() => validateProductInput({ ...input, coverUrl: 'javascript:alert(1)' }, 'published'), /HTTPS/);
  assert.throws(() => validateProductInput({ ...input, variants: [{ ...input.variants[0], stock: '-1' }] }, 'draft'), /stock/i);
  assert.throws(() => validateProductInput({ ...input, variants: [...input.variants, { ...input.variants[0], colorName: 'oat' }] }, 'draft'), /Duplicate/);
  assert.throws(() => validateProductInput({ ...input, coverUrl: '', coverAlt: '' }, 'published'), /cover photo/i);
});

test('a product is either ready to ship or made to order', () => {
  const ready = validateProductInput({ ...input, saleType: 'ready' }, 'published');
  assert.equal(ready.customMin, null);
  assert.equal(ready.variants.length, 1);
  assert.equal(ready.madeToOrder, false);
  // Made to order keeps its options and prices, but never counts stock, and price ranges are dropped.
  const custom = validateProductInput({ ...input, saleType: 'custom', leadDays: '14', variants: [{ ...input.variants[0], stock: '' }] }, 'published');
  assert.equal(custom.madeToOrder, true);
  assert.equal(custom.variants.length, 1);
  assert.equal(custom.variants[0].stock, 0);
  assert.equal(custom.leadDays, 14);
  assert.equal(custom.customMax, null);
  assert.equal(validateProductInput({ ...input, saleType: 'ready', leadDays: '14' }, 'published').leadDays, null);
  assert.throws(() => validateProductInput({ ...input, saleType: 'custom', leadDays: '500' }, 'draft'), /Days to make/);
  assert.throws(() => validateProductInput({ ...input, saleType: 'ready', variants: [] }, 'published'), /colour and size/);
  assert.throws(() => validateProductInput({ ...input, saleType: 'custom', variants: [] }, 'published'), /colour and size/);
  assert.throws(() => validateProductInput({ ...input, saleType: 'both' }, 'draft'), /ready to ship or made to order/);
});

test('creates private drafts, publishes edits, retains variant identity and unpublishes', async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(await readFile(new URL('../database/migrations/001_catalog.sql', import.meta.url), 'utf8'));
  await saveAdminProduct(db, validateProductInput(input, 'draft'));
  assert.equal((await readPublishedProducts(db)).length, 0);
  const draft = await readAdminProduct(db, 'ridge-hat');
  const [listedDraft] = await listAdminProducts(db, { query: 'RIDGE-HAT', category: 'hats', status: 'draft', limit: 1 });
  assert.equal(listedDraft.coverUrl, input.coverUrl);
  assert.equal(Number(listedDraft.stock), 3);
  assert.equal((await listAdminProducts(db, { query: '%' })).length, 0);
  assert.equal((await listAdminProducts(db, { category: 'bags' })).length, 0);
  const firstVariantId = draft.variants[0].id;
  const revised = { ...input, variants: [{ ...input.variants[0], stock: '4' }] };
  await saveAdminProduct(db, validateProductInput(revised, 'published'), 'ridge-hat');
  const [published] = await readPublishedProducts(db);
  assert.equal(published.variants[0].id, firstVariantId);
  assert.equal(published.variants[0].stock, 4);
  assert.equal((await listAdminProducts(db, { status: 'draft' })).length, 0);
  assert.equal((await listAdminProducts(db, { status: 'published', offset: 1 })).length, 0);
  await saveAdminProduct(db, validateProductInput({ ...input, variants: [] }, 'draft'), 'ridge-hat');
  assert.equal((await readPublishedProducts(db)).length, 0);
  assert.deepEqual((await readAdminProduct(db, 'ridge-hat')).variants, []);
});

test('several products change status together and unready ones are not published', async (t) => {
  const { setProductsStatus } = await import('../src/lib/admin-catalog-repository.mjs');
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(await readFile(new URL('../database/migrations/001_catalog.sql', import.meta.url), 'utf8'));
  await saveAdminProduct(db, validateProductInput(input, 'draft'));
  await saveAdminProduct(db, validateProductInput({ ...input, slug: 'bare-hat', name: 'Bare Hat', coverUrl: '', coverAlt: '' }, 'draft'));
  const published = await setProductsStatus(db, ['ridge-hat', 'bare-hat', 'missing'], 'published');
  assert.equal(published.changed, 1);
  assert.deepEqual(published.skipped.map(({ name }) => name), ['Bare Hat']);
  assert.match(published.skipped[0].reason, /cover photo/);
  assert.deepEqual((await readPublishedProducts(db)).map(({ slug }) => slug), ['ridge-hat']);
  assert.equal((await setProductsStatus(db, ['ridge-hat', 'bare-hat'], 'archived')).changed, 2);
  assert.equal((await readPublishedProducts(db)).length, 0);
  assert.equal((await readAdminProduct(db, 'ridge-hat')).variants[0].stock, 3);
});
