// v2-emr-AGREE-FALSE: dəyərsiz açara verilən dəyər «açıq» sayılmır — «exam --agree=false» imtahanı işlətmir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const TOR = fileURLToPath(new URL('../../tor.mjs', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p');
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['NODE_TEST_CONTEXT', 'NODE_OPTIONS']) delete env[k];
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(-600)}`); } };
const yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
const tor = (...a) => { const r = spawnSync(process.execPath, [TOR, ...a], { cwd: P, env, encoding: 'utf8', timeout: 90_000, windowsHide: true }); return { kod: r.status, out: r.stdout ?? '', m: (r.stdout ?? '') + (r.stderr ?? '') }; };
const var_ = f => fs.existsSync(path.join(P, f));
try {
  yaz('package.json', '{"name":"p","type":"module","scripts":{"test":"node --test"}}\n'); yaz('src/a.js', 'export function topla(a, b) { return a + b; }\n');
  yaz('test/a.test.js', "import test from 'node:test'; import assert from 'node:assert';\nimport { topla } from '../src/a.js';\ntest('toplama', () => assert.equal(topla(1, 2), 3));\n");
  let r = tor('qos', '.', '--full=0'); de(r.kod === 0 && !var_('.tor/4-yol/yollar.json'), '--full=0 sınaqları işlətmir', r.m);
  for (const x of ['--agree=false', '--agree=no', '--razi=0', '--agree=off']) { r = tor('exam', x); de(r.kod === 1 && /--razi/.test(r.m) && !var_('.tor/7-beyin/imtahan.json') && !var_('.tor/7-beyin/heqiqet.json'), x + ': imtahan başlamır', r.kod + ' ' + r.m); }
  for (const x of ['--agree=maybe', '--agree=', '--json=2', '--all=False ']) { r = tor('exam', x); const n = x.split('=')[0]; de(r.kod === 1 && r.m.trim().split('\n').length === 1 && r.m.includes(n + ' yalnız'), x + ': səhv istifadə, açarın adı deyilir', r.kod + ' ' + r.m); }
  r = tor('ask', 'src/a.js', '--json=false'); de(r.kod === 0 && !r.out.trim().startsWith('{'), '--json=false JSON açmır', r.out);
  for (const x of ['--json', '--json=true', '--json=1', '--json=yes', '--json=on']) { r = tor('ask', 'src/a.js', x); de(r.kod === 0 && r.out.trim().startsWith('{'), x + ' JSON açır', r.m); }
  r = tor('qos', '.', '--full=yes'); de(r.kod === 0 && var_('.tor/4-yol/yollar.json'), '--full=yes yolu yazır', r.m);
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
