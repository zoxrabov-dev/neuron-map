// g4-N1: «./x», «../x» olduğun qovluqdan hesablanır
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 600)}`); } };
const yazF = (f, s) => { fs.mkdirSync(path.dirname(path.join(P, f)), { recursive: true }); fs.writeFileSync(path.join(P, f), s); };
const tor = (x, { cwd = P, env = {}, alet = N, node = process.execPath } = {}) => { const r = spawnSync(node, [path.join(alet, 'tor.mjs'), ...x], { cwd, encoding: 'utf8', timeout: 40_000, env: { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az', ...env } }); return { k: r.status, out: r.stdout ?? '', err: r.stderr ?? '', m: (r.stdout ?? '') + (r.stderr ?? '') }; };
try {
  fs.mkdirSync(P);
  yazF('index.js', 'export function rootOne(){return 1}\n'); yazF('src/index.js', 'export function srcOne(){return 2}\n'); yazF('src/deep/b.js', 'export function b(){return 3}\n'); yazF('a.js', 'export function a(){return 4}\n');
  de(tor(['qos', '.']).k === 0, 'qos'); const S = { cwd: path.join(P, 'src') }, S2 = { cwd: path.join(P, 'src', 'deep') };
  let r = tor(['sual', './index.js'], S); de(r.k === 0 && r.m.startsWith('TOR · src/index.js'), './index.js src/ içindən', r.m);
  r = tor(['sual', 'index.js'], S); de(r.m.startsWith('TOR · src/index.js'), 'index.js src/ içindən', r.m);
  r = tor(['sual', '../../a.js'], S2); de(r.k === 0 && r.m.startsWith('TOR · a.js'), '../../a.js', r.m);
  r = tor(['sual', './yoxdur.js'], S); de(r.k === 3 && /src\/yoxdur\.js/.test(r.m), 'olmayan ./ fayl', r.m);
  r = tor(['oyren', 'x', '--deyisen=./index.js#srcOne', '--pozulan', '../index.js#rootOne'], S); de(r.k === 0 && /src\/index\.js#srcOne → index\.js#rootOne/.test(r.m), 'oyren də nisbi yolu tanıyır', r.m);
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
