// g4-A12 (= g10-N7): --json ilə stdout hər əmrdə və hər çıxış yolunda bir JSON sənədidir; adi mətn seçilən dildədir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '..', '..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p'); let ok = 0, sehv = 0;
const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 600)}`); } };
const yaz = (f, s) => { fs.mkdirSync(path.dirname(path.join(P, f)), { recursive: true }); fs.writeFileSync(path.join(P, f), s); };
const tor = (x, env = {}) => { const r = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), ...x], { cwd: P, encoding: 'utf8', timeout: 60000, env: { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az', ...env } }); let j = null; try { j = JSON.parse(r.stdout); } catch { /* JSON deyil */ } return { k: r.status, j, m: r.stdout + r.stderr }; };
try {
  yaz('package.json', '{"type":"module","scripts":{"test":"node --test"}}'); yaz('src/a.js', 'export function total(a) { return a.length; }\n');
  yaz('test/a.test.js', "import test from 'node:test'; import assert from 'node:assert'; import { total } from '../src/a.js';\ntest('total', () => assert.equal(total([1]), 1));\n");
  const zerf = (x, emr, kod, env) => { const r = tor(x, env); de(r.k === kod && r.j?.emr === emr && r.j.kod === kod && Array.isArray(r.j.setirler), `${x.join(' ')}: zərf`, r.m); return r; };
  zerf(['sual', 'x', '--json'], 'sual', 1); // qoşulmamış qovluq: bit() yolu
  zerf(['qos', '.', '--json'], 'qos', 0); zerf(['yoxla', '--json'], 'yoxla', 3); zerf(['yoxla', '--all', '--json'], 'yoxla', 0);
  let r = zerf(['tesdiq', '--json', '--lang=en'], 'tesdiq', 0); de(/accepted by hand/.test(r.j?.setirler.join(' ')), 'zərfdəki mətn seçilən dildədir', r.m);
  r = zerf(['yoxla', '--nese', '--json', '--lang=en'], 'yoxla', 1); de(/nese/.test(r.j?.xeta) && !/[əğışçöü]/.test(r.j.xeta), 'xəta zərfin içindədir', r.m);
  zerf(['nese', '--json'], 'nese', 1); zerf(['--version', '--json'], 'komek', 0); zerf(['help', '--json'], 'help', 0); zerf(['dil', '--json'], 'dil', 0); zerf(['birles', '--json'], 'birles', 1);
  zerf(['qos', '.', '--json'], 'qos', 3, { TOR_VAXT: '0.001' }); // gözətçi yolu
  r = tor(['sual', 'src/a.js', '--json', '--lang=en']); de(r.j?.hedef === 'src/a.js' && !('emr' in r.j), 'sual --json əvvəlki şəkildədir', r.m);
  r = tor(['bax', '--json']); de(r.k === 0 && Array.isArray(r.j?.deyisen) && !('emr' in r.j), 'bax --json əvvəlki şəkildədir', r.m);
  r = tor(['qarmaq', '--json']); de(r.j?.hooks, 'qarmaq --json yalnız ayardır', r.m);
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
