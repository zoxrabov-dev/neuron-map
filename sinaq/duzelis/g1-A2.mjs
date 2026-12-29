// g1-A2: ünvanı olmayan idxal (TS «import f = b.N.f», yarımçıq «import o») qoşulmanı yıxmır
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const TOR = fileURLToPath(new URL('../../tor.mjs', import.meta.url)), W = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), env = { ...process.env, TOR_EV: path.join(W, 'ev'), TOR_DIL: 'az' };
let ok = 0, sehv = 0, no = 0; const de = (duz, ad, ek = '') => { duz ? ok++ : sehv++; console.log((duz ? 'düz   ' : 'SƏHV  ') + ad + (duz ? '' : ' — ' + String(ek).slice(0, 300))); };
const yaz = (F, d = path.join(W, 'p' + ++no)) => { for (const [f, m] of Object.entries(F)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), m); } return d; };
const tor = (d, a, vaxt = 30000, e = {}) => spawnSync(process.execPath, ['--max-old-space-size=1024', TOR, ...a], { cwd: d, env: { ...env, ...e }, encoding: 'utf8', timeout: vaxt, killSignal: 'SIGKILL' });
const son = r => `kod ${r.status} ${r.signal ?? ''} ${(r.stderr || r.stdout || '').split('\n').find(x => /Error|FATAL|heap/.test(x)) ?? ''}`;
const qos = (ad, F) => { const d = yaz(F), r = tor(d, ['connect']); de(r.status === 0, ad, son(r)); return d; };
try {
  const d = qos('ts: import f = b.N.f', { 'b.ts': 'export namespace N { export function f() { return 1; } }\n', 'a.ts': "import * as b from './b';\nimport f = b.N.f;\nexport function g() { return f(); }\nconst s = 'x';\nexport function sonra() { return g() + s; }\n" });
  const r = tor(d, ['ask', 'sonra', '--json']); de(r.status === 0 && r.stdout.includes('a.ts#sonra'), 'ts: qısaltmadan sonrakı kod udulmur', son(r) + r.stdout);
  qos('ts: import a=', { 'a.ts': 'import a=' }); qos('js: import o', { 'a.js': 'import o' }); qos('svelte: <script>import o', { 'a.svelte': '<script>import o' });
} finally { fs.rmSync(W, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
