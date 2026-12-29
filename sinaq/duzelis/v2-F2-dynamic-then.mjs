// F2-dynamic-then: import().then / catch / finally vədin metodlarıdır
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
  const F = use => ({ 'package.json': P, 'lib/a.js': 'export function a(){return 1}\n', 'lib/main.js': use }), bos = { 'lib/a.js': 'export function a(){return 1}\nexport const yeni = 1\n' }, adsiz = { 'lib/a.js': 'export function zz(){return 1}\n' };
  for (const [ad, s] of [['then', "then(mod => mod.a())"], ['catch', "catch(() => null)"], ['finally', "finally(() => 1)"]]) hokm('import().' + ad + ': yalançı hökm yoxdur', F('export const x = 1\n'), { 'lib/main.js': "export function load(){ return import('./a.js')." + s + " }\n" }, null);
  for (const [ad, s] of [['m => m.a()', "then(mod => mod.a())"], ['({ a }) =>', "then(({ a }) => a())"], ['catch(…).then', "catch(x).then(function (m) { return m.a() })"]]) hokm('əks hal: ' + ad + ' — a adı itir', F("export function load(){ return import('./a.js')." + s + " }\n"), adsiz, '«a»');
  hokm('dəyişənə verilmiş vəd: then / finally ad deyil', F("export function load(){ const p = import('./a.js'); p.finally(x); return p.catch(x) }\n"), bos, null);
  hokm('m.default || m tələb deyil', F("export function load(){ return import('./a.js').then(m => m.default || m) }\n"), adsiz, null);
  const i = s => oxu('m.js', s).i.map(x => x[2]).join();
  de(i("import('./a').then(m => use(m))") === '*', 'bütöv ötürülən modul — adsız idxal', i("import('./a').then(m => use(m))"));
  de(i("import('./a').then(m => m.list.map(m => m.id))") === '*', 'içəridə eyni adlı parametr — adsız idxal', i("import('./a').then(m => m.list.map(m => m.id))"));
  de(i("const { a } = await import('./a')") === 'a', 'await import dəyişməyib', i("const { a } = await import('./a')"));
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
