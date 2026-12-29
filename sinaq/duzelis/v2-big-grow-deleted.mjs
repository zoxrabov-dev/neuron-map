// Qoşulandan sonra ölçü həddini aşan fayl silinməyib: diff və qarmaq onun hüceyrələrini «yoxdur» demir, «çox böyükdür» qeydi bir dəfə çıxır;
// kiçiləndə köhnə oxu ilə tutuşdurulur; həqiqətən silinən fayl yenə deyilir. İşlətmə: node sinaq/duzelis/v2-big-grow-deleted.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const kok = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), env = { ...process.env, TOR_EV: path.join(kok, 'ev'), TOR_DIL: 'az', TOR_QARMAQ_VAXT: '8000' };
const N = path.join(import.meta.dirname, '..', '..'), p = path.join(kok, 'p'); let ok = 0, sehv = 0;
const de = (sert, ad, iz = '') => { if (sert) { ok++; console.log('düz  ', ad); } else { sehv++; console.log('SƏHV ', ad, String(iz).slice(0, 900)); } };
const yaz = (f, m) => fs.writeFileSync(path.join(p, f), m), sh = (c, a, o = {}) => spawnSync(c, a, { cwd: p, env, encoding: 'utf8', timeout: 30000, ...o }), tor = (...x) => sh(process.execPath, [path.join(N, 'tor.mjs'), ...x]);
const qarmaq = (hadise, x = {}) => sh(process.execPath, [path.join(N, 'qarmaq', 'qarmaq.mjs')], { input: JSON.stringify({ hook_event_name: hadise, session_id: 's1', cwd: p, ...x }) }).stdout;
const J = '{ "port": 80 }\n', D = 'export function load() { return 1; }\n', boyukJ = '{ "port": 80, "pad": "' + 'x'.repeat(500_000) + '" }\n', boyukD = D + ('// ' + 'x'.repeat(100) + '\n').repeat(16_000);
const yazi = (f, m) => { const ti = { file_path: path.join(p, f), content: m }, a = qarmaq('PreToolUse', { tool_name: 'Write', tool_input: ti }); yaz(f, m); return a + qarmaq('PostToolUse', { tool_name: 'Write', tool_input: ti }); };
try { fs.mkdirSync(p); yaz('c.json', J); yaz('m.js', 'import c from "./c.json";\nimport { load } from "./data.js";\nconsole.log(c.port, load());\n'); yaz('data.js', D); sh('git', ['init', '-q']); tor('connect', '.');
  const q = yazi('data.js', boyukD) + yazi('c.json', boyukJ) + qarmaq('Stop');
  de(!/yoxdur|silinib|çıxıb/.test(q), 'qarmaq böyüyən fayla «silinib» demir', q);
  let r = tor('diff', '--json'), x = r.stdout + r.stderr; de(!/yoxdur|silinib|çıxıb/.test(r.stdout) && /"qiriq":\[\]/.test(r.stdout), 'diff qırıq demir', x);
  de((r.stderr.match(/çox böyükdür, oxunmadı/g) ?? []).length === 1 && /«c\.json»/.test(r.stderr) && /«data\.js»/.test(r.stderr), 'diff «çox böyükdür» qeydini bir dəfə deyir', x);
  r = tor('diff', '--lang=en'); de(/too large/.test(r.stderr) && !/[əğışçöü]/i.test(r.stderr.replace(/"[^"]*"|«[^»]*»/g, '')), 'qeyd ingiliscə', r.stderr);
  tor('connect', '.'); yaz('data.js', 'export function other() { return 1; }\n'); r = tor('diff');
  de(r.status === 2 && /load/.test(r.stdout), 'kiçilən faylda itən ad yenə deyilir (dayaqda köhnə oxu qalıb)', r.status + r.stdout + r.stderr);
  yaz('data.js', boyukD); tor('diff'); fs.rmSync(path.join(p, 'data.js')); r = tor('diff'); de(r.status === 2 && /✖/.test(r.stdout) && /data/.test(r.stdout), 'həqiqətən silinən fayl deyilir', r.status + r.stdout + r.stderr);
} finally { fs.rmSync(kok, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
