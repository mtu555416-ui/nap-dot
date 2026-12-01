import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const base = load('www/vn.json');
const catalog = load('www/vn2.json');
const newFoods = catalog.foods.filter(f => /^(NB|BG|NS|NX)\d+$/.test(f.id));
const baseNames = new Set(base.foods.map(f => f[1].normalize('NFC').trim().toLowerCase()));
const allIngredientIds = new Set([...base.foods.map(f => f[0]), ...load('www/data.json').foods.map(f => f[0]), ...catalog.foods.filter(f=>f.id.startsWith('NI')).map(f=>f.id), 'water']);

test('Northern and packaged catalogs have correct sizes, categories and unique IDs/names', () => {
  assert.equal(catalog.foods.length, 882);
  assert.equal(newFoods.filter(f => f.id.startsWith('NB')).length, 93);
  assert.equal(newFoods.filter(f => f.id.startsWith('BG')).length, 31);
  assert.equal(catalog.groups.length, 39);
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

const expanded = load('scripts/northern_expansion.json');
const verified = load('scripts/verified_skus.json');
const find = id => catalog.foods.find(f => f.id === id);
test('Audited Northern expansion and ingredient references are present', () => {
  assert.equal(expanded.entries.length, 243);
  assert.equal(expanded.corrections.length, 26);
  assert.equal(catalog.foods.filter(f=>f.id.startsWith('NX')).length, expanded.entries.length);
  for (const x of expanded.entries) {
    const f=find(x.id);
    assert.ok(f, x.id);
    assert.equal(f.source_type,'recipe_estimate');
    assert.deepEqual(f.ing,x.ing);
    assert.match(f.su,/nguyên liệu trước nấu/);
  }
  for (const i of expanded.ingredients) assert.deepEqual(find(i.id).v,i.v);
  for (const c of expanded.corrections) {
    const f=find(c.id);
    if(c.ing) assert.deepEqual(f.ing,c.ing);
    if(c.name) assert.equal(f.vn,c.name);
    assert.ok(f.note.includes(c.reason));
  }
});
test('Crosschecked SKU identities, source evidence, GTIN and liquid portions', () => {
  const items=[...verified.records,...verified.patches];
  assert.equal(items.length,6);
  for (const r of items) {
    const f=find(r.id);
    assert.equal(f.source_type,verified.verification);
    assert.equal(f.bc,r.bc);
    assert.match(f.bc,/^\d{13}$/);
    assert.equal([...f.bc].reduce((a,c,i)=>a+Number(c)*(i%2?3:1),0)%10,0);
    assert.equal(catalog.foods.filter(x=>x.bc===f.bc).length,1);
    assert.equal(f.source,r.manufacturer);
    assert.equal(f.barcode_source,r.retailer);
    assert.ok(f.source.startsWith('https://') && f.barcode_source.startsWith('https://'));
    const factor=r.basis==='100ml'?r.qty/100:1;
    if(r.basis==='100ml') assert.ok(f.su.includes(r.qty+' ml'));
    for(let i=0;i<36;i++) {
      if(r.per100[i]===null) assert.equal(f.v[i],null);
      else assert.ok(Math.abs(f.v[i]-r.per100[i]*factor)<=0.011,r.id);
    }
  }
});
