import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatla } from '../src/ortaq/pul.js';
import { doldur } from '../src/sablon.js';
import { hazirEt, hisseler, musteriVeMasin, sinaqAppi } from './komek/app.mjs';

function sifarisAc(app, masin, { is = 'Mühərrik təmiri', deqiqe = 120, hisse } = {}) {
  const { id } = app.sifarisler.qebul({ masinId: masin.id, km: 81_500 });
  app.sifarisler.isElave(id, { ad: is, deqiqe });
  if (hisse) app.sifarisler.hisseElave(id, hisse);
  return id;
}

describe('faktura', () => {
  it('maşın hazır olanda iş və hissə ilə birlikdə yaranır', (t) => {
    const app = sinaqAppi(t);
    hisseler(app);
    const { masin } = musteriVeMasin(app);
    const id = sifarisAc(app, masin, { hisse: { kod: 'EB-20', say: 2 } });
    const { mebleg } = app.sifarisler.tap(id);
    hazirEt(app, id);
    const f = app.faktura.sifarisle(id);
    assert.equal(f.cem, 31_152);
    assert.equal(f.cem, mebleg);
    assert.equal(f.edv, 4752);
  });

  it('nömrələr il daxilində ardıcıldır', (t) => {
    const app = sinaqAppi(t);
    const { masin } = musteriVeMasin(app);
    const nomreler = [1, 2].map(() => {
      const id = sifarisAc(app, masin);
      hazirEt(app, id);
      return app.faktura.sifarisle(id).nomre;
    });
    assert.deepEqual(nomreler, ['2026-0001', '2026-0002']);
    app.vaxtQoy('2027-01-04T10:00');
    const id = sifarisAc(app, masin);
    hazirEt(app, id);
    assert.equal(app.faktura.sifarisle(id).nomre, '2027-0001');
  });

  it('baza təzədən qurulsa da, nömrə arxivdən davam edir', (t) => {
    const kohne = sinaqAppi(t);
    hazirEt(kohne, sifarisAc(kohne, musteriVeMasin(kohne).masin));
    const teze = sinaqAppi(t, { qovluq: kohne.qovluq });
    const id = sifarisAc(teze, musteriVeMasin(teze).masin);
    hazirEt(teze, id);
    assert.equal(teze.faktura.sifarisle(id).nomre, '2026-0002');
  });

  it('təmirə qayıdan maşının fakturası həmin nömrə ilə təzələnir', (t) => {
    const app = sinaqAppi(t);
    const id = sifarisAc(app, musteriVeMasin(app).masin);
    hazirEt(app, id);
    const evvel = app.faktura.sifarisle(id);
    app.sifarisler.merheleDeyis(id, 'temirde');
    app.sifarisler.isElave(id, { ad: 'Yuma', deqiqe: 30 });
    app.sifarisler.merheleDeyis(id, 'hazir');
    const sonra = app.faktura.sifarisle(id);
    assert.equal(sonra.nomre, evvel.nomre);
    assert.ok(sonra.cem > evvel.cem);
  });

  it('səhifədə müştəri, maşın, iş, hissə və məbləğ yazılır', (t) => {
    const app = sinaqAppi(t);
    hisseler(app);
    const id = sifarisAc(app, musteriVeMasin(app).masin, { hisse: { kod: 'YF-01' } });
    hazirEt(app, id);
    const { nomre, cem } = app.faktura.sifarisle(id);
    const html = app.faktura.html(nomre);
    for (const metn of ['Faktura № 2026-0001', '05.03.2026', 'Nigar Əliyeva, 050 211 34 56', '10-AA-111 Toyota Corolla, 81500 km', 'Mühərrik təmiri', '2:00', 'Yağ filtri', `Cəmi: ${formatla(cem)}`]) {
      assert.ok(html.includes(metn), metn);
    }
  });

  it('zəmanət sətrində ayardakı müddət yazılır', (t) => {
    const app = sinaqAppi(t);
    const id = sifarisAc(app, musteriVeMasin(app).masin);
    hazirEt(app, id);
    const { nomre, zemanet_bitir: bitir } = app.faktura.sifarisle(id);
    assert.equal(bitir, '2027-03-05');
    assert.ok(app.faktura.html(nomre).includes('Zəmanət: 12 ay və ya 20000 km'));
  });

  it('rus dilli müştəriyə rusca yazılır', (t) => {
    const app = sinaqAppi(t);
    const id = sifarisAc(app, musteriVeMasin(app, { dil: 'ru' }).masin);
    hazirEt(app, id);
    assert.ok(app.faktura.html('2026-0001').includes('Счёт № 2026-0001'));
  });

  it('çekdə hər sətir və yekun məbləğ var', (t) => {
    const app = sinaqAppi(t);
    hisseler(app);
    const id = sifarisAc(app, musteriVeMasin(app).masin, { hisse: { kod: 'YF-01', say: 2 } });
    hazirEt(app, id);
    const { nomre, cem } = app.faktura.sifarisle(id);
    const setirler = app.faktura.cek(nomre).split('\n');
    assert.ok(setirler.includes(`Yağ filtri x2  ${formatla(3480)}`));
    assert.equal(setirler.at(-2), `YEKUN  ${formatla(cem)}</pre>`);
  });

  it('daimi müştərinin güzəşti fakturada göstərilir', (t) => {
    const app = sinaqAppi(t);
    const { masin } = musteriVeMasin(app);
    for (let i = 0; i < 3; i += 1) {
      const id = sifarisAc(app, masin, { is: `İş ${i}` });
      hazirEt(app, id);
      app.sifarisler.merheleDeyis(id, 'verildi');
    }
    const id = sifarisAc(app, masin, { is: 'Son iş' });
    hazirEt(app, id);
    const { nomre, guzest } = app.faktura.sifarisle(id);
    assert.ok(guzest > 0);
    assert.ok(app.faktura.html(nomre).includes(`güzəşti: ${formatla(guzest)}`));
  });

  it('zəmanətli iş fakturada pulsuz görünür', (t) => {
    const app = sinaqAppi(t);
    const { masin } = musteriVeMasin(app);
    hazirEt(app, sifarisAc(app, masin));
    const id = sifarisAc(app, masin);
    hazirEt(app, id);
    const { nomre, cem } = app.faktura.sifarisle(id);
    assert.equal(cem, 0);
    assert.ok(app.faktura.html(nomre).includes('<td>zəmanət</td>'));
  });
});

