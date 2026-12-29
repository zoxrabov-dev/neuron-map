// g3-NONE: «QIRIQ: tapılmadı» — nəyin yoxlanmadığı deyilir, yalnız tapıntı olmayanda
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 900)}`); } };
const yazF = (f, s) => { fs.mkdirSync(path.dirname(path.join(P, f)), { recursive: true }); fs.writeFileSync(path.join(P, f), s); };
const tor = (...x) => { const r = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), ...x], { cwd: P, encoding: 'utf8', timeout: 60_000, env: { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' } }); return { k: r.status, m: r.stdout + r.stderr }; };
// tərcümədə «…» və "…" içindəki adlardan başqa Azərbaycan hərfi qalmır
const temiz = m => !/[əğışçöüƏĞİŞÇÖÜ]/.test(m.replace(/"[^"\n]*"|«[^»\n]*»|`[^`\n]*`/g, '').replace(/ ⟵ .*/g, ''));
try {
  fs.mkdirSync(P);
  yazF('package.json', '{"name":"p","type":"module"}\n'); yazF('m.js', 'export function f(a) { return a + 1; }\n'); yazF('n.js', "import { f } from './m.js';\nexport const g = () => f(1);\n");
  de(tor('qos', '.').k === 0, 'qos'); yazF('m.js', 'export function f(a) { return a + 2; }\n');
  let r = tor('bax'); de(/QIRIQ: tapılmadı\n.*yoxlanmayıb.*tor yoxla/.test(r.m) && !/QIRIQ: yoxdur/.test(r.m), 'az', r.m);
  r = tor('bax', '--lang=en'); de(/BROKEN: none found\n.*not checked.*tor check/.test(r.m) && temiz(r.m), 'en', r.m);
  r = tor('bax', '--lang=ru'); de(/СЛОМАНО: не найдено\n.*не проверено.*tor check/.test(r.m) && temiz(r.m), 'ru', r.m);
  yazF('m.js', 'export function h(a) { return a; }\n'); r = tor('bax'); de(r.k === 2 && /QIRIQ: \d/.test(r.m) && !/yoxlanmayıb; sübut/.test(r.m), 'tapıntı olanda əlavə sətir yoxdur', r.m);
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
