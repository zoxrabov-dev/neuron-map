// g1-A5: bağlanmayan mötərizə geriyə qaytarmır — qoşulma və «bax» bitir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const TOR = fileURLToPath(new URL('../../tor.mjs', import.meta.url)), W = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), env = { ...process.env, TOR_EV: path.join(W, 'ev'), TOR_DIL: 'az' };
let ok = 0, sehv = 0, no = 0; const de = (duz, ad, ek = '') => { duz ? ok++ : sehv++; console.log((duz ? 'düz   ' : 'SƏHV  ') + ad + (duz ? '' : ' — ' + String(ek).slice(0, 300))); };
const yaz = (F, d = path.join(W, 'p' + ++no)) => { for (const [f, m] of Object.entries(F)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), m); } return d; };
const tor = (d, a, vaxt = 30000, e = {}) => spawnSync(process.execPath, ['--max-old-space-size=1024', TOR, ...a], { cwd: d, env: { ...env, ...e }, encoding: 'utf8', timeout: vaxt, killSignal: 'SIGKILL' });
const son = r => `kod ${r.status} ${r.signal ?? ''} ${(r.stderr || r.stdout || '').split('\n').find(x => /Error|FATAL|heap/.test(x)) ?? ''}`;
const qos = (ad, F) => { const d = yaz(F), r = tor(d, ['connect']); de(r.status === 0, ad, son(r)); return d; };
try {
  const P = { 'funksiya': 'export function f() { return 1; }\nfunction g(a) {\n  return f(a);\n', 'ox': 'const x = 1;\nfunction h() { if (x) {\n', 'üzv': 'o.k = function () {\n  return 1;\n', 'ixrac': 'export default function () {\n', 'catch': 'try {} catch (', 'dekorator': 'class A { @d(', 'parametr': 'function f({' , 'idxal': 'import{', 'ixrac siyahısı': 'export {' };
  for (const [ad, m] of Object.entries(P)) qos(ad, { 'a.js': m });
  const d = qos('düz fayl', { 'a.js': 'export function f() {\n  return 1;\n}\n' }); fs.writeFileSync(path.join(d, 'a.js'), 'export function f() {\n  return 1;\n'); const r = tor(d, ['diff']); de(r.status !== null && !r.signal && !/heap|RangeError|TypeError/.test(r.stderr), '«bax» pozulmuş faylda bitir', son(r));
} finally { fs.rmSync(W, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
