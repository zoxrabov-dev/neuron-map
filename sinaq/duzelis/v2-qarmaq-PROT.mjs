// qarmaq-PROT1, PROT2, ONCE2: qorunan yerdə hər fərqli yazı saxlanır (yeni fayl, .env, notebook, MCP də); saxlanmış qırığı BAŞQA yazı fayla salanda yazıdan sonra bir dəfə deyilir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const PAKET = fileURLToPath(new URL('../../', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-'));
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['NODE_TEST_CONTEXT', 'NODE_OPTIONS']) delete env[k];
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
const P = path.join(D, 'p'), yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
const is = (arg, o = {}) => spawnSync(process.execPath, arg, { cwd: P, encoding: 'utf8', timeout: 60000, windowsHide: true, ...o, env: { ...env, ...o.env } }), tor = (...a) => is([path.join(PAKET, 'tor.mjs'), ...a]);
const git = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: P, encoding: 'utf8' });
const hook = (ses, h, t, ti, muhit = {}) => is([path.join(PAKET, 'qarmaq', 'qarmaq.mjs')], { input: JSON.stringify({ session_id: ses, cwd: P, hook_event_name: h, tool_name: t, tool_input: ti, tool_response: {} }), env: { TOR_QARMAQ_VAXT: '30000', ...muhit } }).stdout;
const oxu = m => { try { return JSON.parse(m); } catch { return null; } }, red = m => oxu(m)?.hookSpecificOutput?.permissionDecision === 'deny', qorunur = m => red(m) && /qorunan yerdir/.test(m) && /«ask first»/.test(m);
const f = x => path.join(P, x);
try {
  fs.mkdirSync(P);
  yaz('package.json', '{"type":"module"}\n'); yaz('src/pay/fee.js', 'export function fee(a) { return a * 2; }\n'); yaz('src/pay/rates.env', 'RATE=1\n'); yaz('src/pay/n.ipynb', '{"cells":[]}\n');
  yaz('src/util.js', 'export function price(a) { return a * 2; }\n'); yaz('src/a.js', 'import { price } from "./util.js";\nexport const t = price(1);\n'); yaz('src/payout.js', 'export const p = 1;\n');
  git('init', '-q', '.'); git('add', '-A'); git('commit', '-qm', 'ilk');
  de(tor('qos', '.').status === 0, 'qoşulur'); de(tor('qayda', 'qoru', 'src/pay', 'ask first').status === 0, 'qayda yazılır');
  // PROT1: yaddaş yalnız eyni yazıdır — qrafdakı faylda
  const A = { file_path: f('src/pay/fee.js'), content: 'export function fee(a) { return 0; }\n' }, B = { ...A, content: 'export function fee(a) { return a * 1000; }\n' };
  let m = hook('s1', 'PreToolUse', 'Write', A); de(qorunur(m), 'qorunan fayla yazı saxlanır', m);
  m = hook('s1', 'PreToolUse', 'Write', B); de(qorunur(m), 'BAŞQA yazı yenə saxlanır', m);
  de(!hook('s1', 'PreToolUse', 'Write', A) && !hook('s1', 'PreToolUse', 'Write', B), 'eyni yazının təkrarı keçir');
  // PROT2: qrafın görmədiyi fayllar
  const hallar = [['yeni fayl', 'Write', { file_path: f('src/pay/new.js'), content: 'export const z = 1;\n' }, { content: 'export const z = 2;\n' }], ['.env', 'Edit', { file_path: f('src/pay/rates.env'), old_string: 'RATE=1', new_string: 'RATE=999' }, { new_string: 'RATE=5' }],
    ['dərin yeni qovluq (.csv)', 'Write', { file_path: f('src/pay/x/y/t.csv'), content: 'a,b\n' }, { content: 'c\n' }], ['notebook', 'NotebookEdit', { notebook_path: f('src/pay/n.ipynb'), new_source: 'x = 1' }, { new_source: 'x = 2' }],
    ['MCP yazı aləti', 'mcp__fs__edit_file', { path: f('src/pay/rates.env'), edits: [{ oldText: 'RATE=1', newText: 'RATE=2' }] }, { edits: [{ oldText: 'RATE=1', newText: 'RATE=3' }] }]];
  hallar.forEach(([ad, t, ti, basqa], i) => { const s = 'h' + i; let x = hook(s, 'PreToolUse', t, ti); de(qorunur(x), ad + ': saxlanır', x); x = hook(s, 'PreToolUse', t, ti); de(!x, ad + ': təkrar keçir', x); x = hook(s, 'PreToolUse', t, { ...ti, ...basqa }); de(qorunur(x), ad + ': başqa yazı saxlanır', x); });
  // vaxt çatmasa da qorunan yer saxlanır, təkrar keçir
  const V = { file_path: f('src/pay/v.env'), content: 'A=1\n' }; m = hook('v', 'PreToolUse', 'Write', V, { TOR_QARMAQ_VAXT: '120', TOR_QARMAQ_ISCI: '0' }); de(qorunur(m), 'vaxt həddi: yenə saxlanır', m); de(!red(hook('v', 'PreToolUse', 'Write', V)), 'vaxt həddi: təkrar keçir');
  m = hook('e', 'PreToolUse', 'Write', { file_path: f('src/pay/l.env'), content: '1' }, { TOR_DIL: 'en' }); de(red(m) && !/[əğışçöü]/i.test(m), 'ingiliscə', m);
  // qorunmayan yer: adı oxşar qonşu, zərərsiz yazı
  for (const [ad, ti] of [['oxşar adlı qonşu (payout.js)', { file_path: f('src/payout.js'), content: 'export const p = 2;\n' }], ['kənarda yeni fayl', { file_path: f('src/new.env'), content: 'A=1\n' }]]) { const x = hook('k', 'PreToolUse', 'Write', ti); de(!red(x), ad + ': saxlanmır', x); }
  // ONCE2
  const R1 = { file_path: f('src/util.js'), old_string: 'function price(', new_string: 'function cost(' }, R2 = { file_path: f('src/util.js'), old_string: 'function price(a) { return a * 2; }', new_string: 'function cost(a) { return a * 3; }' };
  m = hook('o', 'PreToolUse', 'Edit', R1); de(red(m), 'dəqiq qırıq saxlanır', m); m = hook('o', 'PreToolUse', 'Edit', R2); de(!red(m), 'eyni qırıq ikinci dəfə saxlanmır', m);
  const kohne = fs.readFileSync(f('src/util.js'), 'utf8'); yaz('src/util.js', 'export function cost(a) { return a * 3; }\n');
  m = hook('o', 'PostToolUse', 'Edit', R2); de(/əlaqə qırılıb/.test(m) && /price/.test(m), 'BAŞQA yazı qırığı salanda yazıdan sonra deyilir', m); m = hook('o', 'PostToolUse', 'Edit', R2); de(!m, 'yalnız bir dəfə', m);
  yaz('src/util.js', kohne); de(red(hook('t', 'PreToolUse', 'Edit', R1)) && !hook('t', 'PreToolUse', 'Edit', R1), 'saxlanır, təkrar keçir');
  yaz('src/util.js', 'export function cost(a) { return a * 2; }\n'); m = hook('t', 'PostToolUse', 'Edit', R1); de(!m, 'saxlanmış yazının özü təkrar edilibsə, yazıdan sonra susur', m);
  m = hook('t', 'Stop', 'x', {}); de(oxu(m)?.decision === 'block', 'Stop əvvəlki kimi saxlayır', m);
  // hüceyrə qaydası («fayl#ad», qrafla yoxlanır): hər fərqli dəyişiklik saxlanır, həmin hüceyrəyə dəyməyən yazı — yox
  yaz('src/util.js', kohne); de(tor('qayda', 'qoru', 'src/util.js#price', 'ask first').status === 0, 'hüceyrə qaydası'); const H = n => ({ file_path: f('src/util.js'), old_string: 'return a * 2;', new_string: `return a * ${n};` });
  m = hook('c', 'PreToolUse', 'Edit', H(5)); de(qorunur(m), 'hüceyrə: saxlanır', m); m = hook('c', 'PreToolUse', 'Edit', H(6)); de(qorunur(m), 'hüceyrə: başqa yazı saxlanır', m); de(!hook('c', 'PreToolUse', 'Edit', H(5)), 'hüceyrə: təkrar keçir');
  m = hook('c', 'PreToolUse', 'Edit', { file_path: f('src/util.js'), old_string: 'export function', new_string: '// qeyd\nexport function' }); de(!red(m), 'hüceyrəyə dəyməyən yazı keçir', m);
  // simvolik keçidlə qorunan qovluğa yazı (keçid yaratmaq icazəsi olmayan sistemdə buraxılır)
  let kecid = true; try { fs.symlinkSync(f('src/pay'), f('src/kecid'), 'junction'); } catch { kecid = false; }
  if (kecid) { m = hook('y', 'PreToolUse', 'Write', { file_path: f('src/kecid/z.env'), content: '1' }); de(qorunur(m), 'keçidlə yazı saxlanır', m); }
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
