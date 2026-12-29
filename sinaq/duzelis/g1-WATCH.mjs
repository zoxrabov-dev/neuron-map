// g1-WATCH: sinxron dövrdə ilişən oxuyan əmr TOR_VAXT bitəndə 3 kodu ilə dayanır
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 600)}`); } };
const yazF = (f, s) => { fs.mkdirSync(path.dirname(path.join(P, f)), { recursive: true }); fs.writeFileSync(path.join(P, f), s); };
const tor = (x, { cwd = P, env = {}, alet = N, node = process.execPath } = {}) => { const r = spawnSync(node, [path.join(alet, 'tor.mjs'), ...x], { cwd, encoding: 'utf8', timeout: 40_000, env: { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az', ...env } }); return { k: r.status, out: r.stdout ?? '', err: r.stderr ?? '', m: (r.stdout ?? '') + (r.stderr ?? '') }; };
try {
  fs.mkdirSync(P);
  // alətin nüsxəsi: bir faylın oxunması heç bitmir
  const A = path.join(D, 'alet'); for (const x of ['tor.mjs', 'package.json', 'lib']) fs.cpSync(path.join(N, x), path.join(A, x), { recursive: true });
  const o = path.join(A, 'lib', 'oxu-js.mjs'), s = fs.readFileSync(o, 'utf8'), t = s.replace(/^export function oxu\(yol, metn[^{]*\{/m, m => m + '\n  if (metn.includes("ZZ_SPIN")) for (;;);'); de(t !== s, 'oxuyucunun girişi tapıldı'); fs.writeFileSync(o, t);
  yazF('a.js', 'export function a(){return 1}\n'); de(tor(['qos', '.'], { alet: A }).k === 0, 'qos');
  yazF('s.js', 'export function b(){return "ZZ_SPIN"}\n');
  for (const [x, ad] of [[['bax'], 'bax'], [['ask', 'a.js'], 'ask'], [['connect', '.'], 'connect']]) { const r = tor(x, { alet: A, env: { TOR_VAXT: '2' } }); de(r.k === 3 && r.err.includes('«' + ad + '»') && /TOR_VAXT/.test(r.err) && /oxunma/.test(r.err) && r.err.trim().split('\n').length === 1, ad + ': vaxt həddi', r.k + ' ' + r.m); }
  const r = tor(['bax'], { alet: A, env: { TOR_VAXT: '1', TOR_DIL: 'en' } }); de(r.k === 3 && !/[əğışçü]/i.test(r.err), 'en', r.err);
  // indi(fayl) ilə son oxunan fayl deyilir
  const g = path.join(D, 'g.mjs'); fs.writeFileSync(g, `import { gozle, indi } from ${JSON.stringify(new URL('../../lib/gozetci.mjs', import.meta.url).href)};\ngozle({ saniye: 1, metn: 'bitdi', son: 'fayl: \\x01' }); indi('src/ağır.js'); for (;;);\n`);
  const q = spawnSync(process.execPath, [g], { encoding: 'utf8', timeout: 20_000 }); de(q.status === 3 && q.stderr.trim() === 'bitdi fayl: src/ağır.js', 'son oxunan fayl', q.status + ' ' + q.stderr);
  // bitmiş prosesi diri saxlamır
  const t0 = Date.now(); de(tor(['sual', 'a.js'], { env: { TOR_VAXT: '30' } }).k === 0 && Date.now() - t0 < 20_000, 'iş bitəndə gözləmir');
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
