// g9-I18N: xəta mesajında açar istifadəçinin yazdığı adladır, en/ru-da Azərbaycan hərfi yoxdur
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 600)}`); } };
const yazF = (f, s) => { fs.mkdirSync(path.dirname(path.join(P, f)), { recursive: true }); fs.writeFileSync(path.join(P, f), s); };
const tor = (x, { cwd = P, env = {}, alet = N, node = process.execPath } = {}) => { const r = spawnSync(node, [path.join(alet, 'tor.mjs'), ...x], { cwd, encoding: 'utf8', timeout: 40_000, env: { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az', ...env } }); return { k: r.status, out: r.stdout ?? '', err: r.stderr ?? '', m: (r.stdout ?? '') + (r.stderr ?? '') }; };
try {
  fs.mkdirSync(P);
  yazF('src/a.js', 'export function f(){return 1}\n'); de(tor(['qos', '.']).k === 0, 'qos');
  const AZ = /[əğışçöü]/i, temiz = s => !AZ.test(s.replace(/"[^"\n]*"|«[^»\n]*»/g, ''));
  for (const d of ['en', 'ru']) for (const x of [['--limit=abc'], ['--count=abc'], ['--time=x'], ['--timeout=x'], ['--limit=5'], ['--root'], ['--why']]) { const r = tor(['sual', 'src/a.js', ...x], { env: { TOR_DIL: d } }), ad = x[0].split('=')[0]; de(r.err.includes(ad) && !/--(hedd|say|sure|vaxt|kok|ne)\b/.test(r.err) && temiz(r.err), `${d} ${x[0]}`, r.err); }
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
