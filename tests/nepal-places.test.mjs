import test from 'node:test';
import assert from 'node:assert/strict';
import { nepalDistricts, nepalProvinces } from '../src/lib/nepal-places.mjs';

test('every province, district and local level of Nepal is listed once', () => {
  assert.equal(nepalProvinces.length, 7);
  assert.equal(nepalDistricts.size, 77);
  const places = [...nepalDistricts.values()].flat();
  assert.equal(places.length, 753);
  assert.equal(places.filter((place) => place.endsWith(' Metropolitan City') && !place.endsWith('Sub-Metropolitan City')).length, 6);
  assert.ok(nepalDistricts.get('Kathmandu').includes('Kathmandu Metropolitan City'));
  assert.ok(nepalDistricts.get('Kathmandu').includes('Budhanilkantha Municipality'));
  for (const district of ['Panchthar', 'Ramechhap', 'Parbat', 'Achham', 'Lalitpur', 'Kaski']) assert.ok(nepalDistricts.has(district), district);
  for (const place of places) assert.ok(place.length <= 120);
});
