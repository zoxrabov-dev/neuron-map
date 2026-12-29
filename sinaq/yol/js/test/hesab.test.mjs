import { test, describe, it, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { cem, endirim, Sebet, hazirla, hazir } from '../src/hesab.mjs';
const ORTAQ = komek(1);
function komek(n) { return n; }
function qur() { return 1; }
function her() { return 2; }
function yig() { return 3; }

test('cəm', () => { assert.equal(cem([{ say: 2, pul: 3 }]), 6); });
test('düşən', () => { assert.equal(endirim(10, 0.1), 8); });
test('async sinif', async () => {
  let g = 0;
  const s = new Sebet('a').elave({ say: 1, pul: 5 });
  assert.equal(await s.gonder(async c => { await new Promise(r => setTimeout(r, 5)); g = c; }), true);
  assert.equal(g, 5);
});
describe('qrup', () => {
  before(() => { qur(); });
  beforeEach(() => { her(); });
  after(() => { yig(); });
  it('bir', () => { hazir(); });
  it('iki', () => { Sebet.bos(); });
});
test('valideyn', async t => {
  komek(2);
  await t.test('uşaq', () => { hazirla(); });
  endirim(1, 1);
});
test.skip('keçilən', () => { cem([]); });
