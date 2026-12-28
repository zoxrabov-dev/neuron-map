import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { icra, smsEmri } from '../src/emr/emrler.ts';
import { YOLLAR } from '../src/veb/unvanlar.ts';
import { bronVer, sinaqOteli, xetaKodu, yerlesdir } from './komek.ts';

describe('əmrlər', () => {
  it('resepsion qonağı terminaldan yerləşdirib yola salır', () => {
    const otel = sinaqOteli();
    const kod = icra(otel, 'bron "Aysel Məmmədova" +994501112233 standart 2026-03-10 2026-03-11 2').split(' ')[0];
    assert.equal(icra(otel, `giris ${kod} 102`), 'Aysel Məmmədova: otaq 102');
    icra(otel, `minibar ${kod} 4,50 "Su"`);
    icra(otel, 'audit');
    otel.saat.qoy('2026-03-11T10:30');
    assert.match(icra(otel, `qaliq ${kod}`), /98,50 ₼/);
    assert.throws(() => icra(otel, `cixis ${kod}`), xetaKodu('borc_var'));
    icra(otel, `odenis ${kod} 100 kart`);
    assert.equal(icra(otel, `cixis ${kod}`), 'Aysel Məmmədova: faktura № 1, qaytarıldı 1,50 ₼');
  });

  it('çatmayan söz olanda düzgün yazılış göstərilir', () => {
    const otel = sinaqOteli();
    assert.throws(() => icra(otel, 'uzat QL-AAAAA'), (xeta: any) => xeta.melumat.istifade.startsWith('uzat <kod>'));
  });

  it('naməlum əmr xəta verir', () => {
    for (const setir of ['sil hamısı', 'toString', '']) {
      assert.throws(() => icra(sinaqOteli(), setir), xetaKodu('emr_yoxdur'));
    }
  });

  it('məbləğ vergüllə, nöqtə ilə və boşluqla yazıla bilər', () => {
    const otel = sinaqOteli();
    const { id, kod } = bronVer(otel);
    for (const yazi of ['12,50', '13.5', '20', '"1 012,50"']) icra(otel, `odenis ${kod} ${yazi}`);
    assert.equal(otel.folio.odenilib(id), 1250 + 1350 + 2000 + 101250);
    assert.throws(() => icra(otel, `odenis ${kod} on`), xetaKodu('mebleg_yanlis'));
  });

  it('qiymət əmrindən sonra gecə yeni qiymətlə satılır', () => {
    const otel = sinaqOteli();
    assert.equal(bronVer(otel, { giris: '2026-05-28', cixis: '2026-05-29' }).yekun, 9000);
    icra(otel, 'qiymet standart 2026-05-28 150');
    assert.equal(bronVer(otel, { giris: '2026-05-28', cixis: '2026-05-29' }).yekun, 15000);
  });

  it('iki dost hesabı bölüb ödəyir', () => {
    const otel = sinaqOteli();
    const { id, kod } = yerlesdir(otel);
    icra(otel, `minibar ${kod} 7,01 "Şokolad"`);
    assert.match(icra(otel, `bolusdur ${kod} 2`), /2 ödəniş/);
    assert.equal(otel.folio.qaliq(id), 0);
  });

  it('kassa ixracı əmri günün ödənişlərini verir', () => {
    const otel = sinaqOteli();
    const { kod } = bronVer(otel);
    icra(otel, `odenis ${kod} 40`);
    assert.match(icra(otel, 'ixrac kassa 2026-03-10'), new RegExp(`${kod};nagd;40,00;`));
  });
});

describe('qonağın SMS-i', () => {
  const telefon = '+994501112233';

  it('qalığını öyrənir', () => {
    const otel = sinaqOteli();
    const { id, kod } = bronVer(otel, { telefon });
    otel.folio.setirYaz(id, '2026-03-10', 'cerime', 1250);
    assert.equal(smsEmri(otel, telefon, `qalıq ${kod}`), `${kod}: qalıq 12,50 ₼.`);
  });

  it('bronu öz dilində ləğv edir', () => {
    const otel = sinaqOteli();
    const { kod } = bronVer(otel, { telefon, dil: 'en', giris: '2026-04-01', cixis: '2026-04-02' });
    assert.equal(smsEmri(otel, telefon, `cancel ${kod.toLowerCase()}`), `${kod} is cancelled. Fee: AZN 0.00.`);
    assert.equal(otel.anbar.bronTap(kod).hal, 'legv');
  });

  it('başqasının bronuna əl vurmaq olmur', () => {
    const otel = sinaqOteli();
    bronVer(otel, { telefon });
    const { kod } = bronVer(otel);
    assert.match(smsEmri(otel, telefon, `LEGV ${kod}`), /^Başa düşmədik/);
    assert.equal(otel.anbar.bronTap(kod).hal, 'tesdiq');
  });

  it('mümkün olmayan əmrin səbəbi yazılır', () => {
    const otel = sinaqOteli();
    const { kod } = bronVer(otel, { telefon });
    otel.bronlar.legvEt(kod);
    assert.match(smsEmri(otel, telefon, `ləğv ${kod}`), /ləğv|olmaz/);
  });

  it('SMS ünvanı cavabı qaytarır', async () => {
    const otel = sinaqOteli();
    const { kod } = bronVer(otel, { telefon });
    const govde = JSON.stringify({ kimden: telefon, metn: `QALIQ ${kod}` });
    const cavab = await otel.marsrut.sorgu({ metod: 'POST', yol: YOLLAR.sms, govde });
    assert.deepEqual(cavab, { status: 200, govde: { cavab: `${kod}: qalıq 0,00 ₼.` } });
  });
});
