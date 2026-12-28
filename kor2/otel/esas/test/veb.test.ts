import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { geceAuditi } from '../src/gece/audit.ts';
import { cixisEt } from '../src/qebul/qebul.ts';
import { YOLLAR } from '../src/veb/unvanlar.ts';
import { imzaDuz, imzala } from '../src/veb/webhook.ts';
import { bronVer, imzali, sinaqOteli, yerlesdir, yolaSal, type SinaqOteli } from './komek.ts';

const ac = (otel: SinaqOteli, yol: string, basliqlar = {}) =>
  otel.marsrut.sorgu({ metod: 'GET', yol, basliqlar }) as Promise<{ status: number; govde: any }>;

const kodla = (yol: string, kod: string) => yol.replace(':kod', kod);

const SAYT_BRONU = {
  ad: 'Nərgiz Hüseynova',
  telefon: '+994551234567',
  nov: 'deluks',
  giris: '2026-03-12',
  cixis: '2026-03-14',
  nefer: 2,
};

const saytdan = (otel: SinaqOteli, bron: object = SAYT_BRONU) =>
  otel.marsrut.sorgu({ metod: 'POST', yol: YOLLAR.bron, govde: JSON.stringify(bron) }) as Promise<{ status: number; govde: any }>;

describe('sayt', () => {
  it('saytdan edilən bron ödəniş gözləyir', async () => {
    const otel = sinaqOteli();
    const { status, govde } = await saytdan(otel);
    assert.equal(status, 201);
    assert.equal(govde.hal, 'gozleyir');
    assert.equal(new URL(govde.odenis).searchParams.get('mebleg'), '301.00');
    assert.equal(otel.anbar.bronTap(govde.kod).ad, 'Nərgiz Hüseynova');
  });

  it('boş otaq qalmayanda 409 qayıdır', async () => {
    const otel = sinaqOteli();
    await saytdan(otel);
    await saytdan(otel, { ...SAYT_BRONU, telefon: '+994551234568' });
    const { status, govde } = await saytdan(otel, { ...SAYT_BRONU, telefon: '+994551234569' });
    assert.equal(status, 409);
    assert.equal(govde.metn, 'Bu günlərə boş otaq yoxdur.');
  });

  it('səhv tarix 400 verir', async () => {
    assert.equal((await saytdan(sinaqOteli(), { ...SAYT_BRONU, cixis: '2026-03-12' })).status, 400);
  });

  it('olmayan ünvan və bron 404 verir, izah brauzerin dilindədir', async () => {
    const otel = sinaqOteli();
    assert.equal((await ac(otel, '/yoxdur')).status, 404);
    const cavab = await ac(otel, kodla(YOLLAR.qonaq, 'QL-AAAAA'), { 'accept-language': 'en-US,en' });
    assert.equal(cavab.status, 404);
    assert.equal(cavab.govde.metn, 'Booking not found: QL-AAAAA');
  });

  it('qonaq səhifəsi halı və qalan məbləği göstərir', async () => {
    const otel = sinaqOteli();
    const bron = bronVer(otel, { ad: 'John', dil: 'en' });
    otel.odenis.al(bron.id, { usul: 'kart', mebleg: 8000 });
    const { govde } = await ac(otel, kodla(YOLLAR.qonaq, bron.kod.toLowerCase()));
    assert.equal(govde.ad, 'John');
    assert.equal(govde.hal, 'confirmed');
    assert.equal(govde.giris, '10 Mar 2026');
    assert.equal(new URL(govde.odenis).searchParams.get('mebleg'), '100.00');
  });

  it('çıxan qonaq fakturasını saytda aça bilir', async () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel);
    yolaSal(otel, bron);
    const { status, govde } = await ac(otel, kodla(YOLLAR.faktura, bron.kod));
    assert.equal(status, 200);
    assert.equal(govde, otel.faktura.oxu(bron));
  });

  it('resepsion günün gələnlərini və gedənlərini görür', async () => {
    const otel = sinaqOteli();
    const geden = yerlesdir(otel, { cixis: '2026-03-11' });
    yerlesdir(otel, { cixis: '2026-03-12' });
    const gelen = bronVer(otel, { nov: 'deluks', giris: '2026-03-11' });
    geceAuditi(otel);
    const { govde } = await ac(otel, YOLLAR.resepsion);
    assert.equal(govde.gun, '2026-03-11');
    assert.deepEqual(govde.gelenler.map((b: any) => b.kod), [gelen.kod]);
    assert.deepEqual(govde.gedenler.map((b: any) => b.kod), [geden.kod]);
  });

  it('qalmasını uzadan qonaq yeni çıxış günündə gedənlər siyahısındadır', async () => {
    const otel = sinaqOteli();
    const { kod } = yerlesdir(otel, { cixis: '2026-03-11' });
    otel.bronlar.uzat(kod, '2026-03-13');
    const { govde } = await ac(otel, `${YOLLAR.resepsion}?gun=2026-03-13`);
    assert.deepEqual(govde.gedenler.map((b: any) => b.kod), [kod]);
  });

  it('qiymətlər səhifəsi istənən günün qiymətini verir', async () => {
    const { govde } = await ac(sinaqOteli(), `${YOLLAR.qiymetler}?dil=en&gun=2026-07-01`);
    assert.equal(govde.movsum, 'yay');
    assert.deepEqual(govde.otaqlar.map((o: any) => o.qiymet), [10800, 16800, 22800]);
  });
});

