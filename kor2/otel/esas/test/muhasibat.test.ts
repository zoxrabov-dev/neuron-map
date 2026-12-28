import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { ayliqPaket, gelirIxraci, kassaIxraci } from '../src/hesab/muhasibat.ts';
import { bronVer, sinaqOteli, yerlesdir, yolaSal } from './komek.ts';

const setirler = (csv: string) => csv.trimEnd().split('\r\n').map((s) => s.split(';'));

test('gəlir ixracı növ üzrə cəmi və ƏDV-ni verir', () => {
  const otel = sinaqOteli();
  const { id } = yerlesdir(otel);
  otel.folio.setirYaz(id, '2026-03-10', 'otaq', 11800);
  otel.folio.setirYaz(id, '2026-03-10', 'rusum', 400);
  otel.folio.setirYaz(yerlesdir(otel).id, '2026-03-10', 'otaq', 11800);
  otel.folio.setirYaz(id, '2026-03-11', 'otaq', 9000);
  const [basliq, ...qalan] = setirler(gelirIxraci(otel, '2026-03-10'));
  assert.deepEqual(basliq, ['Tarix', 'Xidmət', 'Məbləğ', 'ƏDV']);
  assert.deepEqual(qalan.map((s) => s.slice(1)), [
    ['Otaq haqqı', '236,00', '36,00'],
    ['Turizm rüsumu', '4,00', '0,00'],
  ]);
});

test('gəlir ixracında tarix gün.ay.il kimi, sıfırlarla yazılır', () => {
  const otel = sinaqOteli('2026-03-04T10:00');
  const { id } = yerlesdir(otel, { giris: '2026-03-04' });
  otel.folio.setirYaz(id, '2026-03-04', 'otaq', 9000);
  assert.equal(setirler(gelirIxraci(otel, '2026-03-04'))[1][0], '04.03.2026');
});

test('kassa ixracında hər ödəniş ayrı sətirdir', () => {
  const otel = sinaqOteli('2026-03-04T10:00');
  const { id, kod } = bronVer(otel);
  otel.odenis.al(id, { usul: 'nagd', mebleg: 5000 });
  otel.saat.qoy('2026-03-04T18:30');
  otel.odenis.al(id, { usul: 'bank', mebleg: 4050, istinad: 'TRX-5' });
  otel.saat.qoy('2026-03-05T09:00');
  otel.odenis.al(id, { usul: 'nagd', mebleg: 100 });
  assert.deepEqual(setirler(kassaIxraci(otel, '2026-03-04')).slice(1), [
    ['04.03.2026', '10:00', kod, 'nagd', '50,00', ''],
    ['04.03.2026', '18:30', kod, 'bank', '40,50', 'TRX-5'],
  ]);
});

test('istinadda ayırıcı olanda sütunlar sürüşmür', () => {
  const otel = sinaqOteli();
  const { id } = bronVer(otel);
  otel.odenis.al(id, { usul: 'bank', mebleg: 100, istinad: 'A;"B"' });
  assert.match(kassaIxraci(otel, '2026-03-10'), /;"A;""B"""\r\n$/);
});

test('aylıq paketə həmin ayın bütün fakturaları düşür', () => {
  const otel = sinaqOteli('2026-03-31T10:00');
  yolaSal(otel, yerlesdir(otel, { giris: '2026-03-31', cixis: '2026-04-02' }));
  yolaSal(otel, yerlesdir(otel, { giris: '2026-03-31', cixis: '2026-04-02' }));
  otel.anbar.isGunuQoy('2026-04-01');
  yolaSal(otel, yerlesdir(otel, { giris: '2026-04-01', cixis: '2026-04-02' }));
  assert.equal(ayliqPaket(otel, '2026-03').fayllar.length, 2);
  assert.equal(ayliqPaket(otel, '2026-04').fayllar.length, 1);
  assert.equal(ayliqPaket(otel, '2026-05').fayllar.length, 0);
});

test('paketdə çatmayan faktura nömrəsi göstərilir', () => {
  const otel = sinaqOteli();
  const bronlar = [yerlesdir(otel), yerlesdir(otel), yerlesdir(otel)];
  for (const bron of bronlar) yolaSal(otel, bron);
  assert.deepEqual(ayliqPaket(otel, '2026-03').itkin, []);
  rmSync(path.join(otel.ayar.arxiv.qovluq, otel.faktura.tap(bronlar[1].id)!.fayl));
  assert.deepEqual(ayliqPaket(otel, '2026-03').itkin, [2]);
});
