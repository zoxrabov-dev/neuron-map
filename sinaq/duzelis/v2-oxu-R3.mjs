// oxu-R3: «c ? set[k](x) : y» ifadəsində set / get adi addır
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
  const lib = 'exports.pick = function (c, k) { return c ? set[k](1) : 0 }\n';
  hokm('silinən set hələ yazılır', { 'lib.js': 'const set = { a: function () { return 1 } }\n' + lib }, { 'lib.js': lib }, 'set');
  const r = s => oxu('a.js', s).r.filter(x => x[2] === 'get' || x[2] === 'set').map(x => x[2]).sort().join();
  let s = 'function h(c, k, x) { a = get[k]\n c ? set[k](x) : y }\n'; de(r(s) === 'get,set', 'ifadədə istinaddır', r(s));
  s = 'const o = { a: c ? set[k](1) : 0, b: get[k](1) ? 1 : 2 }\n'; de(r(s) === 'get,set', 'obyekt dəyərində istinaddır', r(s));
  s = 'const o = { get [k]() { return 1 }, set [k](v) {} }\nclass Z { x = 1\n get [k] () {}\n static set [k] (v) {} }\n'; de(r(s) === '', 'obyekt və sinif üzvündə açar sözdür', r(s));
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