describe('bank', () => {
  it('bankın bildirişi ödənişi yazır və bronu təsdiqləyir', async () => {
    const otel = sinaqOteli();
    const { govde } = await saytdan(otel);
    const link = new URL(govde.odenis);
    const bildiris = { istinad: 'TRX-1', mebleg: link.searchParams.get('mebleg'), teyinat: link.searchParams.get('teyinat') };
    const { pathname } = new URL(link.searchParams.get('bildiris')!);
    assert.equal((await otel.marsrut.sorgu(imzali(pathname, bildiris, otel.ayar.bank.acar))).status, 200);
    assert.equal(otel.anbar.bronTap(govde.kod).hal, 'tesdiq');
  });

  it('imzası səhv olan bildiriş qəbul edilmir', async () => {
    const otel = sinaqOteli();
    const { id, kod } = bronVer(otel);
    const bildiris = { istinad: 'TRX-1', mebleg: '50.00', teyinat: kod };
    assert.equal((await otel.marsrut.sorgu(imzali(YOLLAR.bank, bildiris, 'basqa-acar'))).status, 401);
    const imzasiz = await otel.marsrut.sorgu({ metod: 'POST', yol: YOLLAR.bank, govde: JSON.stringify(bildiris) });
    assert.equal(imzasiz.status, 401);
    assert.equal(otel.folio.odenilib(id), 0);
  });

  it('mətnin bir hərfi dəyişəndə imza tutmur', () => {
    const imza = imzala('{"mebleg":"50.00"}', 'acar');
    assert.ok(imzaDuz('{"mebleg":"50.00"}', imza, 'acar'));
    assert.ok(!imzaDuz('{"mebleg":"59.00"}', imza, 'acar'));
    assert.ok(!imzaDuz('{"mebleg":"50.00"}', undefined, 'acar'));
  });
});

describe('kanal meneceri', () => {
  const KANAL_BRONU = {
    emeliyyat: 'bron',
    platforma: 'booking.com',
    qonaq: { ad: 'Anna Schmidt', telefon: '+4915112345678', dil: 'en' },
    otaq: 'DLX',
    giris: '2026-03-12',
    cixis: '2026-03-14',
    nefer: 2,
  };

  const kanaldan = (otel: SinaqOteli, govde: object) =>
    otel.marsrut.sorgu(imzali(YOLLAR.kanal, govde, otel.ayar.webhook.abuneler[0].acar)) as Promise<{ status: number; govde: any }>;

  async function bildirisler(otel: SinaqOteli, unvan: string) {
    await otel.novbe.isle();
    return otel.kuryer.sorgular.filter((s) => s.unvan.startsWith(unvan));
  }

  it('kanaldan gələn bron yaranır', async () => {
    const otel = sinaqOteli();
    const { status, govde } = await kanaldan(otel, KANAL_BRONU);
    assert.equal(status, 201);
    const bron = otel.anbar.bronTap(govde.kod);
    assert.deepEqual([bron.ad, bron.nov, bron.hal, bron.yekun], ['Anna Schmidt', 'deluks', 'tesdiq', 30100]);
  });

  it('kanaldan gələn bron kanala geri göndərilmir', async () => {
    const otel = sinaqOteli();
    await kanaldan(otel, KANAL_BRONU);
    assert.deepEqual(await bildirisler(otel, 'https://kanal.example'), []);
  });

  it('kanaldan gələn ləğv işləyir', async () => {
    const otel = sinaqOteli();
    const { kod } = (await kanaldan(otel, KANAL_BRONU)).govde;
    assert.equal((await kanaldan(otel, { emeliyyat: 'legv', kod })).govde.hal, 'legv');
  });

  it('oteldə yazılan bron kanala imza ilə bildirilir', async () => {
    const otel = sinaqOteli();
    const { kod } = bronVer(otel);
    const [bildiris] = await bildirisler(otel, 'https://kanal.example');
    assert.equal(bildiris.govde.bron.kod, kod);
    assert.equal(bildiris.basliqlar['x-imza'], imzala(JSON.stringify(bildiris.govde), 'kanal-sinaq-acari'));
  });

  it('ləğv olunan bron kanala bildirilir', async () => {
    const otel = sinaqOteli();
    const { kod } = bronVer(otel);
    await bildirisler(otel, 'https://kanal.example');
    otel.bronlar.legvEt(kod);
    const son = (await bildirisler(otel, 'https://kanal.example')).at(-1)!;
    assert.deepEqual([son.govde.bron.kod, son.govde.bron.hal], [kod, 'legv']);
  });

  it('kanal bir neçə dəfə cavab verməsə də, bildiriş çatır', async () => {
    const otel = sinaqOteli();
    bronVer(otel);
    otel.kuryer.susur = 5;
    for (let i = 0; i < 6; i++) {
      await otel.novbe.isle();
      otel.saat.irelile(24 * 60);
    }
    assert.equal(otel.kuryer.sorgular.length, 1);
  });

  it('qapı kilidinə giriş və çıxış bildirilir', async () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel);
    cixisEt(otel, bron.kod);
    const kilid = await bildirisler(otel, 'https://kilid.example');
    assert.deepEqual(kilid.map((s) => [s.govde.bron.otaq, s.govde.bron.hal]), [['101', 'iceride'], ['101', 'cixib']]);
  });
});