describe('şablon', () => {
  it('siyahı təkrarlanır, boş olanda əvəzi yazılır', () => {
    const sablon = '{{#a}}[{{ad}}]{{/a}}{{^a}}boş{{/a}}';
    assert.equal(doldur(sablon, { a: [{ ad: 1 }, { ad: 2 }] }), '[1][2]');
    assert.equal(doldur(sablon, { a: [] }), 'boş');
  });

  it('içdəki sətirdən üst sahə və nöqtəli ad görünür', () => {
    assert.equal(doldur('{{#a}}{{ad}}-{{v.ad}} {{/a}}', { v: { ad: 'x' }, a: [{ ad: 1 }, { ad: 2 }] }), '1-x 2-x ');
  });

  it('dəyər HTML-dən qaçırılır, süzgəc tətbiq olunur', () => {
    assert.equal(doldur('{{a}} {{b|pul}} {{c|tarix}} {{d|saat}}', { a: '<i>', b: 150, c: '2026-03-05 10:00', d: 95 }), '&#60;i&#62; 1,50 ₼ 05.03.2026 1:35');
  });

  it('səhv bağlanan bölmə xətadır', () => {
    assert.throws(() => doldur('{{#a}}{{/b}}', {}), /artıq bağlanış/);
    assert.throws(() => doldur('{{#a}}', {}), /bağlanmayan/);
  });
});
