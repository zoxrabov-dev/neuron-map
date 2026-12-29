// g8-N1: nəhəng kod olmayan fayl «girişlər ölçülməyib» ilə hər yoxlamanı əbədi dayandırmır (seyrək fayl: diskdə yer tutmur)
import { hazirla, test } from './_qebul-yardim.mjs';
const H = hazirla(), { de } = H;
try {
  H.layihe('boyuk', { 'package.json': '{"type":"module"}', 'src/a.js': 'export const a = x => x + 1;\n', 'test/a.test.js': test + "import { a } from '../src/a.js';\ntest('a', () => assert.equal(a(1), 2));\n" });
  H.boy('assets.bin', 600 * 1024 * 1024); H.tor('connect', '.');
  H.yaz('src/a.js', 'export const a = x => 1 + x;\n'); let r = H.tor('check'); de(r.k === 0 && !/ölçülməyib/.test(r.m), 'seçilmiş check işləyir', r.m);
  r = H.tor('check', '--all'); de(r.k === 0, 'check --all qəbul edir', r.m); r = H.tor('check'); de(r.k === 0, 'sonrakı check', r.m);
  H.boy('assets.bin', 601 * 1024 * 1024); r = H.tor('check'); de(r.k === 3 && /Qrafdan kənar giriş dəyişib/.test(r.m), 'böyük faylın dəyişməsi yenə görünür', r.m);
} finally { H.bitir(); }
