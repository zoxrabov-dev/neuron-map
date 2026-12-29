// g7-LABEL: «sual» güclü / orta / zəif sözlərinin sıra olduğunu, ehtimal olmadığını deyir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 900)}`); } };
const yazF = (f, s) => { fs.mkdirSync(path.dirname(path.join(P, f)), { recursive: true }); fs.writeFileSync(path.join(P, f), s); };
const tor = (...x) => { const r = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), ...x], { cwd: P, encoding: 'utf8', timeout: 60_000, env: { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' } }); return { k: r.status, m: r.stdout + r.stderr }; };
// tərcümədə «…» və "…" içindəki adlardan başqa Azərbaycan hərfi qalmır
const temiz = m => !/[əğışçöüƏĞİŞÇÖÜ]/.test(m.replace(/"[^"\n]*"|«[^»\n]*»|`[^`\n]*`/g, '').replace(/ ⟵ .*/g, ''));
try {
  fs.mkdirSync(P);
  yazF('src/core.js', 'export function core(x) { return x + 1; }\n'); yazF('src/a.js', "import { core } from './core.js';\nexport const a = () => core(1);\n");
  de(tor('qos', '.').k === 0, 'qos');
  let r = tor('sual', 'src/core.js#core'); de((r.m.match(/SIRA: güclü \/ orta \/ zəif/g) ?? []).length === 1, 'az: bir sətir', r.m);
  r = tor('sual', 'src/core.js#core', '--lang=en'); de(/RANK: strong \/ medium \/ weak .*not a probability/.test(r.m) && temiz(r.m), 'en', r.m);
  r = tor('sual', 'src/core.js#core', '--lang=ru'); de(/ПОРЯДОК: .*не вероятность/.test(r.m) && temiz(r.m), 'ru', r.m);
  r = tor('sual', 'src/core.js#core', '--json'); de(!/SIRA|ehtimal/.test(r.m), 'json dəyişmir', r.m);
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
