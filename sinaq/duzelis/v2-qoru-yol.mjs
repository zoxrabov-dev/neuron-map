// «qayda qoru»: torun oxumadığı fayl və papka da qoruna bilər (.env, migrations/, Dockerfile) — qarmaq qorunan yeri yoldan tanıyır.
// Diskdə olmayan və ya layihədən kənara çıxan yol qəbul edilmir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const PAKET = fileURLToPath(new URL('../../', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-'));
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['NODE_TEST_CONTEXT', 'NODE_OPTIONS', 'TOR_ACIQ']) delete env[k];
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
const P = path.join(D, 'p'), yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
const is = (arg, o = {}) => spawnSync(process.execPath, arg, { cwd: P, encoding: 'utf8', timeout: 60000, windowsHide: true, ...o, env: { ...env, ...o.env } }), tor = (...a) => is([path.join(PAKET, 'tor.mjs'), ...a]), cix = m => (m.stdout ?? '') + (m.stderr ?? '');
const git = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: P, encoding: 'utf8' });
const hook = (ses, t, ti) => is([path.join(PAKET, 'qarmaq', 'qarmaq.mjs')], { input: JSON.stringify({ session_id: ses, cwd: P, hook_event_name: 'PreToolUse', tool_name: t, tool_input: ti, tool_response: {} }), env: { TOR_QARMAQ_VAXT: '30000' } });
const red = m => { try { return JSON.parse(m.stdout)?.hookSpecificOutput?.permissionDecision === 'deny'; } catch { return false; } };
const qaydalar = () => JSON.parse(fs.readFileSync(path.join(P, '.tor/6-qayda/qaydalar.json'), 'utf8')).qoruma.map(q => q.yer);
try {
  fs.mkdirSync(P); yaz('src/a.js', 'export const a = 1\n'); yaz('.env', 'X=1\n'); yaz('migrations/001.sql', 'create table t(x int);\n'); yaz('Dockerfile', 'FROM node\n');
  git('init', '-q', '.'); git('add', '-A', '-f'); git('commit', '-qm', 'ilk'); de(tor('qos', '.').status === 0, 'qoşulur');
  for (const y of ['.env', 'migrations', 'migrations/001.sql', 'Dockerfile', 'src/a.js', 'src', 'src/a.js#a']) { const m = tor('qayda', 'qoru', y, 'toxunma'); de(m.status === 0 && qaydalar().includes(y), `«${y}» qorunur`, cix(m)); }
  { const m = tor('rules', 'protect', 'migrations/', 'toxunma'); de(m.status === 0 && qaydalar().filter(x => x === 'migrations').length === 1, 'sondakı «/» eyni yerdir', cix(m)); }
  for (const y of ['yoxdur.txt', '../kenar', path.join(os.tmpdir(), 'x'), '.', 'src/../../kenar']) { const m = tor('qayda', 'qoru', y, 'toxunma'); de(m.status !== 0 && /Belə yer yoxdur/.test(cix(m)) && !qaydalar().includes(y), `«${y}» qəbul edilmir`, cix(m)); }
  // qarmaq: torun oxumadığı qorunan fayla yazı saxlanır
  let m = hook('s1', 'Write', { file_path: path.join(P, '.env'), content: 'X=2\n' }); de(red(m) && /qorunan yer/.test(m.stdout), '.env-ə yazı saxlanır', m.stdout || m.stderr);
  m = hook('s1', 'Write', { file_path: path.join(P, 'migrations/002.sql'), content: 'drop table t;\n' }); de(red(m), 'qorunan papkada yeni fayl saxlanır', m.stdout || m.stderr);
  m = hook('s1', 'Write', { file_path: path.join(P, 'README.md'), content: 'salam\n' }); de(!red(m), 'qorunmayan fayl keçir', m.stdout || m.stderr);
  // qayda faylı pozulub (birləşmə münaqişəsinin nişanları): qorunan yerlər sönür — qarmaq bunu yazıdan sonra sessiyada bir dəfə deyir
  { const QF = path.join(P, '.tor/6-qayda/qaydalar.json'), duz = fs.readFileSync(QF, 'utf8'); fs.writeFileSync(QF, '<<<<<<< HEAD\n' + duz + '\n=======\n{}\n>>>>>>> budaq\n');
    const sonra = ses => is([path.join(PAKET, 'qarmaq', 'qarmaq.mjs')], { input: JSON.stringify({ session_id: ses, cwd: P, hook_event_name: 'PostToolUse', tool_name: 'Write', tool_input: { file_path: path.join(P, 'src/a.js'), content: 'export const a = 2\n' }, tool_response: {} }), env: { TOR_QARMAQ_VAXT: '30000' } });
    yaz('src/a.js', 'export const a = 2\n'); let m = sonra('q1'); de(/qaydalar\.json oxunmur/.test(m.stdout), 'pozuq qayda faylı: yazıdan sonra deyilir', m.stdout || m.stderr);
    yaz('src/a.js', 'export const a = 3\n'); m = sonra('q1'); de(!/qaydalar\.json oxunmur/.test(m.stdout), 'pozuq qayda faylı: sessiyada bir dəfə', m.stdout || m.stderr);
    fs.writeFileSync(QF, duz); yaz('src/a.js', 'export const a = 4\n'); m = sonra('q2'); de(!/qaydalar\.json oxunmur/.test(m.stdout), 'düzələn qayda faylı: xəbərdarlıq yoxdur', m.stdout || m.stderr); }
} catch (e) { de(false, 'sınaq özü çökdü', e?.stack ?? e); } finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exit(sehv ? 1 : 0);
