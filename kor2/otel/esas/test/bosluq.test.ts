import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bronVer, sinaqOteli, xetaKodu, yerlesdir, yolaSal } from './komek.ts';

describe('boş otaqlar', () => {
  it('bron olmayan günlərdə bütün otaqlar boşdur', () => {
    const { bosluq } = sinaqOteli();
    assert.equal(bosluq.bosSay('standart', '2026-03-10', '2026-03-12'), 3);
    assert.equal(bosluq.bosSay('aile', '2026-03-10', '2026-03-12'), 1);
  });

  it('çıxış günü otaq yeni qonağa satılır', () => {
    const otel = sinaqOteli();
    bronVer(otel, { nov: 'aile', giris: '2026-03-10', cixis: '2026-03-12' });
    assert.equal(bronVer(otel, { nov: 'aile', giris: '2026-03-12', cixis: '2026-03-13' }).hal, 'tesdiq');
  });

  it('bir gecəsi dolu olan qalma satılmır', () => {
    const otel = sinaqOteli();
    bronVer(otel, { nov: 'aile', giris: '2026-03-14', cixis: '2026-03-15' });
    assert.throws(() => bronVer(otel, { nov: 'aile', giris: '2026-03-12', cixis: '2026-03-17' }), xetaKodu('yer_yoxdur'));
    assert.equal(otel.bosluq.bosSay('aile', '2026-03-12', '2026-03-14'), 1);
  });

  it('ödəniş gözləyən bron da yeri tutur', () => {
    const otel = sinaqOteli();
    bronVer(otel, { nov: 'aile', ilkinOdenis: true });
    assert.throws(() => bronVer(otel, { nov: 'aile' }), xetaKodu('yer_yoxdur'));
  });

  it('ləğv olunan bronun yeri boşalır', () => {
    const otel = sinaqOteli();
    const { kod } = bronVer(otel, { nov: 'aile' });
    otel.bronlar.legvEt(kod);
    assert.equal(bronVer(otel, { nov: 'aile' }).hal, 'tesdiq');
  });

  it('təmirdəki otaq satılmır', () => {
    const otel = sinaqOteli();
    otel.baza.prepare("UPDATE otaq SET hal = 'xarab' WHERE nomre = '301'").run();
    assert.throws(() => bronVer(otel, { nov: 'aile', giris: '2026-05-04', cixis: '2026-05-05' }), xetaKodu('yer_yoxdur'));
  });

  it('bu gün çirkli olan otaq gələn həftəyə satılır', () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel, { nov: 'aile' });
    yolaSal(otel, bron);
    assert.equal(otel.bosluq.bosSay('aile', '2026-03-17', '2026-03-19'), 1);
    assert.equal(bronVer(otel, { nov: 'aile', giris: '2026-03-17', cixis: '2026-03-19' }).hal, 'tesdiq');
  });

  it('uzadılan qalmanın gecələri başqasına satılmır', () => {
    const otel = sinaqOteli();
    const { kod } = yerlesdir(otel, { nov: 'aile' });
    otel.bronlar.uzat(kod, '2026-03-14');
    assert.throws(() => bronVer(otel, { nov: 'aile', giris: '2026-03-12', cixis: '2026-03-13' }), xetaKodu('yer_yoxdur'));
  });

  it('təqvim hər gün üçün boş sayı göstərir', () => {
    const otel = sinaqOteli();
    bronVer(otel, { giris: '2026-03-11', cixis: '2026-03-13' });
    bronVer(otel, { giris: '2026-03-12', cixis: '2026-03-13' });
    bronVer(otel, { nov: 'deluks', giris: '2026-03-10', cixis: '2026-03-11' });
    assert.deepEqual(otel.bosluq.teqvim(['standart', 'deluks'], '2026-03-10', 4), [
      { gun: '2026-03-10', bos: { standart: 3, deluks: 1 } },
      { gun: '2026-03-11', bos: { standart: 2, deluks: 2 } },
      { gun: '2026-03-12', bos: { standart: 1, deluks: 2 } },
      { gun: '2026-03-13', bos: { standart: 3, deluks: 2 } },
    ]);
  });
});
