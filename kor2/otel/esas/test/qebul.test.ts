import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cixisEt, girisEt } from '../src/qebul/qebul.ts';
import { bronVer, hesabiBagla, sinaqOteli, xetaKodu, yazilmayanQovluq, yerlesdir, yolaSal } from './komek.ts';

describe('giriş', () => {
  it('qonağa aşağı mərtəbədən boş otaq verilir', () => {
    const otel = sinaqOteli();
    assert.equal(yerlesdir(otel).otaq_nomre, '101');
    assert.equal(yerlesdir(otel).otaq_nomre, '102');
  });

  it('çirkli otaq verilmir', () => {
    const otel = sinaqOteli();
    otel.baza.prepare("UPDATE otaq SET hal = 'cirkli' WHERE nomre = '101'").run();
    assert.equal(yerlesdir(otel).otaq_nomre, '102');
  });

  it('qonaq istədiyi otağı ala bilər, dolu otağı yox', () => {
    const otel = sinaqOteli();
    assert.equal(girisEt(otel, bronVer(otel).kod, '103').otaq_nomre, '103');
    assert.throws(() => girisEt(otel, bronVer(otel).kod, '103'), xetaKodu('otaq_hazir_deyil'));
  });

  it('günündən əvvəl gələn qonaq qeyd olunmur', () => {
    const otel = sinaqOteli();
    const { kod } = bronVer(otel, { giris: '2026-03-11' });
    assert.throws(() => girisEt(otel, kod), xetaKodu('gun_uygun_deyil'));
  });

  it('ödəniş gözləyən bronla giriş yoxdur', () => {
    const otel = sinaqOteli();
    const { kod } = bronVer(otel, { ilkinOdenis: true });
    assert.throws(() => girisEt(otel, kod), xetaKodu('hal_uygun_deyil'));
  });
});

describe('çıxış', () => {
  it('borcu olan qonaq hesabı bağlamadan çıxa bilmir', () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel);
    otel.folio.xidmetYaz(bron.kod, 'restoran', 3200, 'Şam yeməyi');
    assert.throws(() => cixisEt(otel, bron.kod), xetaKodu('borc_var'));
    assert.equal(otel.anbar.bronId(bron.id).hal, 'iceride');
  });

  it('hesabı bağlayan qonaq faktura ilə çıxır', () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel);
    otel.folio.xidmetYaz(bron.kod, 'restoran', 3200, 'Şam yeməyi');
    const netice = yolaSal(otel, bron);
    assert.equal(netice.bron.hal, 'cixib');
    assert.equal(netice.faktura, 1);
    assert.equal(netice.geri, 0);
  });

  it('əvvəlcədən ödəyib tez gedən qonağa qalan pul qaytarılır', () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel);
    otel.odenis.al(bron.id, { usul: 'kart', mebleg: 18000 });
    otel.folio.xidmetYaz(bron.kod, 'minibar', 500, 'Su');
    assert.equal(cixisEt(otel, bron.kod).geri, 17500);
    assert.equal(otel.folio.odenilib(bron.id), 500);
  });

  it('gec çıxana gecənin yarısı yazılır', () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel, { cixis: '2026-03-11' });
    otel.anbar.isGunuQoy('2026-03-11');
    otel.saat.qoy('2026-03-11T15:30');
    otel.odenis.al(bron.id, { usul: 'nagd', mebleg: 4500 });
    cixisEt(otel, bron.kod);
    assert.deepEqual(otel.folio.setirler(bron.id).map((s) => [s.nov, s.mebleg]), [['gec_cixis', 4500]]);
  });

  it('günortaya qədər çıxan əlavə ödəmir', () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel, { cixis: '2026-03-11' });
    otel.anbar.isGunuQoy('2026-03-11');
    otel.saat.qoy('2026-03-11T12:00');
    cixisEt(otel, bron.kod);
    assert.equal(otel.folio.cemi(bron.id), 0);
  });

  it('faktura yazıla bilməsə, çıxış da baş tutmur', () => {
    const otel = sinaqOteli('2026-03-10T14:05', { arxiv: { qovluq: yazilmayanQovluq() } });
    const bron = yerlesdir(otel);
    hesabiBagla(otel, bron);
    assert.throws(() => cixisEt(otel, bron.kod));
    assert.equal(otel.anbar.bronId(bron.id).hal, 'iceride');
    assert.equal(otel.temizlik.siyahi().length, 0);
  });
});
