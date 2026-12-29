// g11-R3: `connect --full` hər sınaq keçib və iz tamdırsa tam sübutu yazır; yalnız qoşulan və ya sınağı düşən layihədə 3 qalır
import { hazirla, test } from './_qebul-yardim.mjs';
const H = hazirla(), { de } = H;
const F = y => ({ 'package.json': '{"type":"module"}', 'src/a.js': 'export const topla = (a, b) => a + b;\n', 'test/a.test.js': test + `import { topla } from '../src/a.js';\ntest('topla', () => assert.equal(topla(1, 2), ${y}));\n` });
try {
  H.layihe('tam', F(3)); let r = H.tor('connect', '.', '--full'); de(r.k === 0, 'qoşulur', r.m); r = H.tor('check'); de(r.k === 0 && /dəyişiklik yoxdur/.test(r.m), 'connect --full-dan sonra check 0', r.m);
  H.yaz('src/a.js', 'export const topla = (a, b) => a - b;\n'); H.tor('connect', '.', '--full'); r = H.tor('check'); de(r.k === 1, 'yoxlanmamış qırıq dəyişiklik təkrar qoşulmaqla düz sayılmır', r.m);
  H.layihe('yalniz', F(3)); H.tor('connect', '.'); r = H.tor('check'); de(r.k === 3, 'yalnız connect: sübut yoxdur', r.m);
  H.layihe('dusen', F(4)); H.tor('connect', '.', '--full'); r = H.tor('check'); de(r.k === 3, 'düşən sınaq varsa sübut yazılmır', r.m);
} finally { H.bitir(); }
