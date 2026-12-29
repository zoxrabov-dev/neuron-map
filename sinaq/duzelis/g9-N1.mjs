// g9-N1: 1-dən böyük --limit çökdürmür (v1.0.0-dakı kimi heç bir bal keçmir)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 600)}`); } };
const yazF = (f, s) => { fs.mkdirSync(path.dirname(path.join(P, f)), { recursive: true }); fs.writeFileSync(path.join(P, f), s); };
const tor = (x, { cwd = P, env = {}, alet = N, node = process.execPath } = {}) => { const r = spawnSync(node, [path.join(alet, 'tor.mjs'), ...x], { cwd, encoding: 'utf8', timeout: 40_000, env: { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az', ...env } }); return { k: r.status, out: r.stdout ?? '', err: r.stderr ?? '', m: (r.stdout ?? '') + (r.stderr ?? '') }; };
try {
  fs.mkdirSync(P);
  yazF('src/a.js', 'export function f(){return 1}\n'); yazF('src/b.js', "import { f } from './a.js';\nexport function g(){return f()}\n"); de(tor(['qos', '.']).k === 0, 'qos');
  for (const x of ['--hedd=5', '--limit=30']) { const r = tor(['sual', 'src/a.js', x]); de(r.k === 0 && /1-dən böyükdür/.test(r.err) && !/src\/b\.js/.test(r.out) && !/RangeError/.test(r.m), x, r.m); }
  let r = tor(['sual', 'src/a.js', '--limit=30', '--json']); de(r.k === 0 && JSON.parse(r.out).yerler.length === 0, '--json təmiz qalır', r.m);
  r = tor(['sual', 'src/a.js', '--limit=0.001']); de(r.k === 0 && /src\/b\.js/.test(r.out) && !r.err, '0..1 həddi əvvəlki kimidir', r.m);
  for (const x of ['--limit=-1', '--limit=NaN', '--limit=Infinity', '--limit=0']) { r = tor(['sual', 'src/a.js', x]); de(r.k === 1 && /rəqəm olmalıdır/.test(r.m) && /=0\.01/.test(r.m), x, r.m); }
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
