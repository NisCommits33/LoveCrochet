import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { validateProductInput } from '../src/lib/admin-catalog-input.mjs';
import { saveAdminProduct } from '../src/lib/admin-catalog-repository.mjs';
import { detectImageType, readProductPhoto, readStoredProductPhoto, saveProductPhoto, uploadedPhotoUrl } from '../src/lib/product-photo.mjs';

const jpeg = Buffer.concat([Buffer.from('ffd8ffe0', 'hex'), Buffer.alloc(32)]);

test('only real images within the size limit are accepted', async () => {
  assert.equal(detectImageType(jpeg), 'image/jpeg');
  assert.equal(detectImageType(Buffer.from('<svg></svg>')), '');
  const form = new FormData();
  assert.deepEqual(await readProductPhoto(form), { photo: null });
  form.set('photoFile', new File([Buffer.from('<svg onload=alert(1)>')], 'x.svg', { type: 'image/svg+xml' }));
  assert.ok((await readProductPhoto(form)).error);
  form.set('photoFile', new File([jpeg], 'a.jpg', { type: 'image/jpeg' }));
  const { photo } = await readProductPhoto(form);
  assert.equal(photo.type, 'image/jpeg');
  assert.match(uploadedPhotoUrl('ridge-hat', photo), /^\/photos\/ridge-hat\?v=[0-9a-f]{12}$/);
  form.set('photoFile', new File([Buffer.alloc(901 * 1024)], 'big.jpg', { type: 'image/jpeg' }));
  assert.ok((await readProductPhoto(form)).error);
});

test('an uploaded photo is stored, replaced and linked to its product', async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
  for (const file of ['001_catalog.sql', '008_product_photos.sql']) {
    await db.exec(await readFile(new URL('../database/migrations/' + file, import.meta.url), 'utf8'));
  }
  const form = new FormData();
  form.set('photoFile', new File([jpeg], 'a.jpg', { type: 'image/jpeg' }));
  const { photo } = await readProductPhoto(form);
  await saveAdminProduct(db, validateProductInput({
    slug: 'ridge-hat', name: 'Ridge Hat', category: 'hats', description: 'A hat', material: '', care: '',
    coverUrl: uploadedPhotoUrl('ridge-hat', photo), coverAlt: 'Oat hat', saleType: 'ready',
    variants: [{ colorName: 'Oat', size: 'Adult', price: '1400', stock: '3' }],
  }, 'published'));
  await saveProductPhoto(db, 'ridge-hat', photo);
  await saveProductPhoto(db, 'ridge-hat', photo);
  const stored = await readStoredProductPhoto(db, 'ridge-hat');
  assert.equal(stored.type, 'image/jpeg');
  assert.equal(stored.status, 'published');
  assert.equal(await readStoredProductPhoto(db, 'missing'), null);
  await db.exec('SET ROLE anon');
  await assert.rejects(db.query('SELECT * FROM public.product_photo'), /permission denied/);
});
