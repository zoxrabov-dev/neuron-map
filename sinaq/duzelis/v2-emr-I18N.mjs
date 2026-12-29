// emr-I18N: torun öz «işləyəndə birlikdə» nişanı, .tor keçid imtinaları və say uyğunluğu (1 file, 1 test file …) en/ru-da
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { cevir } from '../../lib/dil.mjs';
const TOR = fileURLToPath(new URL('../../tor.mjs', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-'));
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['NODE_TEST_CONTEXT', 'NODE_OPTIONS']) delete env[k];
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
const P = path.join(D, 'p'), yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
const tor = (dil, ...a) => { const r = spawnSync(process.execPath, [TOR, ...a], { cwd: P, env: { ...env, TOR_DIL: dil }, encoding: 'utf8', timeout: 120000, windowsHide: true }); return { kod: r.status, m: r.stdout + r.stderr }; };
const git = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: P, encoding: 'utf8' });
const temiz = m => !/[əğışçöü]/i.test(m.replace(/"[^"\n]*"|«[^»\n]*»| ⟵ .*/g, ''));
try {
  // say: 1 olanda nə feil, nə isim cəm qalır; 2 və 5-də cəm qalır
  const C = [n => `DİQQƏT: ${n} fayl çox böyükdür, oxunmadı: "a.js" (hədd 1,5 MB; json, txt, md, yaml, xml üçün 400 kB)`, n => `${n} sınaq faylından heç bir sınaq nəticəsi gəlmədi, onlar yoxlanmış sayılmır:`,
    n => `DİQQƏT: ${n} fayl yazılışca pozuqdur, içi oxunmadı:`, n => `; gizli ${n} fayl oxunmadı`, n => `Çox böyük ${n} fayl oxunmayıb.`, n => `${n} funksiyanın izahı qısaldılıb`, n => `${n} yeni yazı var`,
    n => `DİQQƏT: Python 3.8+ tapılmadı, ${n} Python faylı sadə üsulla oxundu:`, n => `ETİBAR: bu layihədə qəsdən pozulan ${n} yerdə düşən işlərin 50 %-i siyahıda idi`, n => `${n} sınaq buraxılıb (skip/todo), onlar yoxlanmayıb`,
    n => `Bir dəyişiklik üçün ən çoxu ${n} yer yazılır: ən güclüləri.`, n => `; kor yer ${n}`, n => `${n} sınaq işlədi (hamısı),`];
  for (const f of C) { const bir = cevir(f(1), 'en');
    de(!/(?<![\d.,/])1 (?:[A-Za-z]+ ){0,2}?(files|tests|places|commits|functions|breaks|spots)\b/.test(bir) && !/(?<![\d.,/])1 (?:[a-z]+ ){0,3}(are|were|have|do)\b/.test(bir) && temiz(bir), 'en, 1: ' + bir, bir);
    for (const n of [1, 2, 5]) { const r = cevir(f(n), 'ru'); de(temiz(r) && !/(?<![\d.,/])1 (файлов|мест|тестов)|(?<![\d.,/])[25] (файл|место|тест)(?![а-яё])/.test(r), `ru, ${n}: ` + r, r); } }
  de(/2 deliberate breaks/.test(cevir('ETİBAR: bu layihədə qəsdən pozulan 2 yerdə düşən işlərin 50 %-i siyahıda idi', 'en')) && cevir('11 fayl', 'en') !== '1 file', '2 və 11 cəm qalır');
  // CLI: öz nişanı tərcümə olunur, layihənin adı toxunulmaz qalır
  yaz('package.json', '{"name":"p","type":"module","scripts":{"test":"node --test"}}\n'); yaz('src/a.js', 'export function topla(a, b) { return a + b; }\nexport function ikiqat(x) { return topla(x, x); }\n');
  yaz('src/b.js', 'import { ikiqat } from "./a.js";\nexport function hesab(x) { return ikiqat(x) + 1; }\n'); yaz('test/b.test.js', 'import test from "node:test"; import assert from "node:assert";\nimport { hesab } from "../src/b.js";\ntest("fayl yer sınaq", () => assert.equal(hesab(2), 5));\n');
  git('init', '-q', '.'); git('add', '-A'); git('commit', '-qm', 'ilk');
  let r = tor('az', 'qos', '.'); de(r.kod === 0, 'qoşulur', r.m); r = tor('az', 'yoxla', '--hamisi'); de(r.kod === 0, 'sınaq keçir, yol yazılır', r.m);
  fs.appendFileSync(path.join(P, 'test/b.test.js'), 'test("y", ()=>{\n');
  r = tor('az', 'bax'); de(/işləyəndə birlikdə/.test(r.m), 'az: nişan yerindədir', r.m);
  for (const [dil, soz] of [['en', /together at run time/], ['ru', /вместе при работе/]]) { r = tor(dil, 'diff'); de(soz.test(r.m) && !/işləyəndə/.test(r.m) && /"fayl yer sınaq"|«fayl yer sınaq»/.test(r.m), dil + ': nişan tərcümədə, layihənin sınaq adı olduğu kimi', r.m); }
  // .tor daxilində və .tor özü keçid olanda imtina (Windows-da keçid yaratmaq icazəsi olmaya bilər)
  let kecid = true; try { fs.symlinkSync(D, path.join(P, '.tor', 'kecid'), 'junction'); } catch { kecid = false; }
  if (kecid) for (const dil of ['en', 'ru']) for (const a of [['diff'], ['connect', '.']]) { r = tor(dil, ...a); de(r.kod !== 0 && temiz(r.m) && /link|ссылк/i.test(r.m), `${dil} ${a[0]}: keçid imtinası tərcümədə`, r.m); }
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
