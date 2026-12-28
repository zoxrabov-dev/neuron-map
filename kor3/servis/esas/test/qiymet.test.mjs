import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hesabla, isQiymeti, satisQiymeti } from '../src/qiymet.js';

test('ucuz hissəyə çox, bahalıya az üstəlik qoyulur', () => {
  assert.equal(satisQiymeti(1000), 1450);
  assert.equal(satisQiymeti(6000), 7800);
  assert.equal(satisQiymeti(125_000), 140_000);
});

test('pillənin həddi aşağı pilləyə aiddir', () => {
  assert.equal(satisQiymeti(2000), 2900);
  assert.equal(satisQiymeti(10_000), 13_000);
});

test('satış qiyməti onluq qəpiyə yuxarı yuvarlaqlaşır', () => {
  assert.equal(satisQiymeti(333), 490);
});

test('işin qiyməti vaxta və ustanın dərəcəsinə bağlıdır', () => {
  assert.equal(isQiymeti(90), 6750);
  assert.equal(isQiymeti(60, 1.2), 5400);
});

test('güzəşt yalnız işdən çıxılır, ƏDV sonda gəlir', () => {
  const h = hesabla({ isler: [{ qiymet: 10_000 }], hisseler: [{ qiymet: 2500, say: 2 }], guzestFaizi: 5 });
  assert.deepEqual(h, { isCem: 10_000, hisseCem: 5000, guzest: 500, araCem: 14_500, edv: 2610, cem: 17_110 });
});

test('boş sifarişin məbləği sıfırdır', () => {
  assert.equal(hesabla({ isler: [], hisseler: [] }).cem, 0);
});
