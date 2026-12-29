// oxu-R2: ixrac dəstini yalnız əsl CommonJS obyektinə yazma açır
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
  for (const [ad, lib] of [['exports[n]() oxunur', 'exports.a = 1\nexports.call = n => exports[n]()\n'], ['ES modulunda yerli exports', 'export const a = 1\nexport function f (k) { const exports = {}; exports[k] = 1; return exports }\n'], ['parametr exports', 'exports.a = 1\nfunction f (exports, k) { exports[k] = 1; g(exports) }\n'], ['yerli const exports', 'module.exports.a = 1\nfunction f (k) { const exports = {}; exports[k] = 1; return exports }\n']]) hokm(ad + ': olmayan ad hələ deyilir', F(lib), { 'b.js': yox }, '«gone»');
  for (const [ad, lib] of [['exports[k] = …', 'exports[k] = 1\n'], ['module.exports[k] ??= …', 'exports.a = 1\nmodule.exports[k] ??= 1\n'], ['var exports = module.exports', 'var exports = module.exports = {}\nexports[k] = 1\n']]) hokm('əks hal: ' + ad + ' — qəti hökm yoxdur', F(lib), { 'b.js': yox }, null);
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
