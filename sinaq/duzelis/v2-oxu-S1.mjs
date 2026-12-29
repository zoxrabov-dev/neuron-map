// oxu-S1: module.exports-un ləqəbi və dəyər kimi ötürülməsi
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')); process.env.TOR_EV = path.join(D, 'ev'); process.env.TOR_DIL = 'az';
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
try {
  const { qur } = await import('../../lib/sebeke.mjs'), { oxuHamisi } = await import('../../lib/layihe.mjs'), { qiriqlar } = await import('../../lib/qiriq.mjs'), { adlar } = await import('../../lib/gez.mjs'), { oxu } = await import('../../lib/oxu-js.mjs');
  let say = 0; const sebeke = F => { const kok = path.join(D, 'p' + ++say); for (const [f, m] of Object.entries(F)) { fs.mkdirSync(path.dirname(path.join(kok, f)), { recursive: true }); fs.writeFileSync(path.join(kok, f), m); } const izli = Object.keys(F); return qur(oxuHamisi(izli.map(yol => ({ yol, metn: F[yol] }))), { fayllar: izli, ...adlar(kok, izli) }); };
  // qəti hökmlər («ad növ»): köhnə fayllar → dəyişiklikdən sonra
  const qeti = (F, C) => { const Y = { ...F, ...C }; return qiriqlar(sebeke(F), sebeke(Y), Object.keys(C)).filter(q => q.agir === 3).map(q => q.nov + ' ' + q.metn); };
  const hokm = (ad, F, C, gozlenen) => { const q = qeti(F, C); de(gozlenen ? q.some(x => x.includes(gozlenen)) : !q.length, ad, JSON.stringify(q)); };
  const P = '{"type":"module"}';
  const yox = "const { gone } = require('./lib.js')\nmodule.exports = gone\n", F = lib => ({ 'lib.js': lib, 'b.js': '1\n' });
  for (const [ad, lib] of [['const m = module.exports', 'const m = module.exports\nm.gone = 1\n'], ['let api = exports', 'let api = exports\napi.gone = 1\n'], ['iki addım', 'let api = exports\nconst b = api\nb.gone = 1\n'], ['UMD', '(function (x) { x.gone = 1 })(exports)\n'], ['require(…)(module.exports)', "require('./x')(module.exports)\n"], ['üçlü ifadə ilə arqument', "(function (f) { f() })(typeof exports === 'object' ? exports : this)\n"]]) hokm(ad + ': yalançı hökm yoxdur', F(lib), { 'b.js': yox }, null);
  for (const [ad, lib] of [['ləqəbə başqa ad yazılır', 'const m = module.exports\nm.foo = 1\n'], ['başqa yerdə eyni adlı yerli dəyişən', 'const m = module.exports\nm.foo = 1\nfunction z (k) { const m = {}; m[k] = 1; use(m); return m }\n'], ['yalnız yoxlanılır', "if (module.exports) {}\nexports.a = typeof exports === 'object' ? 1 : 2\n"]]) hokm('əks hal: ' + ad + ' — olmayan ad deyilir', F(lib), { 'b.js': yox }, '«gone»');
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
