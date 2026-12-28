import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { csv, gunluk, gunlukCsv, hisseDovriyyesi, ustaYuku } from '../src/hesabat.js';
import { hazirEt, hisseler, musteriVeMasin, sinaqAppi } from './komek/app.mjs';

function gunHazirla(t) {
  const app = sinaqAppi(t);
  hisseler(app);
  const { masin } = musteriVeMasin(app);
  const a = app.sifarisler.qebul({ masinId: masin.id, novu: 'yag' }).id;
  app.sifarisler.isElave(a, { ad: 'Yağ dəyişmə', deqiqe: 30 });
  app.sifarisler.hisseElave(a, { kod: 'YF-01', say: 2 });
  hazirEt(app, a);
  const b = app.sifarisler.qebul({ masinId: masin.id, novu: 'eylec' }).id;
  app.sifarisler.isElave(b, { ad: 'Əyləc yoxlama', deqiqe: 20 });
  return app;
}

describe('hesabat', () => {
  it('günün qəbulu, fakturası və işləri sayılır', (t) => {
    const app = gunHazirla(t);
    const h = gunluk(app.baza, '2026-03-05');
    assert.deepEqual([h.acilan, h.say, h.cem], [2, 1, 7292]);
    assert.deepEqual(h.isler.map((i) => ({ ...i })), [{ ad: 'Yağ dəyişmə', say: 1, cem: 2700 }]);
  });

  it('başqa günün fakturası günə düşmür', (t) => {
    const app = gunHazirla(t);
    for (const gun of ['2026-03-04', '2026-03-06']) {
      const h = gunluk(app.baza, gun);
      assert.deepEqual([h.acilan, h.say, h.cem], [0, 0, 0]);
    }
  });

  it('usta yükündə açıq sifariş və ayın dəqiqələri var', (t) => {
    const app = gunHazirla(t);
    app.novbe.izin('Samir');
    const yuk = Object.fromEntries(ustaYuku(app.baza, app.novbe, '2026-03').map((u) => [u.ad, u]));
    assert.deepEqual(yuk['Elçin'], { ad: 'Elçin', aciq: 0, izinde: false, deqiqe: 30 });
    assert.deepEqual(yuk.Rauf, { ad: 'Rauf', aciq: 1, izinde: false, deqiqe: 20 });
    assert.equal(yuk.Samir.izinde, true);
  });

  it('hissə dövriyyəsində satış və qazanc hesablanır', (t) => {
    const app = gunHazirla(t);
    const [h, ...qalan] = hisseDovriyyesi(app.baza, '2026-03');
    assert.deepEqual({ ...h }, { kod: 'YF-01', ad: 'Yağ filtri', say: 2, satis: 3480, qazanc: 1080 });
    assert.equal(qalan.length, 0);
    assert.deepEqual(hisseDovriyyesi(app.baza, '2026-04'), []);
  });

  it('cədvəldə ayırıcı və dırnaq olan xana qorunur', () => {
    assert.equal(csv(['a', 'b'], [['x;y', 'o "yaxşı" dedi'], ['iki\nsətir', null]]), 'a;b\r\n"x;y";"o ""yaxşı"" dedi"\r\n"iki\nsətir";');
  });

  it('günlük cədvəl yekunla bitir', (t) => {
    const app = gunHazirla(t);
    const setirler = gunlukCsv(gunluk(app.baza, '2026-03-05')).split('\r\n');
    assert.deepEqual(setirler, ['is;say;mebleg', 'Yağ dəyişmə;1;27,00', '05.03.2026 yekun;1;72,92']);
  });
});
