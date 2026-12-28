import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { hisseler, musteriVeMasin, sinaqAppi } from './komek/app.mjs';

const adlar = (app, sorgu, secim) => app.axtaris.axtar(sorgu, secim).map((x) => x.basliq);

describe('axtarış', () => {
  it('maşın nömrəsi tireli və tiresiz tapılır', (t) => {
    const app = sinaqAppi(t);
    musteriVeMasin(app);
    assert.deepEqual(adlar(app, '10-aa-111'), ['10-AA-111 Toyota Corolla']);
    assert.deepEqual(adlar(app, '10aa1'), ['10-AA-111 Toyota Corolla']);
  });

  it('müştəri telefonun bir hissəsi ilə tapılır', (t) => {
    const app = sinaqAppi(t);
    musteriVeMasin(app);
    assert.deepEqual(adlar(app, '211 34'), ['Nigar Əliyeva']);
    assert.deepEqual(adlar(app, '2113456'), ['Nigar Əliyeva']);
  });

  it('azərbaycan hərfi olmayan klaviaturadan da tapılır', (t) => {
    const app = sinaqAppi(t);
    hisseler(app);
    musteriVeMasin(app);
    assert.deepEqual(adlar(app, 'eylec'), ['Əyləc bəndi']);
    assert.deepEqual(adlar(app, 'ELIYEVA'), ['Nigar Əliyeva']);
  });

  it('tam uyğun gələn söz yuxarıda çıxır', (t) => {
    const app = sinaqAppi(t);
    app.anbar.hisseYaz({ kod: 'K-1', ad: 'Amortizatorlar dəsti', qaliq: 2, alis: 100 });
    app.anbar.hisseYaz({ kod: 'K-2', ad: 'Ön amortizator', qaliq: 4, alis: 100 });
    app.anbar.hisseYaz({ kod: 'K-3', ad: 'Aramortizator rezini', qaliq: 9, alis: 100 });
    assert.deepEqual(adlar(app, 'amortizator'), ['Ön amortizator', 'Amortizatorlar dəsti', 'Aramortizator rezini']);
  });

  it('bütün sözlər tapılmalıdır, növ süzülə bilər', (t) => {
    const app = sinaqAppi(t);
    hisseler(app);
    musteriVeMasin(app);
    assert.deepEqual(adlar(app, 'yag filtri'), ['Yağ filtri']);
    assert.deepEqual(adlar(app, 'yag corolla'), []);
    assert.deepEqual(adlar(app, 'nigar', { nov: 'hisse' }), []);
  });

  it('təzə gələn hissə və müştəri dərhal axtarışa düşür', (t) => {
    const app = sinaqAppi(t);
    assert.deepEqual(adlar(app, 'radiator'), []);
    app.anbar.hisseYaz({ kod: 'RD-1', ad: 'Radiator', qaliq: 1, alis: 9000 });
    app.musteriler.qeydiyyat({ ad: 'Radik', telefon: '0559998877' });
    assert.deepEqual(adlar(app, 'radi'), ['Radiator', 'Radik']);
  });

  it('boş sorğu boş qayıdır, say həddi gözlənir', (t) => {
    const app = sinaqAppi(t);
    for (let i = 1; i <= 4; i += 1) app.anbar.hisseYaz({ kod: `S-${i}`, ad: `Şam ${i}`, qaliq: 8, alis: 500 });
    assert.deepEqual(adlar(app, '  '), []);
    assert.deepEqual(adlar(app, 'şam', { say: 2 }), ['Şam 1', 'Şam 2']);
  });
});
