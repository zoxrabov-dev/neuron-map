// g11-R1 (= g9-N2 = g10-N2): test/ altındakı sınaqsız köməkçi fayl qəbulu dayandırmır; əsl sınaq faylı yıxılsa və ya susa, yenə dayandırır
import { hazirla, test } from './_qebul-yardim.mjs';
const H = hazirla(), { de } = H;
const a = test + "import { topla } from '../src/a.js'; import { nume } from './helper.js';\ntest('topla', () => assert.equal(topla(...nume()), 3));\n";
try {
  for (const [ad, skript] of [['adi', 'node --test'], ['bir-proses', `node --test ${+process.versions.node.split('.')[0] < 23 ? '--experimental-test-isolation' : '--test-isolation'}=none "test/*.test.js"`]]) {
    H.layihe(ad, { 'package.json': JSON.stringify({ type: 'module', scripts: { test: skript } }), 'src/a.js': 'export const topla = (a, b) => a + b;\n', 'test/helper.js': "import type from './data.js';\nexport const nume = () => type;\n", 'test/data.js': 'export default [1, 2];\n', 'test/a.test.js': a });
    let r = H.tor('connect', '.', '--full'); de(r.k === 0 && !/İz natamamdır/.test(r.m), ad + ': iz natamam deyil', r.m);
    H.yaz('src/a.js', 'export const topla = (a, b) => b + a;\n'); r = H.tor('check', '--all'); de(r.k === 0 && /Tam sınaq keçdi/.test(r.m), ad + ': köməkçi qəbulu dayandırmır', r.m);
    r = H.tor('check'); de(r.k === 0, ad + ': sonrakı check', r.m);
    H.yaz('test/bos.test.js', 'export {};\n'); r = H.tor('check', '--all'); de(r.k === 3, ad + ': heç nə qaytarmayan sınaq faylı dayandırır', r.m); H.sil('test/bos.test.js');
    H.yaz('test/diger.js', test + 'if (process.env.YOXDUR) test("x", () => {});\n'); r = H.tor('check', '--all'); de(r.k === 3, ad + ': sınaq elan edən, amma susan fayl dayandırır', r.m); H.sil('test/diger.js');
    H.yaz('test/pis.js', 'throw new Error("yıxıldı");\n'); r = H.tor('check', '--all'); de(r.k === 1 || r.k === 3, ad + ': yıxılan fayl dayandırır', r.m); H.sil('test/pis.js');
  }
} finally { H.bitir(); }
