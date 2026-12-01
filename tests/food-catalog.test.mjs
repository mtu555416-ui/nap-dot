import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const base = load('www/vn.json');
const catalog = load('www/vn2.json');
const newFoods = catalog.foods.filter(f => /^(NB|BG|NS)\d+$/.test(f.id));
const baseNames = new Set(base.foods.map(f => f[1].normalize('NFC').trim().toLowerCase()));
const allIngredientIds = new Set([...base.foods.map(f => f[0]), ...load('www/data.json').foods.map(f => f[0]), 'water']);

test('Northern and packaged catalogs have correct sizes, categories and unique IDs/names', () => {
  assert.equal(catalog.foods.length, 631);
  assert.equal(newFoods.filter(f => f.id.startsWith('NB')).length, 93);
  assert.equal(newFoods.filter(f => f.id.startsWith('BG')).length, 31);
  assert.equal(catalog.groups.length, 31);
  assert.equal(new Set(catalog.foods.map(f => f.id)).size, catalog.foods.length);
  assert.equal(new Set(catalog.foods.map(f => f.vn.trim().toLowerCase())).size, catalog.foods.length);
  for (const f of newFoods) {
    assert.ok(!baseNames.has(f.vn.normalize('NFC').trim().toLowerCase()), f.vn);
    assert.ok(f.g >= 0 && f.g < catalog.groups.length, f.id);
  }
});

test('Every new recipe has a usable 36-field nutrient vector and resolvable ingredients', () => {
  for (const f of newFoods) {
    assert.equal(f.v.length, 36, f.id);
    assert.ok(Number.isFinite(f.v[0]) && f.v[0] >= 0, f.id);
    for (const value of f.v.slice(1, 4)) assert.ok(value === null || (Number.isFinite(value) && value >= 0), f.id);
    assert.ok(Array.isArray(f.ing) && f.ing.length > 0, f.id);
    for (const [id, grams] of f.ing) {
      assert.ok(allIngredientIds.has(id), f.id + ': missing ingredient ' + id);
      assert.ok(Number.isFinite(grams) && grams > 0, f.id);
    }
  }
});

test('Packaged reference items are clearly labelled as estimates, not branded products', () => {
  for (const f of newFoods.filter(f => f.id.startsWith('BG'))) {
    assert.match(f.vn, /tham khảo/i);
    assert.match(f.note, /KHÔNG phải công bố dinh dưỡng/);
    assert.ok(!f.bc, f.id);
  }
});
