// g1-FUZZ: pozulmuş mənbə (kəsilib, mötərizə itib, sətir təkrarlanıb, mətn yarımçıq) qoşulmanı nə yıxır, nə ilişdirir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const TOR = fileURLToPath(new URL('../../tor.mjs', import.meta.url)), W = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), env = { ...process.env, TOR_EV: path.join(W, 'ev'), TOR_DIL: 'az' };
let ok = 0, sehv = 0, no = 0; const de = (duz, ad, ek = '') => { duz ? ok++ : sehv++; console.log((duz ? 'düz   ' : 'SƏHV  ') + ad + (duz ? '' : ' — ' + String(ek).slice(0, 300))); };
const yaz = (F, d = path.join(W, 'p' + ++no)) => { for (const [f, m] of Object.entries(F)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), m); } return d; };
// deterministik təsadüfi ədəd (mulberry32)
let s = 20261228; const r = n => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) % n; };
const KOK = fileURLToPath(new URL('../../', import.meta.url)), N = [];
const gz = d => { for (const e of fs.readdirSync(path.join(KOK, d), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const q = d + '/' + e.name; if (e.isDirectory()) { if (!/^(\.tor|node_modules|__pycache__)$/.test(e.name)) gz(q); } else if (/\.([cm]?[jt]sx?|py|go|rs|java|kt|cs|php|rb|swift|dart|c|cpp|h|vue|svelte|html|sh|ps1)$/.test(e.name)) { const m = fs.readFileSync(path.join(KOK, q), 'utf8').replace(/\r\n/g, '\n'); if (m.length < 20000) N.push([q, m]); } } };
gz('numune'); gz('sinaq/dil/numune'); gz('sinaq/js/hal');
const yer = (m, re) => { const P = [...m.matchAll(re)].map(x => x.index); return P.length ? P[r(P.length)] : r(m.length + 1); };
const POZ = [m => m.slice(0, r(m.length + 1)), // kəsilib
  m => { const i = yer(m, /[{}()[\]<>]/g); return m.slice(0, i) + m.slice(i + 1); }, // mötərizə itib
  m => { const L = m.split('\n'), i = r(L.length); L.splice(i, 0, L[i]); return L.join('\n'); }, // sətir təkrarlanıb
  m => m.slice(0, yer(m, /["'`]/g) + 1 + r(3))]; // mətnin və ya şablonun içində kəsilib
// auditdə tapılmış ən qısa hallar
const HAL = [['a.js', 'import{'], ['a.js', 'export {'], ['a.cjs', '.l=function(){'], ['a.cjs', 'exports.a = function (n) { ret'], ['a.svelte', '<script>import o'], ['a.ts', 'import a=']];
const V = HAL.map(([f, m]) => [f, m, f]);
for (let i = 0; i < 100; i++) { const [f, m] = N[r(N.length)], k = i % POZ.length; V.push([path.posix.basename(f), POZ[k](m), `${f} #${i} üsul ${k}`]); }
const t0 = Date.now(), VAXT = 20000, pis = []; let novbeti = 0, say = 0;
const bir = ([f, m, ad]) => new Promise(bitdi => { const d = yaz({ [f]: m, 'yan.js': 'export function yan() { return 1; }\n' }); const c = spawn(process.execPath, ['--max-old-space-size=1024', TOR, 'connect'], { cwd: d, env, stdio: ['ignore', 'ignore', 'pipe'] }); let err = '', kesildi = false; c.stderr.on('data', x => { err += x; }); const t = setTimeout(() => { kesildi = true; c.kill('SIGKILL'); }, VAXT);
  c.on('close', kod => { clearTimeout(t); say++; const temiz = kod === 0 || (!kesildi && kod !== null && err.includes(f) && !/^\s+at /m.test(err)); if (!temiz) pis.push(`${ad}: ${kesildi ? 'ilişdi' : `kod ${kod} ${err.split('\n').find(x => /Error|FATAL|heap/.test(x)) ?? ''}`}`); fs.rmSync(d, { recursive: true, force: true }); bitdi(); }); });
try {
  const isci = async () => { while (novbeti < V.length && Date.now() - t0 < 55000) await bir(V[novbeti++]); };
  await Promise.all([isci(), isci()]);
  de(!pis.length, `${say} pozulmuş variantın hər birində qoşulma vaxtında bitir`, pis.slice(0, 5).join(' | '));
  de(say >= 40, 'kifayət qədər variant yoxlandı', say);
} finally { fs.rmSync(W, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
