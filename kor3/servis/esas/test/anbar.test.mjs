import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { hazirEt, hisseler, musteriVeMasin, sinaqAppi } from './komek/app.mjs';

function hazirliq(t) {
  const app = sinaqAppi(t);
  hisseler(app);
  const { masin } = musteriVeMasin(app);
  const { id } = app.sifarisler.qebul({ masinId: masin.id });
  return { app, id, anbar: app.anbar };
}

describe('qalıq və rezerv', () => {
  it('rezerv boş sayı azaldır, rəfdəki sayı yox', (t) => {
    const { app, id, anbar } = hazirliq(t);
    app.sifarisler.hisseElave(id, { kod: 'YF-01', say: 2 });
    const h = anbar.tap('YF-01');
    assert.equal(h.qaliq, 12);
    assert.equal(anbar.bos(h), 10);
  });

  it('çatmayan hissə rezerv olunmur', (t) => {
    const { app, id, anbar } = hazirliq(t);
    assert.throws(() => app.sifarisler.hisseElave(id, { kod: 'TK-77', say: 2 }), { kod: 'ANBARDA_YOX' });
    assert.equal(anbar.bos(anbar.tap('TK-77')), 1);
  });

  it('maşın hazır olanda hissə rəfdən çıxır', (t) => {
    const { app, id, anbar } = hazirliq(t);
    app.sifarisler.hisseElave(id, { kod: 'YF-01', say: 2 });
    hazirEt(app, id);
    const h = anbar.tap('YF-01');
    assert.deepEqual([h.qaliq, h.rezerv], [10, 0]);
  });

  it('ləğv olunan sifarişin hissəsi rəfə qayıdır', (t) => {
    const { app, id, anbar } = hazirliq(t);
    app.sifarisler.hisseElave(id, { kod: 'EB-20', say: 3 });
    app.sifarisler.merheleDeyis(id, 'legv');
    const h = anbar.tap('EB-20');
    assert.deepEqual([h.qaliq, anbar.bos(h)], [5, 5]);
  });

  it('mədaxil sayı və alış qiymətini təzələyir', (t) => {
    const { anbar } = hazirliq(t);
    const h = anbar.medaxil('EB-20', 4, 6500);
    assert.deepEqual([h.qaliq, h.alis], [9, 6500]);
    assert.equal(anbar.medaxil('EB-20', 1).alis, 6500);
  });

  it('azalan hissələr boş saya görə siyahılanır', (t) => {
    const { app, id, anbar } = hazirliq(t);
    app.sifarisler.hisseElave(id, { kod: 'EB-20', say: 5 });
    assert.deepEqual(anbar.azalanlar().map((h) => h.kod), ['EB-20', 'TK-77']);
  });

  it('düz olmayan hissə yazılmır', (t) => {
    const { anbar } = hazirliq(t);
    assert.throws(() => anbar.hisseYaz({ kod: 'X', ad: 'X', alis: -5 }), { kod: 'YANLIS' });
    assert.throws(() => anbar.medaxil('YF-01', 0), { kod: 'YANLIS' });
    assert.throws(() => anbar.tap('YOX-1'), { kod: 'TAPILMADI' });
  });
});

describe('sayım siyahısı', () => {
  it('ixrac olunan siyahı itkisiz geri yüklənir', (t) => {
    const { anbar } = hazirliq(t);
    const evvel = ['EB-20', 'TK-77', 'YF-01'].map((k) => ({ ...anbar.tap(k) }));
    assert.deepEqual(anbar.csvIdxal(anbar.csvIxrac()), { yazilan: 3, atilan: [] });
    assert.deepEqual(['EB-20', 'TK-77', 'YF-01'].map((k) => ({ ...anbar.tap(k) })), evvel);
  });

  it('sayımda düzəldilən say yazılır', (t) => {
    const { anbar } = hazirliq(t);
    const metn = anbar.csvIxrac().replace('Yağ filtri;12;', 'Yağ filtri;9;');
    anbar.csvIdxal(metn);
    assert.equal(anbar.tap('YF-01').qaliq, 9);
  });

  it('oxunmayan sətir atılır, qalanı yazılır', (t) => {
    const { anbar } = hazirliq(t);
    const { yazilan, atilan } = anbar.csvIdxal('kod;ad;qaliq;alis\nSA-1;Salon filtri;7;14,50\nSA-2;Hava filtri;çox;9,00\n');
    assert.equal(yazilan, 1);
    assert.deepEqual(atilan, ['SA-2;Hava filtri;çox;9,00']);
    assert.equal(anbar.tap('SA-1').alis, 1450);
  });
});
