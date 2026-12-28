import assert from 'node:assert/strict';
import { test } from 'node:test';
import { geceAuditi } from '../src/gece/audit.ts';
import { girisEt } from '../src/qebul/qebul.ts';
import { bronVer, sinaqOteli, xetaKodu, yerlesdir, yolaSal } from './komek.ts';

const otaqHali = (otel: ReturnType<typeof sinaqOteli>, nomre: string) =>
  (otel.baza.prepare('SELECT hal FROM otaq WHERE nomre = ?').get(nomre) as { hal: string }).hal;

test('çıxışdan sonra otaq çirkli olur və növbəyə düşür', () => {
  const otel = sinaqOteli();
  yolaSal(otel, yerlesdir(otel));
  assert.equal(otaqHali(otel, '101'), 'cirkli');
  assert.deepEqual(otel.temizlik.siyahi().map((is) => [is.otaq_nomre, is.sebeb]), [['101', 'cixis']]);
});

test('təmizlənən otağa yenə qonaq yerləşir', () => {
  const otel = sinaqOteli();
  const { kod } = bronVer(otel);
  yolaSal(otel, yerlesdir(otel));
  assert.throws(() => girisEt(otel, kod, '101'), xetaKodu('otaq_hazir_deyil'));

  const is = otel.temizlik.gotur('Səma')!;
  assert.equal(is.xadime, 'Səma');
  assert.equal(otaqHali(otel, '101'), 'temizlenir');
  otel.temizlik.bitir(is.id);
  assert.equal(otaqHali(otel, '101'), 'temiz');
  assert.equal(girisEt(otel, kod, '101').otaq_nomre, '101');
});

test('təcili otaq birinci verilir', () => {
  const otel = sinaqOteli();
  yolaSal(otel, yerlesdir(otel));
  otel.temizlik.elaveEt('202', 'tecili');
  assert.equal(otel.temizlik.gotur('Səma')?.otaq_nomre, '202');
  assert.equal(otel.temizlik.gotur('Nigar')?.otaq_nomre, '101');
});

test('boşalan otaq gündəlik yığışdırmadan əvvəl gəlir', () => {
  const otel = sinaqOteli();
  const geden = yerlesdir(otel);
  yerlesdir(otel, { cixis: '2026-03-15' });
  geceAuditi(otel);
  yolaSal(otel, geden);
  assert.deepEqual(otel.temizlik.siyahi().map((is) => is.sebeb), ['cixis', 'gundelik']);
});

test('növbədəki otaq ikinci dəfə yazılmır, təcili olur', () => {
  const otel = sinaqOteli();
  const id = otel.temizlik.elaveEt('201', 'gundelik');
  assert.equal(otel.temizlik.elaveEt('201', 'tecili'), id);
  assert.equal(otel.temizlik.elaveEt('201', 'gundelik'), id);
  assert.deepEqual(otel.temizlik.siyahi().map((is) => is.sebeb), ['tecili']);
});

test('gün bağlananda qalan qonaqların otağı növbəyə düşür', () => {
  const otel = sinaqOteli();
  yerlesdir(otel, { cixis: '2026-03-15' });
  bronVer(otel, { giris: '2026-03-12', cixis: '2026-03-13' });
  geceAuditi(otel);
  assert.deepEqual(otel.temizlik.siyahi().map((is) => [is.otaq_nomre, is.sebeb]), [['101', 'gundelik']]);
});

test('növbə boş olanda xadiməyə iş verilmir', () => {
  assert.equal(sinaqOteli().temizlik.gotur('Səma'), null);
});

test('götürülməmiş iş bitirilə bilməz', () => {
  const otel = sinaqOteli();
  const id = otel.temizlik.elaveEt('201', 'gundelik');
  assert.throws(() => otel.temizlik.bitir(id), xetaKodu('hal_uygun_deyil'));
});
