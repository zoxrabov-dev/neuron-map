import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Bron } from '../src/baza/anbar.ts';
import { bronVer, sinaqOteli, yerlesdir, yolaSal, type SinaqOteli } from './komek.ts';

// Vaxtı çatan hər şeyi göndərir, qonağa gedən SMS-ləri qaytarır.
async function smsler(otel: SinaqOteli, bron: Bron): Promise<string[]> {
  await otel.novbe.isle();
  return otel.kuryer.smsler.filter((s) => s.kime === bron.telefon).map((s) => s.metn);
}

async function linkiAc(otel: SinaqOteli, metn: string) {
  const { pathname } = new URL(metn.match(/https:\S+/)![0]);
  return otel.marsrut.sorgu({ metod: 'GET', yol: pathname });
}

describe('qonağa gedən SMS', () => {
  it('bron təsdiqi kodla birlikdə gedir', async () => {
    const otel = sinaqOteli();
    const bron = bronVer(otel);
    const [tesdiq, ...qalan] = await smsler(otel, bron);
    assert.ok(tesdiq.includes(bron.kod));
    assert.match(tesdiq, /tesdiqlendi/);
    assert.equal(qalan.length, 0);
  });

  it('xarici qonağa ingiliscə yazılır', async () => {
    const otel = sinaqOteli();
    const [tesdiq] = await smsler(otel, bronVer(otel, { ad: 'John', dil: 'en' }));
    assert.match(tesdiq, /^John, your booking is confirmed: .* 10 Mar 2026 - 12 Mar 2026, total AZN 180\.00/);
  });

  it('bahalı bronun təsdiqi də bir SMS-ə sığır', async () => {
    const otel = sinaqOteli();
    const bron = bronVer(otel, { nov: 'aile', giris: '2026-04-06', cixis: '2026-04-13' });
    await otel.novbe.isle();
    const [sms] = otel.kuryer.smsler;
    assert.ok(bron.yekun > 100_000);
    assert.equal(sms.hisse, 1);
  });

  it('təsdiqdəki link qonağın səhifəsini açır', async () => {
    const otel = sinaqOteli();
    const bron = bronVer(otel);
    const [tesdiq] = await smsler(otel, bron);
    const sehife = await linkiAc(otel, tesdiq);
    assert.equal(sehife.status, 200);
    assert.equal((sehife.govde as { kod: string }).kod, bron.kod);
  });

  it('ingiliscə mesajdakı link də işləyir', async () => {
    const otel = sinaqOteli();
    const [tesdiq] = await smsler(otel, bronVer(otel, { dil: 'en' }));
    assert.equal((await linkiAc(otel, tesdiq)).status, 200);
  });

  it('ödəniş gözləyən qonağa təsdiq yox, ödəniş linki gedir', async () => {
    const otel = sinaqOteli();
    const bron = bronVer(otel, { ilkinOdenis: true });
    const [mesaj] = await smsler(otel, bron);
    assert.match(mesaj, /ilkin odenis gozleyir/);
    assert.equal((await linkiAc(otel, mesaj)).status, 200);

    otel.odenis.al(bron.id, { usul: 'kart', mebleg: 9000 });
    assert.equal((await smsler(otel, bron)).filter((m) => m.includes('tesdiqlendi')).length, 1);
  });

  it('ləğv mesajında cərimə yazılır', async () => {
    const otel = sinaqOteli();
    const bron = bronVer(otel);
    otel.bronlar.legvEt(bron.kod);
    assert.match((await smsler(otel, bron)).at(-1)!, /legv olundu\. Cerime: 90,00 AZN/);
  });

  it('təşəkkür mesajında faktura nömrəsi var', async () => {
    const otel = sinaqOteli();
    yolaSal(otel, yerlesdir(otel));
    const bron = yerlesdir(otel);
    const { faktura } = yolaSal(otel, bron);
    assert.equal(faktura, 2);
    assert.match((await smsler(otel, bron)).at(-1)!, /tesekkur edirik\. Faktura No 2\./);
  });

  it('gecə çıxan qonağa təşəkkür səhər gedir', async () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel);
    otel.saat.qoy('2026-03-10T23:15');
    yolaSal(otel, bron);
    assert.ok(!(await smsler(otel, bron)).some((m) => m.includes('tesekkur')));
    otel.saat.qoy('2026-03-11T09:00');
    assert.ok((await smsler(otel, bron)).some((m) => m.includes('tesekkur')));
  });

  it('gecə edilən bronun təsdiqi gözləmir', async () => {
    const otel = sinaqOteli('2026-03-10T23:40');
    assert.equal((await smsler(otel, bronVer(otel))).length, 1);
  });

  it('sabah gələnlərə xatırlatma gedir', async () => {
    const otel = sinaqOteli();
    const sabah = bronVer(otel, { giris: '2026-03-11' });
    const birisi = bronVer(otel, { giris: '2026-03-12', cixis: '2026-03-13' });
    assert.equal(otel.mesajlar.xatirlat('2026-03-11'), 1);
    assert.match((await smsler(otel, sabah)).at(-1)!, /sabah sizi gozleyirik/);
    assert.equal((await smsler(otel, birisi)).length, 1);
  });

  it('təsdiqlənməmiş bronun sahibinə xatırlatma getmir', async () => {
    const otel = sinaqOteli();
    const bron = bronVer(otel, { giris: '2026-03-11', ilkinOdenis: true });
    otel.mesajlar.xatirlat('2026-03-11');
    assert.ok(!(await smsler(otel, bron)).some((m) => m.includes('sabah')));
  });
});

describe('faktura məktubu', () => {
  async function mektub(sorgu: object) {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel, sorgu);
    otel.folio.xidmetYaz(bron.kod, 'minibar', 450, 'Su');
    otel.folio.xidmetYaz(bron.kod, 'restoran', 3200, 'Şam yeməyi');
    yolaSal(otel, bron);
    await otel.novbe.isle();
    return otel.kuryer.mektublar;
  }

  it('faktura qonağın e-poçtuna göndərilir', async () => {
    const [gonderilen] = await mektub({ eposta: 'aysel@example.com' });
    assert.equal(gonderilen.kime, 'aysel@example.com');
    assert.equal(gonderilen.movzu, 'Qala Otel: faktura № 1');
    assert.match(gonderilen.html, /<table/);
  });

  it('məktubun mətn variantında xidmətlər və yekun var', async () => {
    const [{ metn }] = await mektub({ eposta: 'aysel@example.com' });
    assert.match(metn, /^Faktura № 1$/m);
    assert.match(metn, /^Minibar\s+1\s+4,50 ₼$/m);
    assert.match(metn, /^Restoran\s+1\s+32,00 ₼$/m);
    assert.match(metn, /^Cəmi\s+36,50 ₼$/m);
  });

  it('e-poçtu olmayan qonağa məktub yazılmır', async () => {
    assert.deepEqual(await mektub({}), []);
  });
});
