// F1: qaytarılan açarların siyahısı hansısa return yolu sayıla bilməyəndə açıqdır («*»); hamısı obyekt yazısıdırsa, silinən açar yenə deyilir
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { oxu } from '../../lib/oxu-js.mjs';
const TOR = fileURLToPath(new URL('../../tor.mjs', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-'));
let ok = 0, sehv = 0; const de = (s, ad, x) => { if (s) ok++; else { sehv++; console.log('SƏHV ' + ad, x ?? ''); } };
const q = (metn, ad = 'f') => oxu('a.js', metn).h.find(h => h.ad === ad)?.q ?? [];
try {
  const ACIQ = { deyisen: 'const out = { a: 1 }; out.b = 2; return out', cagiris: 'return make(x)', yeni: 'return new R(x)', assign: 'return Object.assign({ a: 1 }, { b: 2 })', serti: 'return x ? { a: 1 } : other', veya: 'return x || { a: 1 }', yayma: 'return { ...x }', hesabli: 'return { [x]: 1 }', gozle: 'return await x', massiv: 'return []', uzv: 'return { a: 1 }.a', vergul: 'return log(), { a: 1 }' };
  for (const [ad, g] of Object.entries(ACIQ)) { const r = q(`export function f(x){ if (!x) return { ok: false }; ${g} }\n`); de(r.includes('*'), 'açıq: ' + ad, r); }
  for (const [ad, m] of Object.entries({ ox: 'export const f = x => build(x)\n', oxGozle: 'export const f = async x => await x\n', generator: 'export function* f(x){ yield x; return { a: 1 } }\n', metod: 'export const o = { f(x){ return x } }\n' })) de(q(m).includes('*'), 'açıq: ' + ad, q(m));
  const QAPALI = { sade: 'if (x === 1) return null; if (x === 2) return; if (x === 3) return -1; if (x === 4) return "s"; if (x === 5) return `t${x}`; if (x === 6) return void 0; return { a: 1, b: 2 }', moterize: 'return ({ a: 1, b: 2 })', serti: 'return x ? { a: 1 } : x === 0 ? null : { b: 2 }', daxili: 'const y = x.map(i => i.n); function g(){ return y } const o = { m(){ return g() } }; return { a: o, b: y }' };
  for (const [ad, g] of Object.entries(QAPALI)) { const r = q(`export function f(x){ ${g} }\n`); de(!r.includes('*') && r.includes('a') && r.includes('b'), 'qapalı: ' + ad, r); }
  // başdan-başa
  const e2e = (ad, kohne, teze) => { const r = path.join(D, ad); fs.mkdirSync(r); const env = { ...process.env, TOR_EV: path.join(D, ad + '-ev'), TOR_DIL: 'az' }, sh = (c, a) => spawnSync(c, a, { cwd: r, env, encoding: 'utf8', timeout: 30000 }), yaz = (f, m) => fs.writeFileSync(path.join(r, f), m);
    yaz('p.js', kohne); yaz('u.js', "import {parse} from './p.js'\nexport function run(s){ const r = parse(s); if(!r.ok) return r.error; return r.value + r.rest }\n"); yaz('package.json', '{"name":"x","type":"module"}\n');
    for (const a of [['init', '-q'], ['add', '-A'], ['commit', '-qm', 'a']]) sh('git', ['-c', 'user.email=a@b', '-c', 'user.name=a', ...a]); sh(process.execPath, [TOR, 'connect', '.']); yaz('p.js', teze);
    const o = sh(process.execPath, [TOR, 'diff', '--json']), j = JSON.parse(o.stdout.split('\n').find(l => l.startsWith('{'))); return (j.qiriq ?? []).filter(x => x.nov === 'nəticənin sahəsi').map(x => x.ad); };
  const A = "export function parse(s){ if(!s) return { ok:false, error:'empty' }; return { ok:true, value:s, rest:'' } }\n";
  let r = e2e('aciq', A, "export function parse(s){ if(!s) return { ok:false, error:'empty' }; const out = { ok:true }; out.value = s; out.rest = ''; return out }\n"); de(!r.length, 'dəyişən qaytarılır: hökm yoxdur', r);
  r = e2e('silinen', A, "export function parse(s){ if(!s) return null; if (s.length > 9) return { ok:false, error:'long' }; return s ? { ok:true, value:s } : { ok:false, error: s.map(c => { return c }) } }\n"); de(r.includes('rest'), 'hər return obyekt yazısıdır: silinən açar deyilir', r);
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exit(sehv ? 1 : 0);
