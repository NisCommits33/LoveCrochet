import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { readPublishedProducts } from '../src/lib/catalog-repository.mjs';

const migrationPath = new URL('../database/migrations/001_catalog.sql', import.meta.url);

async function createDatabase(t) {
  const database = new PGlite();
  t.after(() => database.close());
  await database.exec(await readFile(migrationPath, 'utf8'));
  return database;
}

test('loads only published products and published variants in display order', async (t) => {
  const db = await createDatabase(t);
  await db.exec(`
    INSERT INTO catalog_product (slug, name, category_id, status, custom_min, custom_max) VALUES
      ('ridge-hat', 'Ridge Hat', 'hats', 'published', 1200, 2300),
      ('private-hat', 'Private Hat', 'hats', 'draft', NULL, NULL),
      ('custom-bag', 'Custom Bag', 'bags', 'published', 1500, 2600);
    INSERT INTO catalog_variant (id, product_slug, color_name, size_name, price, stock, active, display_rank) VALUES
      ('ridge-oat', 'ridge-hat', 'Oat', 'Adult', 1200, 4, true, 2),
      ('ridge-plum', 'ridge-hat', 'Plum', 'Adult', 1400, 0, true, 1),
      ('ridge-hidden', 'ridge-hat', 'Green', 'Kids', 900, 5, false, 0),
      ('private-oat', 'private-hat', 'Oat', 'Adult', 1200, 1, true, 1);
  `);
  const products = await readPublishedProducts(db);
  assert.deepEqual(products.map(({ slug, variants }) => [slug, variants.map(({ id, stock }) => [id, stock])]), [
    ['custom-bag', []], ['ridge-hat', [['ridge-plum', 0], ['ridge-oat', 4]]],
  ]);
  assert.deepEqual(products[0].customRange, [1500, 2600]);
  await db.query("UPDATE catalog_variant SET price = $1, stock = $2 WHERE id = $3", [1550, 2, 'ridge-oat']);
  const updated = (await readPublishedProducts(db))[1].variants[1];
  assert.deepEqual([updated.price, updated.stock], [1550, 2]);
});

test('rejects invalid stock, ambiguous variants and inconsistent custom ranges', async (t) => {
  const db = await createDatabase(t);
  const addProduct = (min, max) => db.query(
    "INSERT INTO catalog_product (slug, name, category_id, custom_min, custom_max) VALUES ('ridge-hat', 'Ridge Hat', 'hats', $1, $2)",
    [min, max],
  );
  await assert.rejects(addProduct(900, null), { code: '23514' });
  await assert.rejects(addProduct(1800, 1200), { code: '23514' });
  await addProduct(null, null);
  const addVariant = (id, quantity) => db.query(
    "INSERT INTO catalog_variant (id, product_slug, color_name, size_name, price, stock) VALUES ($1, 'ridge-hat', 'Oat', 'Adult', 1200, $2)",
    [id, quantity],
  );
  await assert.rejects(addVariant('negative', -1), { code: '23514' });
  await addVariant('valid', 0);
  await assert.rejects(addVariant('duplicate', 1), { code: '23505' });
});
