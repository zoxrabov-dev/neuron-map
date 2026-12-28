import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { kodDuzgun, kodTemizle, kodYarat } from '../src/bron/kod.ts';
import { bronVer, sinaqOteli, xetaKodu, yerlesdir } from './komek.ts';

describe('bron', () => {
  it('yaradılan bron kodu ilə tapılır', () => {
    const otel = sinaqOteli();
    const { kod } = bronVer(otel, { ad: 'Rəşad Quliyev', nefer: 2 });
    const bron = otel.anbar.bronTap(kod);
    assert.equal(bron.ad, 'Rəşad Quliyev');
    assert.equal(bron.hal, 'tesdiq');
    assert.equal(bron.yekun, 18000);
  });

  it('olmayan kod xəta verir', () => {
    assert.throws(() => sinaqOteli().anbar.bronTap('QL-AAAAA'), xetaKodu('bron_tapilmadi'));
  });

  it('keçmiş günə bron olmur', () => {
    assert.throws(() => bronVer(sinaqOteli(), { giris: '2026-03-09' }), xetaKodu('tarix_yanlis'));
  });

  it('çıxış girişdən sonra olmalıdır', () => {
    const otel = sinaqOteli();
    assert.throws(() => bronVer(otel, { giris: '2026-03-12', cixis: '2026-03-12' }), xetaKodu('tarix_yanlis'));
    assert.throws(() => bronVer(otel, { cixis: '2026-02-30' }), xetaKodu('tarix_yanlis'));
  });

  it('otağın tutumundan çox nəfər yazılmır', () => {
    const otel = sinaqOteli();
    assert.throws(() => bronVer(otel, { nov: 'standart', nefer: 3 }), xetaKodu('tutum_asilib'));
    assert.equal(bronVer(otel, { nov: 'aile', nefer: 5 }).nefer, 5);
  });

  it('təkrar gələn qonaq ikinci dəfə yazılmır', () => {
    const otel = sinaqOteli();
    const telefon = '+994501112233';
    const bir = bronVer(otel, { telefon, ad: 'Leyla', eposta: 'leyla@example.com' });
    const iki = bronVer(otel, { telefon, ad: 'Leyla Əliyeva', giris: '2026-05-04', cixis: '2026-05-05' });
    assert.equal(iki.qonaq_id, bir.qonaq_id);
    assert.equal(iki.ad, 'Leyla Əliyeva');
    assert.equal(iki.eposta, 'leyla@example.com');
  });

  it('tarix dəyişəndə qiymət yenidən hesablanır', () => {
    const otel = sinaqOteli();
    const { kod } = bronVer(otel);
    const bron = otel.bronlar.tarixDeyis(kod, '2026-03-23', '2026-03-24');
    assert.equal(bron.giris, '2026-03-23');
    assert.equal(bron.yekun, 13500);
  });

  it('tarix dəyişəndə bron öz yerinə mane olmur', () => {
    const otel = sinaqOteli();
    const { kod } = bronVer(otel, { nov: 'aile' });
    assert.equal(otel.bronlar.tarixDeyis(kod, '2026-03-11', '2026-03-13').cixis, '2026-03-13');
  });

  it('qalma uzadılanda çıxış günü və məbləğ dəyişir', () => {
    const otel = sinaqOteli();
    const { kod } = yerlesdir(otel);
    const bron = otel.bronlar.uzat(kod, '2026-03-13');
    assert.equal(bron.cixis, '2026-03-13');
    assert.equal(bron.yekun, 27000);
    assert.throws(() => otel.bronlar.uzat(kod, '2026-03-13'), xetaKodu('tarix_yanlis'));
  });
});

describe('ləğv', () => {
  it('vaxtında ləğv pulsuzdur', () => {
    const otel = sinaqOteli();
    const { kod } = bronVer(otel, { giris: '2026-03-12', cixis: '2026-03-14' });
    const { bron, cerime } = otel.bronlar.legvEt(kod);
    assert.equal(bron.hal, 'legv');
    assert.equal(cerime, 0);
  });

  it('girişə az qalmış ləğvdə birinci gecə tutulur', () => {
    const otel = sinaqOteli();
    const { kod, id } = bronVer(otel, { giris: '2026-03-11', cixis: '2026-03-14' });
    assert.equal(otel.bronlar.legvEt(kod).cerime, 9000);
    assert.equal(otel.folio.qaliq(id), 9000);
  });

  it('ləğv olunmuş bron ikinci dəfə ləğv olunmur', () => {
    const otel = sinaqOteli();
    const { kod } = bronVer(otel);
    otel.bronlar.legvEt(kod);
    assert.throws(() => otel.bronlar.legvEt(kod), xetaKodu('hal_uygun_deyil'));
  });
});

describe('ilkin ödəniş', () => {
  it('birinci gecə ödənəndə bron təsdiqlənir', () => {
    const otel = sinaqOteli();
    const { id, hal } = bronVer(otel, { ilkinOdenis: true });
    assert.equal(hal, 'gozleyir');
    otel.odenis.al(id, { usul: 'kart', mebleg: 9000 });
    assert.equal(otel.anbar.bronId(id).hal, 'tesdiq');
  });

  it('az ödəniş bronu təsdiqləmir', () => {
    const otel = sinaqOteli();
    const { id } = bronVer(otel, { ilkinOdenis: true });
    otel.odenis.al(id, { usul: 'kart', mebleg: 5000 });
    assert.equal(otel.anbar.bronId(id).hal, 'gozleyir');
  });
});

describe('bron kodu', () => {
  it('bir hərfi səhv yazılan kod tutulur', () => {
    const kod = kodYarat((hedd) => 7 % hedd);
    assert.ok(kodDuzgun(kod));
    assert.ok(!kodDuzgun(kod.replace('H', 'K')));
  });

  it('qonaq kodu boşluqla və kiçik hərflə yaza bilər', () => {
    const kod = kodYarat();
    assert.equal(kodTemizle(` ${kod.toLowerCase().replace('-', ' ')} `), kod);
    assert.equal(kodTemizle(kod.slice(3)), kod);
  });
});
