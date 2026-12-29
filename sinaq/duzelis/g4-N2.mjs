// g4-N2: «--açar dəyər» yazılışı
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 600)}`); } };
const yazF = (f, s) => { fs.mkdirSync(path.dirname(path.join(P, f)), { recursive: true }); fs.writeFileSync(path.join(P, f), s); };
const tor = (x, { cwd = P, env = {}, alet = N, node = process.execPath } = {}) => { const r = spawnSync(node, [path.join(alet, 'tor.mjs'), ...x], { cwd, encoding: 'utf8', timeout: 40_000, env: { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az', ...env } }); return { k: r.status, out: r.stdout ?? '', err: r.stderr ?? '', m: (r.stdout ?? '') + (r.stderr ?? '') }; };
try {
  fs.mkdirSync(P);
  yazF('src/a.js', 'export function f(){return 1}\n'); yazF('src/b.js', "import { f } from './a.js';\nexport function g(){return f()}\n"); de(tor(['qos', '.']).k === 0, 'qos');
  for (const x of [['--why', 'rename f'], ['--ne', 'rename f'], ['--limit', '0.5'], ['--count', '5'], ['--lang', 'az'], ['--root', P]]) { const r = tor(['sual', 'src/a.js', ...x]); de(r.k === 0 && r.out.startsWith('TOR · src/a.js\n'), x[0] + ' dəyəri hədəfə qarışmır', r.m); }
  const r = tor(['--root', P, 'sual', 'src/a.js'], { cwd: D }); de(r.k === 0 && r.out.startsWith('TOR · src/a.js'), 'açar əmrdən qabaq', r.m);
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
