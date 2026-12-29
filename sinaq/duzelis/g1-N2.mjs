// g1-N2: dövrəvi «export *» və tapılmayan ad — axtarış eksponensial deyil
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const TOR = fileURLToPath(new URL('../../tor.mjs', import.meta.url)), W = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), env = { ...process.env, TOR_EV: path.join(W, 'ev'), TOR_DIL: 'az' };
let ok = 0, sehv = 0, no = 0; const de = (duz, ad, ek = '') => { duz ? ok++ : sehv++; console.log((duz ? 'düz   ' : 'SƏHV  ') + ad + (duz ? '' : ' — ' + String(ek).slice(0, 300))); };
const yaz = (F, d = path.join(W, 'p' + ++no)) => { for (const [f, m] of Object.entries(F)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), m); } return d; };
const tor = (d, a, vaxt = 30000, e = {}) => spawnSync(process.execPath, ['--max-old-space-size=1024', TOR, ...a], { cwd: d, env: { ...env, ...e }, encoding: 'utf8', timeout: vaxt, killSignal: 'SIGKILL' });
const son = r => `kod ${r.status} ${r.signal ?? ''} ${(r.stderr || r.stdout || '').split('\n').find(x => /Error|FATAL|heap/.test(x)) ?? ''}`;
const qos = (ad, F) => { const d = yaz(F), r = tor(d, ['connect']); de(r.status === 0, ad, son(r)); return d; };
try {
  const n = 14, F = {}; for (let i = 0; i < n; i++) F[`m${i}.js`] = Array.from({ length: n - 1 }, (_, k) => `export * from './m${(i + k + 1) % n}.js';\n`).join('') + `export function f${i}() {}\n`;
  F['a.js'] = "import { yoxdur, f7 } from './m0.js';\nexport function g() { yoxdur(); return f7(); }\n";
  const d = qos('14 modul', F); const r = tor(d, ['ask', 'f7', '--json']); de(r.status === 0 && r.stdout.includes('a.js#g'), 'dövrənin içindəki ad yenə tapılır', son(r) + r.stdout);
} finally { fs.rmSync(W, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
