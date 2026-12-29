// Yalnız süni çıxışlarla işləyir. Fayl yaratmır və ikinci proses açmır.
import assert from 'node:assert/strict';
import {
  isciSayi, tam, sonIsare, duz, itki, tsOlcu, yolOlcu, dozum, gizli, pozuq, qarmaq
} from './olcu.mjs';

assert.equal(isciSayi(), 4);
assert.equal(isciSayi('1'), 1);
assert.equal(isciSayi('32'), 32);
for (const x of ['-1', '0', '', ' ', '0.5', '1.5', '33', '1e2', 'NaN', 'Infinity']) {
  assert.throws(() => isciSayi(x), RangeError);
}
assert.ok(tam(2, [true, true]));
for (const r of [[], [true], [true, false], [true, true, true], [true, ,]]) assert.ok(!tam(2, r));
assert.ok(!tam(0, []));
assert.ok(!duz('0 / 0 düz'));
assert.ok(!duz('9 / 10 düz'));
assert.ok(!duz('9 / 9 düz\n10 / 11 düz'));
assert.ok(duz('26 dil kodu; 10 / 10 düz\r\n'));
assert.ok(!sonIsare('TOR_RIYAZI_OK\nxəta!', 'TOR_RIYAZI_OK'));
assert.ok(sonIsare('12 sınaq\nTOR_RIYAZI_OK\r\n', 'TOR_RIYAZI_OK'));

const js = ['7 fayl (7-dən), 10 KB, oxu 1 ms, acorn oxuya bilmədi 0',
  ...['tərif', 'çağırış', 'metod', 'sahə', 'mətn', 'idxal', 'ixrac'].map(s =>
    s.padEnd(9) + ' lazım 200 itdi 1 0.50% çıxan 200 artıq 0 0.00%')].join('\n');
const py = ['20 fayl, 1234 sətir, oxunmayan 0; oxuma 0.04 s',
  ...['tərif', 'çağırış', 'oxunan', 'yazılan', 'mətn', 'idxal', 'görünmə'].map(s =>
    s.padEnd(9) + '     200  itən     1 (0.50 %)  artıq     0 (0.00 %)'),
  'cəmi       1400  itən     7 (0.50 %)  artıq     0 (0.00 %)'].join('\r\n');
for (const [dil, m] of [['py', py], ['js', js]]) {
  assert.ok(itki(m, dil));
  assert.ok(!itki('', dil));
  assert.ok(!itki(m.slice(0, m.lastIndexOf('\n')), dil));
  assert.ok(!itki(m.replace('0.50', '0.70'), dil));
  assert.ok(!itki(m.replace('çağırış', 'tərif'), dil));
  assert.ok(!itki(m.replace('200', '0'), dil));
}
assert.ok(!itki(py.replace('1400', '1399'), 'py'));
const ts = ['cetin.ts', 'bot'].map(a =>
  a + ': 1 fayl | hüceyrə 5, itən 0, artıq 0 | çağırış 5, itən 0, artıq 0 | istinad 11, itən 0, artıq 1').join('\n');
assert.ok(tsOlcu(ts));
assert.ok(!tsOlcu(ts.split('\n')[0]));
assert.ok(!tsOlcu(ts.replace('itən 0', 'itən 1')));
assert.ok(!tsOlcu(ts.replace('1 fayl', '0 fayl')));
assert.ok(!yolOlcu('Hamısı düz'));
assert.ok(yolOlcu('+ JS / TS: 2 iş, 2 yer — itən 0, artıq 0\n+ Python: 3 iş, 3 yer — itən 0, artıq 0\nHamısı düz'));
assert.ok(!qarmaq('0 yoxlama, 0 düz · 2 saniyə'));
assert.ok(qarmaq('1 yoxlama, 1 düz · 2 saniyə'));
assert.ok(dozum('123 sınaq, xəta 0, yavaş 1, 33 ms\ngizli: 5 sınaq, çıxan 0'));
assert.ok(gizli('gizli: 12 uydurma açar, tora düşən 0'));
assert.ok(pozuq('POZUQ: 1 yoxlamanın hamısı düz'));
for (const f of [dozum, gizli, pozuq, qarmaq, yolOlcu, tsOlcu, duz]) assert.ok(!f(''));
console.log('TOR_QAPI_OK');
