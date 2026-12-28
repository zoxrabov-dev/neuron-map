import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Bron } from '../src/baza/anbar.ts';
import { geceAuditi } from '../src/gece/audit.ts';
import { gunHesabati, hesabatMetni } from '../src/gece/hesabat.ts';
import { bronVer, sinaqOteli, yerlesdir, yolaSal, type SinaqOteli } from './komek.ts';

const hesab = (otel: SinaqOteli, bron: Bron) =>
  otel.folio.setirler(bron.id).map((s) => `${s.gun} ${s.nov} ${s.mebleg}`);

describe('gecə auditi', () => {
  it('hər gecə üçün otaq haqqı və rüsum yazılır', () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel, { nefer: 2 });
    geceAuditi(otel);
    geceAuditi(otel);
    assert.deepEqual(hesab(otel, bron), [
      '2026-03-10 otaq 9000',
      '2026-03-10 rusum 400',
      '2026-03-11 otaq 9000',
      '2026-03-11 rusum 400',
    ]);
  });

  it('audit iş gününü irəli çəkir', () => {
    const otel = sinaqOteli();
    geceAuditi(otel);
    assert.equal(otel.anbar.isGunu(), '2026-03-11');
  });

  it('keçmiş gün üçün təkrar audit haqqı ikiləmir', () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel);
    geceAuditi(otel);
    geceAuditi(otel, '2026-03-10');
    assert.equal(otel.anbar.isGunu(), '2026-03-11');
    assert.deepEqual(hesab(otel, bron), ['2026-03-10 otaq 9000', '2026-03-10 rusum 200']);
  });

  it('gəlməyən qonağa birinci gecənin haqqı yazılır', () => {
    const otel = sinaqOteli();
    const bron = bronVer(otel);
    geceAuditi(otel);
    assert.equal(otel.anbar.bronId(bron.id).hal, 'gelmedi');
    assert.deepEqual(hesab(otel, bron), ['2026-03-10 cerime 9000']);
  });

  it('ödəniş gözləyən bron gəlməyən sayılmır', () => {
    const otel = sinaqOteli();
    const bron = bronVer(otel, { ilkinOdenis: true });
    geceAuditi(otel);
    assert.equal(otel.anbar.bronId(bron.id).hal, 'gozleyir');
    assert.deepEqual(hesab(otel, bron), []);
  });

  it('qalmasını uzadan qonaq əlavə gecəni də ödəyir', () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel, { cixis: '2026-03-11' });
    geceAuditi(otel);
    otel.bronlar.uzat(bron.kod, '2026-03-12');
    geceAuditi(otel);
    assert.deepEqual(hesab(otel, bron).filter((s) => s.includes('otaq')), ['2026-03-10 otaq 9000', '2026-03-11 otaq 9000']);
  });

  it('çıxış günü keçəndən sonra qalan qonağa günün qiyməti yazılır', () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel, { giris: '2026-03-10', cixis: '2026-03-11' });
    otel.anbar.isGunuQoy('2026-03-13');
    geceAuditi(otel);
    assert.deepEqual(hesab(otel, bron), ['2026-03-13 otaq 10400', '2026-03-13 rusum 200']);
  });
});

describe('günün hesabatı', () => {
  it('dolu otaqlar, gəlir və orta qiymət hesablanır', () => {
    const otel = sinaqOteli();
    yerlesdir(otel);
    const { kod } = yerlesdir(otel, { nov: 'aile', nefer: 4 });
    otel.folio.xidmetYaz(kod, 'restoran', 5000, 'Nahar');
    const { otaq, dolu, gelir, orta } = geceAuditi(otel);
    assert.deepEqual({ otaq, dolu, gelir, orta }, { otaq: 6, dolu: 2, gelir: 34000, orta: 14000 });
  });

  it('ləğvlər və gəlməyənlər günə görə sayılır', () => {
    const otel = sinaqOteli();
    otel.bronlar.legvEt(bronVer(otel).kod);
    otel.bronlar.legvEt(bronVer(otel, { giris: '2026-03-20', cixis: '2026-03-21' }).kod);
    bronVer(otel);
    const dunen = geceAuditi(otel);
    assert.deepEqual([dunen.legv, dunen.gelmeyen], [2, 1]);
    const bugun = geceAuditi(otel);
    assert.deepEqual([bugun.legv, bugun.gelmeyen], [0, 0]);
  });

  it('gecə auditdən əvvəlki ləğv dünənə yazılır', () => {
    const otel = sinaqOteli();
    const { kod } = bronVer(otel, { giris: '2026-03-20', cixis: '2026-03-21' });
    otel.saat.qoy('2026-03-11T01:20');
    otel.bronlar.legvEt(kod);
    assert.equal(geceAuditi(otel).legv, 1);
  });

  it('hesabatın mətnində doluluq faizlə yazılır', () => {
    const otel = sinaqOteli();
    yolaSal(otel, yerlesdir(otel));
    yerlesdir(otel);
    yerlesdir(otel);
    geceAuditi(otel);
    const metn = hesabatMetni(gunHesabati(otel.baza, '2026-03-10'), otel.lugat);
    assert.match(metn, /^Doluluq: 33% \(2\/6\)$/m);
    assert.match(metn, /^Orta gecə qiyməti: 90,00 ₼$/m);
    assert.match(hesabatMetni(gunHesabati(otel.baza, '2026-03-10'), otel.lugat, 'en'), /^Occupancy: 33% \(2\/6\)$/m);
  });
});
