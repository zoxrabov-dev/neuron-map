// g4-ARGS: istifadəçi səhvi bir sətirdir, --help və --version işləyir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 600)}`); } };
const yazF = (f, s) => { fs.mkdirSync(path.dirname(path.join(P, f)), { recursive: true }); fs.writeFileSync(path.join(P, f), s); };
const tor = (x, { cwd = P, env = {}, alet = N, node = process.execPath } = {}) => { const r = spawnSync(node, [path.join(alet, 'tor.mjs'), ...x], { cwd, encoding: 'utf8', timeout: 40_000, env: { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az', ...env } }); return { k: r.status, out: r.stdout ?? '', err: r.stderr ?? '', m: (r.stdout ?? '') + (r.stderr ?? '') }; };
try {
  fs.mkdirSync(P);
  yazF('src/a.js', 'export function f(){return 1}\n'); de(tor(['qos', '.']).k === 0, 'qos');
  for (const x of [['sual', 'src/a.js', '--root'], ['sual', 'src/a.js', '--kok='], ['qos', 'src/a.js'], ['sual', 'x', '--why']]) { const r = tor(x); de(r.k === 1 && r.m.trim().split('\n').length === 1 && !/^    at /m.test(r.m), x.join(' '), r.m); }
  for (const x of [['--help'], ['-h'], ['help'], ['sual', '--help']]) { const r = tor(x); de(r.k === 0 && /qos <qovluq>/.test(r.out) && !r.err, x.join(' '), r.m); }
  const v = JSON.parse(fs.readFileSync(path.join(N, 'package.json'), 'utf8')).version; for (const x of [['--version'], ['version']]) { const r = tor(x); de(r.k === 0 && r.out.trim() === 'neuron-map ' + v, x.join(' '), r.m); }
  // daxili xəta: bir sətir, iz yalnız TOR_SAZ=1 ilə (ev qovluğu yerinə fayl qoyulur)
  yazF('ev-fayl', 'x'); let r = tor(['dil', 'en'], { env: { TOR_EV: path.join(P, 'ev-fayl') } }); de(r.k === 1 && /daxili xəta/.test(r.m) && !/^    at /m.test(r.m), 'daxili xəta bir sətirdir', r.m);
  r = tor(['dil', 'en'], { env: { TOR_EV: path.join(P, 'ev-fayl'), TOR_SAZ: '1' } }); de(r.k === 1 && /^    at /m.test(r.m), 'TOR_SAZ=1 izi göstərir', r.m);
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
