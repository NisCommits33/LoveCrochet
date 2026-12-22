import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { validateProductInput } from '../src/lib/admin-catalog-input.mjs';
import { saveAdminProduct } from '../src/lib/admin-catalog-repository.mjs';
import {
  galleryAvailable, readAdminGallery, readGalleryForm, readProductGallery, readStoredGalleryPhoto, saveGallery,
} from '../src/lib/product-gallery.mjs';

const jpeg = (fill) => Buffer.concat([Buffer.from('ffd8ffe0', 'hex'), Buffer.alloc(32, fill)]);
const file = (fill) => new File([jpeg(fill)], 'p.jpg', { type: 'image/jpeg' });
const hat = (status) => validateProductInput({
  slug: 'ridge-hat', name: 'Ridge Hat', category: 'hats', description: 'A hat', material: '', care: '',
  coverUrl: '/editorial/hat.webp', coverAlt: 'Oat hat', saleType: 'ready',
  variants: [{ colorName: 'Oat', size: 'Adult', price: '1400', stock: '3' }],
}, status);

test('the gallery form is read in order and checked', async () => {
  assert.deepEqual(await readGalleryForm(new FormData()), { entries: null });
  const form = new FormData();
  form.set('galleryPresent', '1');
  form.append('galleryOrder', 'new');
  form.append('galleryOrder', 'keep:6f1e2d3c-4b5a-4987-8a1b-2c3d4e5f6a7b');
  form.append('galleryFile', file(1));
  const { entries } = await readGalleryForm(form);
  assert.equal(entries[0].photo.type, 'image/jpeg');
  assert.equal(entries[1].keep, '6f1e2d3c-4b5a-4987-8a1b-2c3d4e5f6a7b');

  const missingFile = new FormData();
  missingFile.set('galleryPresent', '1');
  missingFile.append('galleryOrder', 'new');
  assert.ok((await readGalleryForm(missingFile)).error);

  const tooMany = new FormData();
  tooMany.set('galleryPresent', '1');
  for (let i = 0; i < 6; i++) { tooMany.append('galleryOrder', 'new'); tooMany.append('galleryFile', file(i)); }
  assert.ok((await readGalleryForm(tooMany)).error);

  const notImage = new FormData();
  notImage.set('galleryPresent', '1');
  notImage.append('galleryOrder', 'new');
  notImage.append('galleryFile', new File(['<svg/>'], 'x.svg', { type: 'image/svg+xml' }));
  assert.ok((await readGalleryForm(notImage)).error);

  const badId = new FormData();
  badId.set('galleryPresent', '1');
  badId.append('galleryOrder', "keep:1' OR 1=1");
  assert.ok((await readGalleryForm(badId)).error);
});

test('extra photos are added, reordered, removed and kept private until published', async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
  await db.exec(await readFile(new URL('../database/migrations/001_catalog.sql', import.meta.url), 'utf8'));
  assert.equal(await galleryAvailable(db), false);
  assert.equal(await readAdminGallery(db, 'ridge-hat'), null);
  assert.deepEqual(await readProductGallery(db, 'ridge-hat'), []);
  await db.exec(await readFile(new URL('../database/migrations/011_product_gallery.sql', import.meta.url), 'utf8'));

  const save = async (status, entries, existing) => saveAdminProduct(db, hat(status), existing, {
    withinSave: (client) => saveGallery(client, 'ridge-hat', entries),
  });
  await save('draft', [{ photo: { type: 'image/jpeg', bytes: jpeg(1) } }, { photo: { type: 'image/jpeg', bytes: jpeg(2) } }]);
  let saved = await readAdminGallery(db, 'ridge-hat');
  assert.equal(saved.length, 2);
  assert.match(saved[0].url, /^\/photos\/ridge-hat\/[0-9a-f-]{36}$/);
  assert.deepEqual(await readProductGallery(db, 'ridge-hat'), [], 'drafts show no photos to shoppers');
  assert.equal((await readStoredGalleryPhoto(db, 'ridge-hat', saved[0].id)).status, 'draft');

  // Swap the two, add a third, then publish.
  await save('published', [{ keep: saved[1].id }, { keep: saved[0].id }, { photo: { type: 'image/jpeg', bytes: jpeg(3) } }], 'ridge-hat');
  const swapped = await readAdminGallery(db, 'ridge-hat');
  assert.deepEqual(swapped.slice(0, 2).map((photo) => photo.id), [saved[1].id, saved[0].id]);
  const shop = await readProductGallery(db, 'ridge-hat');
  assert.equal(shop.length, 3);
  assert.equal(shop[0].alt, 'Ridge Hat, photo 2');
  assert.deepEqual((await readStoredGalleryPhoto(db, 'ridge-hat', swapped[2].id)).bytes, new Uint8Array(jpeg(3)));

  // Removing one deletes it; an id from another product is never kept.
  await save('published', [{ keep: swapped[2].id }], 'ridge-hat');
  saved = await readAdminGallery(db, 'ridge-hat');
  assert.deepEqual(saved.map((photo) => photo.id), [swapped[2].id]);
  assert.equal(await readStoredGalleryPhoto(db, 'ridge-hat', swapped[0].id), null);

  // A failed save leaves the photos as they were.
  await assert.rejects(saveAdminProduct(db, hat('published'), 'ridge-hat', {
    withinSave: async (client) => { await saveGallery(client, 'ridge-hat', []); throw new Error('upload failed'); },
  }));
  assert.equal((await readAdminGallery(db, 'ridge-hat')).length, 1);

  await db.exec('SET ROLE anon');
  await assert.rejects(db.query('SELECT * FROM public.product_gallery_photo'), /permission denied/);
});
