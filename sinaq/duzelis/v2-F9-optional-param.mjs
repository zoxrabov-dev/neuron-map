// F9: JavaScript-də yoxluğu gövdədə nəzərə alınan parametr seçimlidir; məcburi yeni parametr yenə deyilir
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { oxu } from '../../lib/oxu-js.mjs';
const TOR = fileURLToPath(new URL('../../tor.mjs', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-'));
let ok = 0, sehv = 0; const de = (s, ad, x) => { if (s) ok++; else { sehv++; console.log('SƏHV ' + ad, x ?? ''); } };
const h = (metn, yol = 'a.js') => oxu(yol, metn).h.find(z => z.ad === 'f'), P = (metn, yol) => h(metn, yol)?.p.join(' ');
const beraber = (metn, gozlenen, yol) => { const r = P(metn, yol); de(r === gozlenen, gozlenen + ' ⟵ ' + metn, r); };
try {
  for (const g of ["if (typeof b === 'undefined') b = 1", "if ('undefined' === typeof b) b = 1", 'if (b === undefined) b = 1', 'if (undefined === b) b = 1', 'if (b == null) b = 1', 'if (b === void 0) b = 1', 'b = b || 1', 'b ??= 1', 'b = b ?? 1', 'if (!b) b = 1', 'if (!b) { log(); b = 1 }', 'return b === undefined ? a : b', "if (b !== undefined && typeof b !== 'object') throw new TypeError('b')"]) beraber(`export function f(a, b){ ${g}; return a + b }\n`, 'a b=');
  for (const g of ['return a + b.x', 'return String(b ?? "") + b.x', 'return b?.x', 'const o = b || {}; return o.x', "if (b === undefined) throw new Error('b')", "if (typeof b !== 'function') { throw new TypeError('b') } b(a)", "assert(typeof b === 'string'); return b", 'if (b === null) b = 1; return b', 'if (!b) return null; return b.x', 'const g = b => b || {}; return b.x + g(a)', 'function g(){ return arguments[0] } return g(b.x)', 'return a.b === undefined ? b.x : b.y']) beraber(`export function f(a, b){ ${g} }\n`, 'a b');
  beraber("export function f(url, opts, cb){ if (typeof opts === 'function') { cb = opts; opts = {} } cb(url, opts) }\n", 'url opts= cb=');
  beraber('export function f(url, opts, cb){ if (cb === undefined) { cb = opts; opts = {} } cb(url, opts) }\n', 'url opts= cb=');
  de(h("export function f(url, opts, cb){ if (typeof opts === 'function') { cb = opts; opts = {} } cb(url) }\n").sur === 1, 'yer dəyişməsi nişanlanır');
  beraber('export function f(a, b){ if (arguments.length < 2) b = 1; return a+b }\n', 'a= b= ...');
  beraber('export function f(a, ...r){ return arguments.length }\n', 'a= ...r');
  beraber('export function f(a){ return () => arguments.length }\n', 'a= ...');
  beraber('export const f = (a, b) => a === undefined ? b : a\n', 'a= b');
  beraber('export function f({ name, ...rest }){ return name + rest.size }\n', '{name,...rest}');
  beraber('export function f(a: number, b?: number){ if (a === undefined) a = 1; return a }\n', 'a b=', 'a.ts');
  // başdan-başa
  const e2e = (ad, teze) => { const r = path.join(D, ad); fs.mkdirSync(r); const env = { ...process.env, TOR_EV: path.join(D, ad + '-ev'), TOR_DIL: 'az' }, sh = (c, a) => spawnSync(c, a, { cwd: r, env, encoding: 'utf8', timeout: 30000 }), yaz = (f, m) => fs.writeFileSync(path.join(r, f), m);
    yaz('f.js', 'export function f(a){ return a }\n'); yaz('u.js', "import {f} from './f.js'\nexport const r = () => f(1)\n"); yaz('package.json', '{"name":"x","type":"module"}\n');
    for (const a of [['init', '-q'], ['add', '-A'], ['commit', '-qm', 'a']]) sh('git', ['-c', 'user.email=a@b', '-c', 'user.name=a', ...a]); sh(process.execPath, [TOR, 'connect', '.']); yaz('f.js', teze);
    const o = sh(process.execPath, [TOR, 'diff', '--json']), j = JSON.parse(o.stdout.split('\n').find(l => l.startsWith('{'))); return (j.qiriq ?? []).filter(x => x.guc === 3 && x.nov === 'parametr').map(x => x.ad); };
  let r = e2e('secimli', 'export function f(a, b){ if (b === undefined) b = 1; return a+b }\n'); de(!r.length, 'seçimli parametr: hökm yoxdur', r);
  r = e2e('mecburi', 'export function f(a, b){ return a + b.x }\n'); de(r.includes('f'), 'məcburi yeni parametr deyilir', r);
  r = e2e('atir', "export function f(a, b){ if (b === undefined) throw new Error('b'); return a+b }\n"); de(r.includes('f'), 'yoxdursa xəta atan parametr deyilir', r);
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exit(sehv ? 1 : 0);
