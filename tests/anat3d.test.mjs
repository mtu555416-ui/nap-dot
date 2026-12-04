import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EXM, MUS, GROUPS } from '../src/anat-data.mjs';

const html = readFileSync(new URL('../www/index.html', import.meta.url), 'utf8');
const EXV = JSON.parse(html.match(/const EXV=(\{.*?\});/)[1]);

test('mọi bài có video đều có mô phỏng 3D', () => {
  for (const k of Object.keys(EXV)) assert.ok(EXM[k], k);
});
test('nhóm cơ của bài tập đều có cơ tương ứng', () => {
  const used = new Set(MUS.map(m => m[1]));
  for (const [k, e] of Object.entries(EXM)) for (const g of [...e.p, ...e.s]) { assert.ok(GROUPS[g], k + ':' + g); assert.ok(used.has(g), k + ':' + g) }
});
test('mỗi bài có ít nhất 2 khung chuyển động và cơ chính', () => {
  for (const [k, e] of Object.entries(EXM)) { assert.ok(e.k.length >= 2, k); assert.ok(e.p.length >= 1, k) }
});
