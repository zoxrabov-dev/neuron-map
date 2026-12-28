import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { teyinatdanKod } from '../src/hesab/odenis.ts';
import { bronVer, sinaqOteli, xetaKodu, yerlesdir, yolaSal } from './komek.ts';

describe('qonağın hesabı', () => {
  it('xidmət qalığı artırır, ödəniş azaldır', () => {
    const otel = sinaqOteli();
    const { id, kod } = yerlesdir(otel);
    otel.folio.xidmetYaz(kod, 'minibar', 450, 'Su');
    otel.folio.xidmetYaz(kod, 'restoran', 3200, 'Şam yeməyi');
    otel.odenis.al(id, { usul: 'nagd', mebleg: 3000 });
    assert.equal(otel.folio.qaliq(id), 650);
  });

  it('xidmət yalnız oteldə qalan qonağa yazılır', () => {
    const otel = sinaqOteli();
    const { kod } = bronVer(otel);
    assert.throws(() => otel.folio.xidmetYaz(kod, 'minibar', 450, 'Su'), xetaKodu('hal_uygun_deyil'));
  });

  it('sətirlər xidmət növü üzrə toplanır', () => {
    const otel = sinaqOteli();
    const { id, kod } = yerlesdir(otel);
    otel.folio.xidmetYaz(kod, 'minibar', 450, 'Su');
    otel.folio.xidmetYaz(kod, 'restoran', 3200, 'Şam yeməyi');
    otel.folio.xidmetYaz(kod, 'minibar', 700, 'Şokolad');
    assert.deepEqual(
      otel.folio.novUzre(id).map((n) => ({ ...n })),
      [
        { nov: 'minibar', say: 2, mebleg: 1150 },
        { nov: 'restoran', say: 1, mebleg: 3200 },
      ],
    );
  });
});

describe('ödəniş', () => {
  it('səhv üsul və səhv məbləğ qəbul edilmir', () => {
    const otel = sinaqOteli();
    const { id } = bronVer(otel);
    assert.throws(() => otel.odenis.al(id, { usul: 'bitkoin', mebleg: 100 }), xetaKodu('usul_yanlis'));
    for (const mebleg of [0, -100, 10.5, NaN]) {
      assert.throws(() => otel.odenis.al(id, { usul: 'kart', mebleg }), xetaKodu('mebleg_yanlis'));
    }
  });

  it('bankın təkrar bildirişi ikinci ödəniş yaratmır', () => {
    const otel = sinaqOteli();
    const { id, kod } = bronVer(otel);
    const bildiris = { istinad: 'TRX-77', mebleg: '90.00', teyinat: kod };
    assert.equal(otel.odenis.bankdan(bildiris).tekrar, false);
    assert.equal(otel.odenis.bankdan(bildiris).tekrar, true);
    assert.equal(otel.folio.odenilib(id), 9000);
  });

  it('köçürmənin təyinatından bron kodu tapılır', () => {
    const otel = sinaqOteli();
    const { id, kod } = bronVer(otel);
    assert.equal(teyinatdanKod('mart ayi ucun'), null);
    otel.odenis.bankdan({ istinad: 'TRX-78', mebleg: '20', teyinat: `Otel ucun, bron ${kod.toLowerCase()} Memmedova` });
    assert.equal(otel.folio.odenilib(id), 2000);
  });

  it('hesab iki nəfər arasında bərabər bölünür', () => {
    const otel = sinaqOteli();
    const { id, kod } = yerlesdir(otel);
    otel.folio.xidmetYaz(kod, 'restoran', 6400, 'Şam yeməyi');
    assert.equal(otel.odenis.bolusdur(id, 2, 'kart').length, 2);
    assert.equal(otel.folio.qaliq(id), 0);
  });

  it('bankın ödəniş linkində məbləğ və bron kodu var', () => {
    const otel = sinaqOteli();
    const bron = bronVer(otel);
    const link = new URL(otel.odenis.link(bron, 9050));
    assert.equal(link.origin, 'https://bank.example');
    assert.equal(link.searchParams.get('mebleg'), '90.50');
    assert.equal(teyinatdanKod(link.searchParams.get('teyinat')!), bron.kod);
  });
});

describe('faktura', () => {
  it('fakturada qonaq, xidmətlər və yekun var', () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel, { ad: 'Kamran Əsgərov' });
    otel.folio.xidmetYaz(bron.kod, 'minibar', 450, 'Su');
    otel.folio.xidmetYaz(bron.kod, 'restoran', 3200, 'Şam yeməyi');
    yolaSal(otel, bron);
    const html = otel.faktura.oxu(bron);
    for (const gozlenen of ['Kamran Əsgərov', 'Minibar', '4,50 ₼', 'Restoran', '32,00 ₼', '36,50 ₼', bron.otaq_nomre!]) {
      assert.ok(html.includes(gozlenen), gozlenen);
    }
    assert.ok(!html.includes('{{'));
  });

  it('fakturalar ardıcıl nömrələnir', () => {
    const otel = sinaqOteli();
    const nomreler = [yerlesdir(otel), yerlesdir(otel), yerlesdir(otel)].map((bron) => yolaSal(otel, bron).faktura);
    assert.deepEqual(nomreler, [1, 2, 3]);
  });

  it('turizm rüsumuna ƏDV düşmür', () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel);
    otel.folio.setirYaz(bron.id, '2026-03-10', 'otaq', 11800);
    otel.folio.setirYaz(bron.id, '2026-03-10', 'rusum', 400);
    yolaSal(otel, bron);
    const faktura = otel.faktura.tap(bron.id);
    assert.equal(faktura?.cem, 12200);
    assert.equal(faktura?.edv, 1800);
  });

  it('xarici qonağın fakturası ingiliscədir', () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel, { ad: 'John Smith', dil: 'en' });
    otel.folio.xidmetYaz(bron.kod, 'restoran', 3200, 'Dinner');
    yolaSal(otel, bron);
    const html = otel.faktura.oxu(bron);
    assert.match(html, /Invoice № 1/);
    assert.match(html, /Restaurant/);
    assert.match(html, /AZN 32\.00/);
    assert.match(html, /10 Mar 2026/);
  });

  it('qonağın adındakı işarələr səhifəni pozmur', () => {
    const otel = sinaqOteli();
    const bron = yerlesdir(otel, { ad: 'Smith & <b>Sons</b>' });
    yolaSal(otel, bron);
    assert.match(otel.faktura.oxu(bron), /Smith &amp; &lt;b&gt;Sons&lt;\/b&gt;/);
  });

  it('çıxmamış qonağın fakturası yoxdur', () => {
    const otel = sinaqOteli();
    assert.throws(() => otel.faktura.oxu(yerlesdir(otel)), xetaKodu('hal_uygun_deyil'));
  });
});
