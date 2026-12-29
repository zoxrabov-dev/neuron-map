// Gözlənən yollar — mənbə mətninə baxıb ƏL İLƏ yazılıb (yazıcının çıxışından köçürülməyib). Yazılış: «fayl: sətir ad, sətir ad; fayl: …»; «sətir» tək — adsız funksiya; M — faylın üst səviyyəsi.
export const JS = {
  // hesab.mjs yüklənəndə HAZIR = hazirla(); test faylı komek(1) və describe gövdəsini işlədir
  'yükləmə: test/hesab.test.mjs': ['+', 'src/hesab.mjs: M, 14 hazirla; test/hesab.test.mjs: M, 5 komek, 18'],
  'test/hesab.test.mjs › cəm': ['+', 'src/hesab.mjs: 3 cem, 9 qiymet; test/hesab.test.mjs: 10'],
  'test/hesab.test.mjs › düşən': ['-', 'src/hesab.mjs: 11 endirim; test/hesab.test.mjs: 11'],
  'test/hesab.test.mjs › async sinif': ['+', 'src/hesab.mjs: 17, 18 constructor, 19 elave, 25 gonder, 23 cemi, 3 cem, 9 qiymet, 33 bitir; test/hesab.test.mjs: 12, 15'],
  'test/hesab.test.mjs › qrup › bir': ['+', 'src/hesab.mjs: 35 hazir; test/hesab.test.mjs: 6 qur, 7 her, 8 yig, 19, 20, 21, 22'],
  'test/hesab.test.mjs › qrup › iki': ['+', 'src/hesab.mjs: 17, 18 constructor, 24 bos; test/hesab.test.mjs: 6 qur, 7 her, 8 yig, 19, 20, 21, 23'],
  'test/hesab.test.mjs › valideyn': ['+', 'src/hesab.mjs: 11 endirim; test/hesab.test.mjs: 5 komek, 25'],
  'test/hesab.test.mjs › valideyn › uşaq': ['+', 'src/hesab.mjs: 14 hazirla; test/hesab.test.mjs: 27'],
  'test/hesab.test.mjs › keçilən': ['+', ''],
  'yükləmə: test/tip.test.ts': ['+', 'src/tip.ts: M; test/tip.test.ts: M'],
  'test/tip.test.ts › tip topla': ['+', 'src/tip.ts: 8 topla, 8, 10 pul; test/tip.test.ts: 4'],
  'test/tip.test.ts › tip anbar': ['+', 'src/tip.ts: 13, 14 qoy, 15 say; test/tip.test.ts: 5'],
  'yükləmə: test/alt.test.mjs': ['+', 'test/alt.test.mjs: M'],
  'test/alt.test.mjs › alt proses': ['+', 'src/alt.cjs: M, 3 esas, 4, 5 sonda; src/alt-is.cjs: M, 1 evvel; test/alt.test.mjs: 7 yol, 8 hazirliq, 9'],
  'test/alt.test.mjs › axın': ['+', 'src/axin.mjs: M; src/hesab.mjs: M, 14 hazirla, 3 cem, 9 qiymet; test/alt.test.mjs: 7 yol, 8 hazirliq, 10'],
  'test/alt.test.mjs › server': ['+', 'src/server.mjs: M, 2 cavab, 3 metn, 4; test/alt.test.mjs: 7 yol, 8 hazirliq, 11, 14'],
  'yükləmə: test/paralel.test.mjs': ['+', 'src/hesab.mjs: M, 14 hazirla; test/paralel.test.mjs: M, 4'],
  // üst-üstə düşən iki hal: ikisi də «ortaq», ikisində də birliyin hamısı
  'test/paralel.test.mjs › paralel › p1': ['+', 'src/hesab.mjs: 3 cem, 11 endirim; test/paralel.test.mjs: 5, 6', 'ortaq'],
  'test/paralel.test.mjs › paralel › p2': ['+', 'src/hesab.mjs: 3 cem, 11 endirim; test/paralel.test.mjs: 5, 6', 'ortaq'],
  'yükləmə: test/qarisiq.test.cjs': ['+', 'src/qarisiq.cjs: M; test/qarisiq.test.cjs: M'],
  'test/qarisiq.test.cjs › dövrə və generator': ['+', 'src/qarisiq.cjs: 2 say, 10 topla; test/qarisiq.test.cjs: 2'],
  'test/qarisiq.test.cjs › varis': ['+', 'src/qarisiq.cjs: 3 salam, 5, 6 ox, 7 ad; test/qarisiq.test.cjs: 3'],
  'test/qarisiq.test.cjs › eyni ad': ['+', 'src/qarisiq.cjs: 11 iki-qat, 11 daxili; test/qarisiq.test.cjs: 4'],
  'test/qarisiq.test.cjs › eyni ad~2': ['+', 'src/qarisiq.cjs: 12 deyer, 14 yoxla; test/qarisiq.test.cjs: 5'],
  'test/qarisiq.test.cjs › atılan xəta': ['+', 'src/qarisiq.cjs: 17 default; test/qarisiq.test.cjs: 6'],
  'test/qarisiq.test.cjs › atılan xəta düşür': ['-', 'src/qarisiq.cjs: 17 default; test/qarisiq.test.cjs: 7'],
  'test/qarisiq.test.cjs › görüləcək': ['-', 'src/qarisiq.cjs: 10 topla; test/qarisiq.test.cjs: 8'],
  // faylın ilk işarəsi funksiyadır: modulla qarışmamalıdır
  'yükləmə: test/bas.test.mjs': ['+', 'src/bas.mjs: M; test/bas.test.mjs: M'],
  'test/bas.test.mjs › ilk funksiya 0-dan başlayır': ['+', 'src/bas.mjs: 1 ilk; test/bas.test.mjs: 3 hal'],
  // çərçivəsiz əmr: öz mühiti ilə açılan alt proses də daxil
  'node src/tek.mjs': ['+', 'src/tek.mjs: M; src/hesab.mjs: M, 14 hazirla, 11 endirim; src/alt.cjs: M, 3 esas, 4, 5 sonda; src/alt-is.cjs: M, 1 evvel'],
};
const MQ = 'tests/test_hesab.py: 9 setUpModule, 13 modul_qur', SQ = MQ + ', 19 setUpClass, 49 sinif_qur', H = SQ + ', 22 setUp, 25 tearDown, 53 yig';
const YUK = 'app/__init__.py: M; app/hesab.py: M, 7 bezek, 60 hazirla; tests/__init__.py: M';
export const PY = {
  'yükləmə: tests/test_hesab.py': ['+', YUK + '; tests/test_hesab.py: M'],
  'yükləmə: tests/test_ikinci.py': ['+', YUK + '; tests/test_ikinci.py: M'],
  'tests/test_hesab.py › TestHesab › test_cem': ['+', H + ', 28 test_cem; app/hesab.py: 14 cem, 9 icra, 23 qiymet'],
  'tests/test_hesab.py › TestHesab › test_dusen': ['-', H + ', 31 test_dusen; app/hesab.py: 27 say'],
  'tests/test_hesab.py › TestHesab › test_xeta': ['-', H + ', 34 test_xeta, 57 temizle'],
  'tests/test_hesab.py › TestHesab › test_geri': ['+', H + ', 38 test_geri; app/hesab.py: 65'],
  'tests/test_hesab.py › TestHesab › test_kecilen': ['+', SQ],
  'tests/test_hesab.py › TestHesab › test_alt': ['+', H + ', 45 test_alt; app/__init__.py: M; app/alt.py: M, 8 esas, 13 sonda; app/hesab.py: M, 7 bezek, 60 hazirla, 56 bitir'],
  'tests/test_hesab.py › TestAsync › test_gonder': ['+', MQ + ', 62 asyncSetUp, 65 test_gonder, 66 yolla; app/hesab.py: 45 bos, 33 __init__, 36 elave, 48 gonder, 41 cemi, 14 cem, 9 icra, 23 qiymet, 56 bitir'],
  'tests/test_ikinci.py › TestIkinci › test_bos': ['-', 'tests/test_ikinci.py: 7 test_bos; app/hesab.py: 56 bitir'],
  'python skript.py': ['+', 'skript.py: M, 9 esas, 15 izle, 16; app/__init__.py: M; app/hesab.py: M, 7 bezek, 60 hazirla, 56 bitir; app/alt.py: M, 8 esas, 13 sonda'],
};
export const ac = s => new Set(s.split('; ').filter(Boolean).flatMap(p => { const [f, r] = [p.slice(0, p.indexOf(': ')), p.slice(p.indexOf(': ') + 2)]; return r.split(', ').map(x => x === 'M' ? `${f}:1:<modul>` : `${f}:${x.split(' ')[0]}:${x.split(' ').slice(1).join(' ')}`); }));
