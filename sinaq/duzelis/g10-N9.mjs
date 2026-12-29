// g10-N9: vaxtı bitən sınaq yarımçıqdır (3), qırıq deyil (1); bayraq istifadəçinin yazdığı adla göstərilir
import { hazirla, test } from './_qebul-yardim.mjs';
const H = hazirla(), { de } = H;
try {
  H.layihe('yavas', { 'package.json': '{"type":"module"}', 'test/s.test.js': test + "test('yavaş', async () => { await new Promise(r => setTimeout(r, 6000)); });\n" });
  H.tor('connect', '.');
  for (const b of ['--timeout', '--vaxt']) { const r = H.tor('check', '--all', b + '=1'); de(r.k === 3 && r.m.includes(`«${b}=4»`), b + ': 3 və yazılan bayraq', r.k + ' ' + r.m); }
} finally { H.bitir(); }
