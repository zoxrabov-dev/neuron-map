// SEC3: layihə ilə gələn qaydalar.json və ayar.json etibarsız girişdir: səhv forma çökdürmür, qırıq susdurulmur, düz qeydlər qalır
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), kok = path.join(D, 'l'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 600)}`); } };
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; delete env.TOR_ACIQ;
const tor = (...x) => { const r = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), ...x], { cwd: kok, encoding: 'utf8', env, timeout: 60_000 }); return { k: r.status, m: r.stdout + r.stderr, o: r.stdout, e: r.stderr }; };
const yaz = (f, m) => { fs.mkdirSync(path.dirname(path.join(kok, f)), { recursive: true }); fs.writeFileSync(path.join(kok, f), m); };
const qarmaq = () => spawnSync(process.execPath, [path.join(N, 'qarmaq/qarmaq.mjs')], { input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Edit', session_id: 's1', cwd: kok, tool_input: { file_path: path.join(kok, 'src/a.js'), old_string: 'function f()', new_string: 'function g()' } }), encoding: 'utf8', env: { ...env, TOR_QARMAQ_VAXT: '8000' }, cwd: kok, timeout: 60_000 }).stdout;
const Q = '.tor/6-qayda/qaydalar.json', A = '.tor/ayar.json', qirilib = () => yaz('src/a.js', 'export function g(){return 1}\n'), duzelt = () => yaz('src/a.js', 'export function f(){return 1}\n');
try {
  duzelt(); yaz('src/b.js', "import {f} from './a.js';\nf();\n");
  for (const q of ['{"qoruma":[{}]}', '{"cut":[{}]}', '{"istiqamet":5}', 'null', '7', '[]', '{"cut":[{"fayllar":[1]}],"istiqamet":[null]}', '{ pozuq']) { yaz(Q, q); let r = tor('qos', '.'); de(r.k === 0 && !/TypeError|daxili xəta/.test(r.m), 'qos: ' + q, r.m); de(fs.readFileSync(path.join(kok, Q), 'utf8') === q, 'qos istifadəçinin faylının üstünə yazmır: ' + q, fs.readFileSync(path.join(kok, Q), 'utf8'));
    qirilib(); r = tor('bax'); de(r.k === 2 && !/TypeError|daxili xəta/.test(r.m), 'bax qırığı deyir: ' + q, r.k + ' ' + r.m); de((r.e.match(/qaydalar\.json: /g) ?? []).length === (q === 'null' || q === '7' || q === '[]' || q.startsWith('{') ? 1 : 0), 'bir xəbərdarlıq sətri: ' + q, r.e); duzelt(); }
  yaz(Q, '{"qoruma":[{}]}'); tor('qos', '.'); de(qarmaq().length > 0, 'qarmaq dəqiq qırığı yenə deyir');
  // düz qeyd səhv qonşusu ilə atılmır (sözsüz qoruma da qalır)
  yaz(Q, '{"qoruma":[{},{"yer":"src/a.js"},{"yer":"src/b.js","soz":"pul"}]}'); yaz('src/a.js', 'export function f(){return 2}\n'); let r = tor('bax'); de(r.k === 2 && /qorunan yer/.test(r.m) && /səhv olan 1 qeyd/.test(r.m), 'düz qoruma qalır', r.m);
  r = tor('bax', '--json'); de(JSON.parse(r.o).qiriq.some(x => x.nov === 'qorunan yer'), '--json təmizdir', r.o); duzelt();
  for (const a of ['null', '5', '[1]', '"x"', '{"oxunma":[{"toString":1}]}', '{"oxunma":5,"python":{}}']) { yaz(A, a); r = tor('qos', '.'); de(r.k === 0 && !/TypeError|daxili xəta/.test(r.m), 'qos, ayar: ' + a, r.m); qirilib(); r = tor('bax'); de(r.k === 2 && !/TypeError|daxili xəta/.test(r.m), 'bax, ayar: ' + a, r.k + ' ' + r.m); duzelt(); }
  yaz(A, '{"oxunma":["src/b.js",7]}'); r = tor('qos', '.'); de(/1 fayl oxunmur \(src\/b\.js\)/.test(r.m), 'düz istisna qalır', r.m);
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
