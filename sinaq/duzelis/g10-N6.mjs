// g10-N6: `tesdiq` anında düşən sınaq köhnə dərd kimi yazılır: növbəti `yoxla` onu sonrakı dəyişikliyin üstünə yazmır və öyrənmir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '..', '..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p'); let ok = 0, sehv = 0;
const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 600)}`); } };
const yaz = (f, s) => { fs.mkdirSync(path.dirname(path.join(P, f)), { recursive: true }); fs.writeFileSync(path.join(P, f), s); };
const tor = (...x) => { const r = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), ...x], { cwd: P, encoding: 'utf8', timeout: 60000, env: { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' } }); return { k: r.status, m: r.stdout + r.stderr }; };
const sinaq = (ad, f, fayl, a) => `import { test } from 'node:test'; import assert from 'node:assert'; import { ${f} } from '../src/${fayl}.js';\ntest('${ad}', () => assert.equal(${f}(2, 2), ${a}));\n`;
try {
  yaz('package.json', '{"type":"module","scripts":{"test":"node --test"}}'); yaz('src/a.js', 'export function add(a,b){return a+b;}\n'); yaz('src/m.js', 'export function mul(a,b){return a*b;}\n');
  yaz('test/add.test.js', sinaq('add', 'add', 'a', 4)); yaz('test/mul.test.js', sinaq('mul', 'mul', 'm', 4));
  tor('qos', '.'); de(tor('yoxla', '--hamisi').k === 0, 'başlanğıc: hamısı keçir');
  yaz('src/a.js', 'export function add(a,b){return a+b+1;}\n'); de(tor('yoxla').k === 1, 'qırıq: yoxla düşür');
  let r = tor('tesdiq'); de(r.k === 0 && /1 sınaq indi düşür \(«add»\)/.test(r.m), 'tesdiq: düşən sınaq deyilir', r.m);
  yaz('src/m.js', 'export function mul(a,b){return b*a;}\n'); r = tor('yoxla', '--hamisi'); de(!/POZULDU|siyahıda YOX/.test(r.m) && /əvvəldən düşürdü|yeni düşən yoxdur/.test(r.m), 'köhnə dərd yeni dəyişikliyin üstünə yazılmır', r.m);
  // düzələndən sonra təsdiq siyahını təmizləyir: yenidən qırılsa, yeni pozulma sayılır
  yaz('src/a.js', 'export function add(a,b){return a+b;}\n'); r = tor('tesdiq'); de(r.k === 0 && !/indi düşür/.test(r.m), 'düzələndən sonra tesdiq təmizdir', r.m);
  yaz('src/a.js', 'export function add(a,b){return a+b+2;}\n'); r = tor('yoxla', '--hamisi'); de(/1 POZULDU/.test(r.m), 'yenidən qırılan sınaq yeni pozulmadır', r.m);
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
