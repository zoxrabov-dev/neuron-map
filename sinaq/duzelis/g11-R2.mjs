// g11-R2: elan olunmuş skip / todo yarımçıqlıq deyil; sayı deyilir. İtən sınaq və «heç nə keçməyib» yenə 3-dür
import { hazirla, test } from './_qebul-yardim.mjs';
const H = hazirla(), { de } = H;
const t = x => test + "import { topla } from '../src/a.js';\ntest('topla', () => assert.equal(topla(1, 2), 3));\n" + x;
try {
  H.layihe('node', { 'package.json': '{"type":"module"}', 'src/a.js': 'export const topla = (a, b) => a + b;\n', 'test/a.test.js': t("test.skip('sonra', () => {});\n"), 'test/b.test.js': "import { describe, it } from 'node:test';\ndescribe.skip('qrup', () => { it('x', () => { throw 1; }); });\n", 'test/c.test.js': test + "test.todo('hələ', () => { throw new Error('yox'); });\n" });
  let r = H.tor('connect', '.', '--full'); de(r.k === 0 && !/İz natamamdır/.test(r.m), 'iz: skip natamamlıq deyil', r.m);
  H.yaz('src/a.js', 'export const topla = (a, b) => b + a;\n'); r = H.tor('check', '--all'); de(r.k === 0 && /3 sınaq buraxılıb/.test(r.m) && /Tam sınaq keçdi/.test(r.m), 'qəbul olunur, sayı deyilir', r.m);
  r = H.tor('check'); de(r.k === 0, 'sonrakı check', r.m);
  H.yaz('test/a.test.js', t('')); r = H.tor('check', '--all'); de(r.k === 3 && /adı dəyişib/.test(r.m), 'itən sınaq yenə dayandırır', r.m);
  H.layihe('bos', { 'package.json': '{"type":"module"}', 'test/a.test.js': test + "test.skip('x', () => {});\n" });
  H.tor('connect', '.'); r = H.tor('check', '--all'); de(r.k === 3, 'heç nə keçməyibsə qəbul yoxdur', r.m);
  H.layihe('py', { 'a.py': 'def topla(a, b):\n    return a + b\n', 'test_a.py': "import unittest\nfrom a import topla\nclass A(unittest.TestCase):\n    def test_t(self): self.assertEqual(topla(1, 2), 3)\n    @unittest.skip('sonra')\n    def test_s(self): pass\n" });
  H.tor('connect', '.'); r = H.tor('check', '--all'); de(r.k === 0 && /1 sınaq buraxılıb/.test(r.m), 'unittest skip', r.m);
} finally { H.bitir(); }
