// g9-PKG: --version və köhnə Node xəbərdarlığı (bin package.json-dadır — ayrı zolaq)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 600)}`); } };
const yazF = (f, s) => { fs.mkdirSync(path.dirname(path.join(P, f)), { recursive: true }); fs.writeFileSync(path.join(P, f), s); };
const tor = (x, { cwd = P, env = {}, alet = N, node = process.execPath } = {}) => { const r = spawnSync(node, [path.join(alet, 'tor.mjs'), ...x], { cwd, encoding: 'utf8', timeout: 40_000, env: { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az', ...env } }); return { k: r.status, out: r.stdout ?? '', err: r.stderr ?? '', m: (r.stdout ?? '') + (r.stderr ?? '') }; };
try {
  fs.mkdirSync(P);
  // köhnə Node-u təqlid edirik: versions.node əvəz olunur
  yazF('kohne.mjs', "Object.defineProperty(process, 'versions', { value: { ...process.versions, node: '20.1.0' } });\n");
  const v = JSON.parse(fs.readFileSync(path.join(N, 'package.json'), 'utf8')).version, env = { NODE_OPTIONS: '--import=' + new URL('file:///' + path.join(P, 'kohne.mjs').replace(/\\/g, '/').replace(/^\//, '')).href };
  let r = tor(['--version'], { env }); de(r.k === 0 && r.out.trim() === 'neuron-map ' + v && /Node 20\.1\.0/.test(r.err) && /22/.test(r.err) && r.err.trim().split('\n').length === 1, 'bir xəbərdarlıq sətri, iş davam edir', r.m);
  r = tor(['--version']); de(r.k === 0 && !r.err, 'uyğun Node-da xəbərdarlıq yoxdur', r.m);
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
