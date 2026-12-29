// SEC2: .tor daxilində simvolik keçid varsa, qarmaq heç yerə yazmır, bunu sessiyada bir dəfə deyir və istifadəçinin yazısını saxlamır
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
  let m = hook('t', 'PreToolUse', 'Edit', E()); de(red(m), 'keçidsiz: dəqiq qırıq saxlanır', m.stdout);
  const COL = path.join(D, 'col'), siyahi = () => fs.readdirSync(COL, { recursive: true }).join(' ');
  for (const [i, yer] of ['.tor/5-yaddas/sessiya', '.tor/2-huceyre', '.tor/5-yaddas/lnk'].entries()) {
    fs.mkdirSync(COL, { recursive: true }); const l = f(yer), kohne = l + '.kohne', var_ = fs.existsSync(l); if (var_) fs.renameSync(l, kohne); fs.symlinkSync(COL, l, 'junction');
    const s = 's' + i; m = hook(s, 'PostToolUse', 'Edit', E()); de(m.status === 0 && /simvolik keçid/.test(qeyd(m)) && qeyd(m).includes(yer), yer + ': deyilir', m.stdout + m.stderr);
    de(sus(hook(s, 'PostToolUse', 'Edit', E())) && sus(hook(s, 'PreToolUse', 'Edit', E())) && sus(hook(s, 'Stop', undefined, {})), yer + ': ikinci dəfə susur');
    m = hook(s + 'p', 'PreToolUse', 'Edit', E()); de(!red(m) && /simvolik keçid/.test(qeyd(m)), yer + ': yazı saxlanmır, yoxlanmadığı deyilir', m.stdout);
    m = hook(s + 'e', 'PreToolUse', 'Edit', E(), { TOR_DIL: 'en' }); de(/symbolic link/.test(qeyd(m)) && !/[əğışçöü]/i.test(qeyd(m)), yer + ': ingiliscə', m.stdout);
    de(!siyahi(), yer + ': keçidin o tayına heç nə yazılmır', siyahi());
    fs.unlinkSync(l); if (var_) fs.renameSync(kohne, l);
  }
  m = hook('son', 'PreToolUse', 'Edit', E()); de(red(m), 'keçid silinəndən sonra yenə yoxlanır', m.stdout);
} finally { try { fs.rmSync(D, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* işçi hələ bağlanır */ } }
console.log(`${ok} / ${ok + sehv} düz`); if (sehv) process.exitCode = 1;
