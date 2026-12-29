// g8-BIGFILE: ölçüsünə görə oxunmayan fayl qoşulanda deyilir; soruşulanda «yoxdur» deyilmir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 900)}`); } };
const yazF = (f, s) => { fs.mkdirSync(path.dirname(path.join(P, f)), { recursive: true }); fs.writeFileSync(path.join(P, f), s); };
const tor = (...x) => { const r = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), ...x], { cwd: P, encoding: 'utf8', timeout: 60_000, env: { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' } }); return { k: r.status, m: r.stdout + r.stderr }; };
// tərcümədə «…» və "…" içindəki adlardan başqa Azərbaycan hərfi qalmır
const temiz = m => !/[əğışçöüƏĞİŞÇÖÜ]/.test(m.replace(/"[^"\n]*"|«[^»\n]*»|`[^`\n]*`/g, '').replace(/ ⟵ .*/g, ''));
try {
  fs.mkdirSync(P);
  yazF('src/b.js', "import { gen1 } from './generated.js';\nexport const b = () => gen1(1);\n");
  let s = ''; for (let i = 0; s.length < 1_700_000; i++) s += `export function gen${i}(x) { return x + ${i}; }\n`; yazF('src/generated.js', s); yazF('data/big.json', JSON.stringify({ a: 'x'.repeat(500_000) }));
  let r = tor('qos', '.'); de(r.k === 0 && /2 fayl çox böyükdür, oxunmadı: .*«src\/generated\.js»/.test(r.m) && /1,5 MB/.test(r.m), 'qos: say, ad və hədd', r.m);
  for (const x of ['src/generated.js', 'src/generated.js#gen1', 'generated.js:3', 'data/big.json']) { r = tor('sual', x); de(r.k === 3 && /çox böyükdür/.test(r.m) && !/fayl yoxdur/.test(r.m), 'sual ' + x, r.m); }
  r = tor('sual', 'src/yoxdur.js'); de(r.k === 3 && /belə fayl yoxdur/.test(r.m), 'olmayan fayl yenə «yoxdur»', r.m);
  const j = JSON.parse(tor('sual', 'src/generated.js', '--json').m); de(j.error === 'too_large' && j.boyuk === 'src/generated.js', 'json', JSON.stringify(j));
  for (const d of ['en', 'ru']) { r = tor('qos', '.', '--lang=' + d); de(r.k === 0 && temiz(r.m) && /generated\.js/.test(r.m), d + ': qos', r.m); r = tor('sual', 'src/generated.js', '--lang=' + d); de(r.k === 3 && temiz(r.m), d + ': sual', r.m); }
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
