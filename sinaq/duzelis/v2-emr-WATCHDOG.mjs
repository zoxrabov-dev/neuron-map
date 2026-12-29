// v2-emr-WATCHDOG: ümumi vaxt həddi (TOR_VAXT) torun öz işinə aiddir — sınağı gözləmək sayılmır; hədd işə düşəndə çıxış kodu həmişə 3-dür
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const TOR = fileURLToPath(new URL('../../tor.mjs', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p');
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['NODE_TEST_CONTEXT', 'NODE_OPTIONS', 'TOR_VAXT']) delete env[k];
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(-600)}`); } };
const yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
const isle = (arq, e = {}) => { const r = spawnSync(process.execPath, arq, { cwd: P, env: { ...env, ...e }, encoding: 'utf8', timeout: 90_000, windowsHide: true }); return { kod: r.status, out: r.stdout ?? '', m: (r.stdout ?? '') + (r.stderr ?? '') }; };
const json = r => { try { return JSON.parse(r.out); } catch { return null; } };
try {
  yaz('package.json', '{"name":"p","type":"module","scripts":{"test":"node --test"}}\n'); yaz('src/a.js', 'export function topla(a, b) { return a + b; }\n');
  yaz('test/a.test.js', "import test from 'node:test'; import assert from 'node:assert';\nimport { topla } from '../src/a.js';\ntest('toplama', () => assert.equal(topla(1, 2), 3));\ntest('yavaş', async () => { await new Promise(r => setTimeout(r, 4000)); });\n");
  let r = isle([TOR, 'qos', '.']); de(r.kod === 0, 'qos', r.m);
  // sınaq (4 s) və iz keçidi (yenə 4 s) həddən (3 s) uzundur
  r = isle([TOR, 'check', '--all', '--json'], { TOR_VAXT: '3' }); de(r.kod === 0 && json(r)?.kod === 0 && !/bitmədi/.test(r.m), 'yoxla --hamisi: sınaq vaxtı həddə sayılmır', r.kod + ' ' + r.m);
  r = isle([TOR, 'connect', '.', '--full'], { TOR_VAXT: '3' }); de(r.kod === 0 && !/bitmədi/.test(r.m) && fs.existsSync(path.join(P, '.tor/4-yol/yollar.json')), 'qos --tam: eyni', r.kod + ' ' + r.m);
  // sınaq gözləməsindən sonra öz işi ilişirsə, hədd yenə işləyir; asinxron və sinxron sınaq prosesi
  const G = JSON.stringify(new URL('../../lib/gozetci.mjs', import.meta.url).href), yuxu = "['-e', 'setTimeout(() => {}, 2500)']";
  for (const [ad, qac] of [['spawnSync', `spawnSync(process.execPath, ${yuxu}, { timeout: 30000 });`], ['spawn', `await new Promise(r => spawn(process.execPath, ${yuxu}).on('close', r));`]]) {
    yaz('g.mjs', `import { gozle, indi } from ${G}; import { spawn, spawnSync } from 'node:child_process';\ngozle({ saniye: 1, durgun: 1, metn: 'bitdi', durgunMetn: 'ilisdi', son: 'fayl: \\x01' }); indi('src/a.js'); ${qac}\nprocess.stdout.write('sinaq bitdi'); for (;;);\n`);
    r = isle(['g.mjs']); de(r.kod === 3 && r.out === 'sinaq bitdi' && /bitdi\n$/.test(r.m) && !/ilisdi|fayl:/.test(r.m), ad + ': sınaq sayılmır, fayl günahlandırılmır, sonrakı ilişmə tutulur', r.kod + ' ' + r.m); }
  // torun öz alt prosesi (burada git) ilişir: SIGKILL (137) yox, 3; --json zərfi də 3 deyir
  if (process.platform !== 'win32') { const b = path.join(D, 'bin'); fs.mkdirSync(b); fs.writeFileSync(path.join(b, 'git'), '#!/bin/sh\nsleep 40\n', { mode: 0o755 });
    spawnSync('git', ['init', '-q'], { cwd: P }); fs.appendFileSync(path.join(P, 'src/a.js'), '// dəyişdi\n');
    for (const j of [[], ['--json']]) { const t = Date.now(); r = isle([TOR, 'check', '--all', ...j], { TOR_VAXT: '2', PATH: b + path.delimiter + env.PATH }); de(r.kod === 3 && /bitmədi/.test(r.m) && (!j.length || json(r)?.kod === 3) && Date.now() - t < 20_000, 'ilişən git: kod 3 ' + j.join(''), r.kod + ' ' + r.m); } }
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
