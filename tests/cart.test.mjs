import test from 'node:test';
import assert from 'node:assert/strict';
import { addToCart, cartSummary, setCartQuantity } from '../src/lib/cart.mjs';

const stock = [
  { id: 'oat-hat', price: 1200, stock: 3 },
  { id: 'plum-hat', price: 1400, stock: 1 },
  { id: 'sold-out', price: 900, stock: 0 },
];

test('adds separate variants and uses the current catalog price', () => {
  let cart = addToCart([], stock, 'oat-hat');
  cart = addToCart(cart, stock, 'oat-hat');
  cart = addToCart(cart, stock, 'plum-hat');
  assert.deepEqual(cartSummary(cart, stock), {
    units: 3,
    subtotal: 3800,
    items: [
      { variantId: 'oat-hat', quantity: 2, lineTotal: 2400 },
      { variantId: 'plum-hat', quantity: 1, lineTotal: 1400 },
    ],
  });
});

test('prevents unavailable variants or more units than the available stock', () => {
  let cart = addToCart([], stock, 'plum-hat');
  cart = addToCart(cart, stock, 'plum-hat');
  cart = addToCart(cart, stock, 'sold-out');
  cart = addToCart(cart, stock, 'unknown');
  assert.deepEqual(cart, [{ variantId: 'plum-hat', quantity: 1 }]);
});

test('normalizes stored data, clamps quantities and removes a line at zero', () => {
  const saved = [
    { variantId: 'oat-hat', quantity: 8 },
    { variantId: 'outdated-product', quantity: 1 },
    { variantId: 'plum-hat', quantity: 'wrong' },
  ];
  assert.equal(cartSummary(saved, stock).subtotal, 3600);
  assert.deepEqual(setCartQuantity(saved, stock, 'oat-hat', 0), []);
  assert.deepEqual(cartSummary({ stale: true }, stock).items, []);
});
