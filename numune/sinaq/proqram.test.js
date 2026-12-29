import test from 'node:test';
import assert from 'node:assert/strict';
import { createProqram } from '../src/proqram.js';

const qur = () => {
  const mektub = [];
  return { mektub, p: createProqram({ gonder: (kime, metn) => mektub.push([kime, metn]) }) };
};

test('siyahının cəmi düz hesablanır', () => {
  const { p } = qur();
  p.siyahi.elave('gəzinti', 45, 2);
  assert.equal(p.siyahi.cem(), 90);
});

test('2 saatdan uzun plana fasilə əlavə olunur', () => {
  const { p } = qur();
  p.siyahi.elave('dərs', 200);
  assert.equal(p.siyahi.cem(), 220);
});

test('plan hazır olanda adama yazılır', () => {
  const { p, mektub } = qur();
  p.siyahi.elave('gəzinti', 45);
  p.siyahi.bagla('Aygün');
  assert.deepEqual(mektub, [['Aygün', 'Planınız hazırdır: 0.75 saat']]);
});

test('vərəqdə ad, cəm və iş sayı var', () => {
  const { p } = qur();
  p.siyahi.elave('gəzinti', 45);
  p.siyahi.bagla('Aygün');
  const v = p.vereq();
  assert.match(v, /Aygün/);
  assert.match(v, /0\.75 saat/);
  assert.match(v, /1 iş/);
});
