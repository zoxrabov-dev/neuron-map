import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { setImmediate as novbe } from 'node:timers/promises';
import { bildirisQur } from '../public/js/bildiris.js';
import { axtarisQutusuQur, qebulFormasiQur } from '../public/js/kart.js';
import { lovheQur } from '../public/js/lovhe.js';
import { sorguQur } from '../public/js/sorgu.js';
import { hisseler, musteriVeMasin, sinaqAppi } from './komek/app.mjs';
import { saxtaFetch, sehifeAc } from './komek/dom.mjs';

const dincel = async () => { for (let i = 0; i < 5; i += 1) await novbe(); };

function sehife(t, secim) {
  const app = sinaqAppi(t, secim);
  const { document, gorunur } = sehifeAc();
  const sorgu = sorguQur(saxtaFetch(app));
  bildirisQur(document);
  const lovhe = lovheQur(document, { sorgu });
  const sutun = (merhele) => document.querySelectorAll(`[data-merhele="${merhele}"] .kart h3`).map((h) => h.textContent);
  return { app, document, gorunur, sorgu, lovhe, sutun, id: (ad) => document.getElementById(ad) };
}

function sifarisli(t) {
  const s = sehife(t);
  const { masin } = musteriVeMasin(s.app);
  return { ...s, sifaris: s.app.sifarisler.qebul({ masinId: masin.id, sikayet: '<b>səs</b>' }) };
}

describe('lövhə', () => {
  it('kart öz mərhələsinin sütununda görünür', async (t) => {
    const { lovhe, sutun, document } = sifarisli(t);
    await lovhe.yenile();
    assert.deepEqual(sutun('qebul'), ['10-AA-111']);
    assert.deepEqual(sutun('temirde'), []);
    assert.equal(document.querySelector('[data-merhele="qebul"] .say').textContent, '1');
    assert.equal(document.querySelector('.kart__sikayet').textContent, '<b>səs</b>');
  });

  it('düymə sifarişi növbəti mərhələyə keçirir', async (t) => {
    const { app, lovhe, sutun, document, sifaris } = sifarisli(t);
    await lovhe.yenile();
    document.querySelector('[data-emeliyyat="irelile"]').click();
    await dincel();
    assert.deepEqual(sutun('diaqnoz'), ['10-AA-111']);
    document.querySelector('[data-emeliyyat="gozlet"]').click();
    await dincel();
    assert.equal(app.sifarisler.tap(sifaris.id).merhele, 'hisse_gozleyir');
  });

  it('başqası dəyişibsə, lövhə özü təzələnir və xəbər verir', async (t) => {
    const { app, lovhe, sutun, sifaris, gorunur, id } = sifarisli(t);
    await lovhe.yenile();
    app.sifarisler.merheleDeyis(sifaris.id, 'temirde');
    await lovhe.irelile(sifaris.id);
    assert.deepEqual(sutun('temirde'), ['10-AA-111']);
    assert.match(id('mesaj').textContent, /lövhə təzələndi/);
    assert.ok(gorunur(id('mesaj')));
  });

  it('olmaz keçiddə serverin izahı göstərilir', async (t) => {
    const { lovhe, sifaris, id } = sifarisli(t);
    await lovhe.yenile();
    await lovhe.kecir(sifaris.id, 'verildi');
    assert.equal(id('mesaj').textContent, 'Sifarişi bu mərhələyə keçirmək olmaz.');
  });
});

describe('gecikmə bildirişi', () => {
  it('gecikən maşın zolaqda və başlıqda sayılır', async (t) => {
    const { app, lovhe, document, gorunur, id } = sifarisli(t);
    app.vaxtQoy('2026-03-09T10:00');
    await lovhe.yenile();
    assert.equal(id('bildiris').textContent, '1 maşın gecikir: 10-AA-111');
    assert.ok(gorunur(id('bildiris')));
    assert.equal(document.title, '(1) Lövhə');
  });

  it('gecikən yoxdursa, zolaq görünmür', async (t) => {
    const { lovhe, document, gorunur, id } = sifarisli(t);
    await lovhe.yenile();
    assert.equal(gorunur(id('bildiris')), false);
    assert.equal(document.title, 'Lövhə');
  });
});

describe('qəbul forması', () => {
  const doldur = (document, deyerler) => {
    for (const [ad, deyer] of Object.entries(deyerler)) document.querySelector(`#qebul-forma [name="${ad}"]`).value = deyer;
  };

  it('forma sifariş açır, sahələr boşalır, kart lövhəyə düşür', async (t) => {
    const { app, document, sorgu, lovhe, sutun, id } = sehife(t);
    qebulFormasiQur(document, { sorgu, lovhe });
    doldur(document, { ad: 'Orxan', telefon: '070 300 20 10', nomre: '90ok555', marka: 'Kia', km: '42000', novu: 'eylec' });
    id('qebul-forma').dispatchEvent({ type: 'submit' });
    await dincel();
    assert.deepEqual(sutun('qebul'), ['90-OK-555']);
    const s = app.sifarisler.tap(1);
    assert.deepEqual([s.usta, s.gelis_km], ['Rauf', 42_000]);
    assert.equal(document.querySelector('[name="telefon"]').value, '');
  });

  it('düz yazılmayan sahənin yanında xəta çıxır', async (t) => {
    const { document, sorgu, lovhe, gorunur } = sehife(t);
    const forma = qebulFormasiQur(document, { sorgu, lovhe });
    doldur(document, { ad: 'Orxan', telefon: '12', nomre: '90ok555', marka: 'Kia' });
    assert.equal(await forma.gonder(), null);
    assert.ok(gorunur(document.querySelector('[data-xeta="telefon"]')));
    assert.equal(gorunur(document.querySelector('[data-xeta="ad"]')), false);
    assert.equal(document.querySelector('[name="telefon"]').value, '12');
  });
});

describe('axtarış qutusu', () => {
  it('nəticələr növü ilə göstərilir, boş sorğuda gizlənir', async (t) => {
    const { app, document, sorgu, gorunur, id } = sehife(t);
    hisseler(app);
    const qutu = axtarisQutusuQur(document, { sorgu });
    await qutu.axtar('yağ');
    assert.equal(id('neticeler').textContent, 'Hissə Yağ filtri');
    assert.ok(gorunur(id('neticeler')));
    await qutu.axtar('');
    assert.equal(gorunur(id('neticeler')), false);
  });

  it('gec gələn köhnə cavab təzəni əvəz etmir', async () => {
    const { document } = sehifeAc();
    const cavablar = {};
    const sorgu = (_, yol) => new Promise((hell) => { cavablar[yol.at(-1)] = hell; });
    const qutu = axtarisQutusuQur(document, { sorgu });
    const kohne = qutu.axtar('a');
    const teze = qutu.axtar('b');
    cavablar.b([{ nov: 'hisse', id: '2', basliq: 'təzə' }]);
    cavablar.a([{ nov: 'hisse', id: '1', basliq: 'köhnə' }]);
    await Promise.all([kohne, teze]);
    assert.equal(document.getElementById('neticeler').textContent, 'Hissə təzə');
  });
});
