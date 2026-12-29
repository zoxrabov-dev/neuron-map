// g3-A13 (oxuyucu hissəsi): çağırışın şərtli arqumentinin (a ? x : y, ??, ||, Python-da if/else və or) hər qolu həmin çağırışın rolunu alır
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P0 = path.join(W, 'p'); process.env.TOR_EV = path.join(W, 'ev'); process.env.TOR_DIL = 'az';
const { yukle } = await import('../../lib/layihe.mjs');
let ok = 0, sehv = 0; const de = (duz, ad, ek = '') => { duz ? ok++ : sehv++; console.log((duz ? 'düz   ' : 'SƏHV  ') + ad + (duz ? '' : ' — ' + String(ek).slice(0, 300))); };
const F = { 'a.js': "export function f(bus, k, c, d) {\n  bus.on(k === 'note' ? 'j.bir' : `${k}.iki`, add);\n  bus.emit(k ?? 'j.sifir', 1); bus.emit(k || 'j.ve');\n  bus.on(c ? 'j.n1' : d ? 'j.n2' : 'j.n3', add);\n  bus.on((x) => c ? 'j.yox1' : 'j.yox2');\n  bus.on({ a: c ? 'j.yox3' : 'j.yox4' });\n  bus.on(c ? 'j.yox5'.length : 0, 'j.sade');\n}\n",
  'b.py': "def f(bus, k, c):\n    bus.on('p.bir' if c else 'p.iki', add)\n    bus.emit(k or 'p.ve')\n", 'C.java': 'class C { void f(Bus bus, String k, boolean c) { bus.on(c ? "v.bir" : "v.iki", x); bus.emit(k != null ? k : "v.uc"); } }\n', 'd.cs': 'class D { void f(Bus bus, string k) { bus.On(k ?? "s.bir", x); } }\n' };
const GOZLE = { 'a.js': { 'j.bir': 'on(', '*.iki': 'on(', 'j.sifir': 'emit(', 'j.ve': 'emit(', 'j.n1': 'on(', 'j.n2': 'on(', 'j.n3': 'on(', 'j.sade': 'on(', 'j.yox1': '', 'j.yox2': '', 'j.yox3': '', 'j.yox4': '', 'j.yox5': '' }, 'b.py': { 'p.bir': 'on(', 'p.iki': 'on(', 'p.ve': 'emit(' }, 'C.java': { 'v.bir': 'on(', 'v.iki': 'on(', 'v.uc': 'emit(' }, 'd.cs': { 's.bir': 'On(' } };
try { fs.mkdirSync(P0, { recursive: true }); for (const [f, m] of Object.entries(F)) fs.writeFileSync(path.join(P0, f), m);
  const P = yukle(P0, { kes: false });
  for (const [f, g] of Object.entries(GOZLE)) { const r = P.O.get(f)?.r.filter(x => x[1] === 's') ?? []; for (const [ad, rol] of Object.entries(g)) { const x = r.filter(z => z[2] === ad).map(z => z[4]); de(x.length === 1 && x[0] === rol, `${f}: ${ad} → «${rol}»`, JSON.stringify(x)); } }
} finally { fs.rmSync(W, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
