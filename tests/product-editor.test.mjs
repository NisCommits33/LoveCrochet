import test from 'node:test';
import assert from 'node:assert/strict';
import { addTag, buildRows, publishChecklist, rowKey, rowsFromVariants, slugFromName } from '../src/lib/product-editor.mjs';

test('tags ignore blanks and repeats, and the web address follows the name', () => {
  assert.deepEqual(addTag(addTag(addTag([], ' Rose '), 'rose'), '  '), ['Rose']);
  assert.equal(slugFromName('  Rosé  Sweater, Large! '), 'ros-sweater-large');
});

test('every colour and size gets a row, typed values survive, and removed ones stay removed', () => {
  const first = buildRows(['Rose', 'Oat'], ['S', 'M']);
  assert.deepEqual(first.map((row) => row.colorName + '/' + row.size), ['Rose/S', 'Rose/M', 'Oat/S', 'Oat/M']);
  first[0].price = '5200';
  const next = buildRows(['Rose', 'Oat'], ['S', 'M', 'L'], first, [rowKey('Oat', 'M')]);
  assert.deepEqual(next.map((row) => row.colorName + '/' + row.size), ['Rose/S', 'Rose/M', 'Rose/L', 'Oat/S', 'Oat/L']);
  assert.equal(next[0].price, '5200');
  assert.equal(next[2].stock, '1');
  assert.equal(buildRows(['a', 'b', 'c', 'd', 'e', 'f'], ['1', '2', '3', '4', '5', '6']).length, 30);
});

test('saved variants become tags, with combinations that were never offered left out', () => {
  const { colors, sizes, rows } = rowsFromVariants([
    { colorName: 'Rose', size: 'S', price: 5200, stock: 2 }, { colorName: 'Oat', size: 'L', price: 5600, stock: 0 },
  ]);
  assert.deepEqual([colors, sizes], [['Rose', 'Oat'], ['S', 'L']]);
  assert.deepEqual(rows.map((row) => [row.colorName, row.size, row.price, row.stock]), [['Rose', 'S', '5200', '2'], ['Oat', 'L', '5600', '0']]);
});

test('the checklist matches what publishing needs', () => {
  const ready = { name: 'Hat', category: 'hats', description: 'Warm', hasPhoto: true, saleType: 'ready', rows: [{ price: '1200', stock: '0' }], customMin: '', customMax: '' };
  assert.ok(publishChecklist(ready).every((item) => item.done));
  assert.equal(publishChecklist({ ...ready, rows: [{ price: '', stock: '1' }] }).find((item) => item.id === 'price').done, false);
  assert.equal(publishChecklist({ ...ready, rows: [] }).find((item) => item.id === 'price').label, 'At least one colour and size');
  // Made to order needs a price for every option but no stock.
  const custom = { ...ready, saleType: 'custom', rows: [{ price: '2000', stock: '' }] };
  assert.equal(publishChecklist(custom).find((item) => item.id === 'price').done, true);
  assert.equal(publishChecklist(custom).find((item) => item.id === 'price').label, 'Price for every option');
  assert.equal(publishChecklist({ ...custom, rows: [{ price: '', stock: '' }] }).find((item) => item.id === 'price').done, false);
  assert.equal(publishChecklist({ ...ready, hasPhoto: false }).find((item) => item.id === 'photo').done, false);
});
