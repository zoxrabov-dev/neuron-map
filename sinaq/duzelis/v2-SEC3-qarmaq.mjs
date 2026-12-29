// SEC3 (qarmaq): daxili xəta «yoxlandı, heç nə tapılmadı» kimi görünmür — bir sətir deyilir, çıxış kodu 0, yazı saxlanmır
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const PAKET = fileURLToPath(new URL('../../', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-'));
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['NODE_TEST_CONTEXT', 'NODE_OPTIONS']) delete env[k];
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
const P = path.join(D, 'p'), yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
const is = (arg, o = {}) => spawnSync(process.execPath, arg, { cwd: P, encoding: 'utf8', timeout: 60000, windowsHide: true, ...o, env: { ...env, ...o.env } }), git = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: P, encoding: 'utf8' });
const hook = (ses, h, t, ti, muhit = {}) => is([path.join(PAKET, 'qarmaq', 'qarmaq.mjs')], { input: JSON.stringify({ session_id: ses, cwd: P, hook_event_name: h, tool_name: t, tool_input: ti, tool_response: {} }), env: { TOR_QARMAQ_VAXT: '30000', ...muhit } });
const oxu = m => { try { return JSON.parse(m.stdout); } catch { return null; } }, qeyd = m => oxu(m)?.hookSpecificOutput?.additionalContext ?? oxu(m)?.systemMessage ?? '', red = m => oxu(m)?.hookSpecificOutput?.permissionDecision === 'deny', sus = m => m.status === 0 && !m.stdout;
const f = x => path.join(P, x), E = () => ({ file_path: f('src/a.js'), old_string: 'function f()', new_string: 'function g()' });
try {
  fs.mkdirSync(P); yaz('src/a.js', 'export function f(){return 1}\n'); yaz('src/b.js', "import {f} from './a.js';\nf();\n");
  git('init', '-q', '.'); git('add', '-A'); git('commit', '-qm', 'ilk'); de(is([path.join(PAKET, 'tor.mjs'), 'qos', '.']).status === 0, 'qoşulur');
  const S = f('.tor/5-yaddas/sessiya'), bir = (m, sozu = /bu yazı yoxlanmadı \(daxili xəta: «/) => { const q = qeyd(m); return m.status === 0 && !red(m) && sozu.test(q) && !q.includes('\n') && !/ at .+:\d+:\d+/.test(q) && (q.match(/«(.*)»/)?.[1].length ?? 999) <= 120; };
  let m = hook('t', 'PreToolUse', 'Edit', E()); de(red(m), 'sağlam: dəqiq qırıq saxlanır', m.stdout); de(sus(hook('t2', 'PostToolUse', 'Bash', { command: 'ls' })), 'sağlam: dəyişiklik yoxdursa susur');
  // işçidə istisna: hal.json yerində qovluq
  const H = path.join(S, 'hal.json'); fs.rmSync(H, { force: true }); fs.mkdirSync(H);
  for (const isci of ['0', '1']) { const o = { TOR_QARMAQ_ISCI: isci };
    m = hook('a' + isci, 'PreToolUse', 'Edit', E(), o); de(bir(m), 'işçi xətası, yazıdan əvvəl (' + isci + ')', m.stdout);
    m = hook('b' + isci, 'PostToolUse', 'Edit', E(), o); de(bir(m) && oxu(m).hookSpecificOutput.hookEventName === 'PostToolUse', 'işçi xətası, yazıdan sonra (' + isci + ')', m.stdout);
    m = hook('c' + isci, 'PostToolUse', 'Read', { file_path: f('src/a.js') }, o); de(bir(m, /bu fayl yoxlanmadı \(daxili xəta/), 'işçi xətası, oxuyanda (' + isci + ')', m.stdout); }
  for (const [d, re] of [['en', /this edit was not checked \(internal error/], ['ru', /эта правка не проверена \(внутренняя ошибка/]]) { m = hook(d, 'PreToolUse', 'Edit', E(), { TOR_DIL: d }); de(re.test(qeyd(m)) && !/[əğışçöü]/i.test(qeyd(m).replace(/["«].*["»]/, '')), d, m.stdout); }
  fs.rmdirSync(H);
  // əsas axında istisna: forması pozulmuş sessiya faylı
  /* qarmaq yalnız öz möhürü ilə yazılmış yaddaşı oxuyur: pozuq forma da möhürlü yazılır (açıq mətn sadəcə yoxdur sayılır — aşağıda) */ process.env.TOR_EV = env.TOR_EV; const { bagla } = await import('../../lib/yerli.mjs');
  yaz('.tor/5-yaddas/sessiya/pis.json', bagla('{"v":1,"a":{"":{}}}')); m = hook('pis', 'PreToolUse', 'Edit', E()); de(bir(m), 'əsas axın xətası', m.stdout);
  // iş bitəndə də susmur
  yaz('.tor/5-yaddas/sessiya/st.json', bagla('{"v":1,"fayl":["src/a.js"],"kohne":[],"dur":5,"a":{}}')); yaz('src/a.js', 'export function g(){return 1}\n'); m = hook('st', 'Stop', undefined, {}); de(m.status === 0 && /son dəyişiklik yoxlanmadı \(daxili xəta/.test(oxu(m)?.systemMessage ?? '') && !oxu(m).decision, 'Stop', m.stdout); git('checkout', '-q', 'src');
  // girişin emalında istisna
  m = hook('g', 'PreToolUse', 'mcp__fs__edit_file', { path: f('a'.repeat(5000)) }); de(bir(m), 'giriş xətası', m.stdout);
  // işçi axını ümumiyyətlə qalxmır
  fs.writeFileSync(path.join(D, 'partla.mjs'), "import { isMainThread } from 'node:worker_threads'; if (!isMainThread) throw new Error('partladi\\n  «ikinci» sətir');\n");
  m = hook('w', 'PreToolUse', 'Edit', E(), { TOR_QARMAQ_ISCI: '0', NODE_OPTIONS: '--import ' + new URL('file:///' + path.join(D, 'partla.mjs').replace(/\\/g, '/').replace(/^\//, '')).href }); de(bir(m), 'işçi axını yıxılır', m.stdout + m.stderr);
  // sessiyaya yazmaq olmur: dəqiq qırıq saxlanmır, amma susulmur; qorunan yerdə də
  fs.rmSync(S, { recursive: true, force: true }); fs.writeFileSync(S, 'fayl');
  m = hook('y', 'PreToolUse', 'Edit', E()); de(bir(m), 'sessiya yazılmır', m.stdout);
  yaz('.tor/6-qayda/qaydalar.json', '{"qoruma":[{"yer":"src","soz":"x"}]}'); m = hook('q', 'PreToolUse', 'Write', { file_path: f('src/n.env'), content: '1' }); de(bir(m), 'qorunan yerdə nişan yazılmır', m.stdout);
} finally { try { fs.rmSync(D, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* işçi hələ bağlanır */ } }
console.log(`${ok} / ${ok + sehv} düz`); if (sehv) process.exitCode = 1;
