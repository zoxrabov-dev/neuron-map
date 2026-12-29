// SEC1 (qarmaq): qarmağın öz yaddaşı (sessiya, hal, cavab, yavas) möhürlüdür — git pull ilə gələn açıq mətnli və ya gələcəyin vaxtı ilə yazılmış fayl onu susdura bilmir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const PAKET = fileURLToPath(new URL('../../', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-'));
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['NODE_TEST_CONTEXT', 'NODE_OPTIONS', 'TOR_ACIQ']) delete env[k];
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
const P = path.join(D, 'p'), yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
const is = (arg, o = {}) => spawnSync(process.execPath, arg, { cwd: P, encoding: 'utf8', timeout: 60000, windowsHide: true, ...o, env: { ...env, ...o.env } }), git = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: P, encoding: 'utf8' });
const hook = (ses, h, t, ti, muhit = {}) => is([path.join(PAKET, 'qarmaq', 'qarmaq.mjs')], { input: JSON.stringify({ session_id: ses, cwd: P, hook_event_name: h, tool_name: t, tool_input: ti, tool_response: {} }), env: { TOR_QARMAQ_VAXT: '30000', ...muhit } });
const oxu = m => { try { return JSON.parse(m.stdout); } catch { return null; } }, red = m => oxu(m)?.hookSpecificOutput?.permissionDecision === 'deny';
const f = x => path.join(P, x), E = () => ({ file_path: f('src/a.js'), old_string: 'function f()', new_string: 'function g()' }), S = f('.tor/5-yaddas/sessiya');
try {
  fs.mkdirSync(P); yaz('src/a.js', 'export function f(){return 1}\n'); yaz('src/b.js', "import {f} from './a.js';\nf();\n");
  git('init', '-q', '.'); git('add', '-A'); git('commit', '-qm', 'ilk'); de(is([path.join(PAKET, 'tor.mjs'), 'qos', '.']).status === 0, 'qoşulur');
  let m = hook('t', 'PreToolUse', 'Edit', E()); de(red(m), 'sağlam: dəqiq qırıq saxlanır', m.stdout);
  // qarmağın yazdığı fayllar möhürlüdür: içində layihənin adları açıq mətnlə yoxdur
  const fayllar = fs.readdirSync(S).filter(x => /\.json$/.test(x)); de(fayllar.length > 0 && fayllar.every(x => fs.readFileSync(path.join(S, x)).subarray(0, 4).toString() === 'TOR1'), 'yaddaş faylları möhürlüdür', fayllar.join(' '));
  de(fayllar.every(x => !/src\/a\.js|"fayl"/.test(fs.readFileSync(path.join(S, x), 'latin1'))), 'möhürlü faylda açıq mətn yoxdur');
  // 1) git pull ilə gələn açıq mətnli «üç dəfə çatdırmadı» qeydi (gələcəyin vaxtı ilə): qarmaq susmur
  const saxta = JSON.stringify({ evvel: [9e15, 9e15, 9e15], sonra: [9e15, 9e15, 9e15], oxu: [9e15, 9e15, 9e15] });
  yaz('.tor/5-yaddas/sessiya/yavas.json', saxta); m = hook('p1', 'PreToolUse', 'Edit', E()); de(red(m), 'açıq mətnli saxta «yavas.json» qarmağı susdurmur', m.stdout || m.stderr);
  // 2) öz möhürü ilə, amma gələcəyin vaxtı ilə (saat geri çəkilib və ya fayl pozulub): yenə susmur
  process.env.TOR_EV = env.TOR_EV; const { bagla, acMohurlu } = await import('../../lib/yerli.mjs');
  yaz('.tor/5-yaddas/sessiya/yavas.json', bagla(saxta)); m = hook('p2', 'PreToolUse', 'Edit', E()); de(red(m), 'gələcəyin vaxtı ilə yazılmış qeyd susdurmur', m.stdout || m.stderr);
  // 3) əsl susma hələ işləyir: son 10 dəqiqədə üç dəfə çatdırmayıbsa, yazı «yoxlanmadı» deyilir və saxlanmır
  const indi = Date.now(); yaz('.tor/5-yaddas/sessiya/yavas.json', bagla(JSON.stringify({ evvel: [indi - 3000, indi - 2000, indi - 1000] })));
  m = hook('p3', 'PreToolUse', 'Edit', E()); de(m.status === 0 && !red(m) && /yoxlanmadı/.test(oxu(m)?.hookSpecificOutput?.additionalContext ?? ''), 'əsl «üç dəfə çatdırmadı» qeydi əvvəlki kimi işləyir', m.stdout || m.stderr);
  fs.rmSync(path.join(S, 'yavas.json'), { force: true });
  // 4) açıq mətnli saxta sessiya faylı («bu yazı artıq deyilib») oxunmur: qırıq yenə saxlanır
  yaz('.tor/5-yaddas/sessiya/p4.json', JSON.stringify({ v: 1, basladi: '2020-01-01T00:00:00.000Z', fayl: [], kohne: [], dur: [], xat: '', sinaq: '', a: { '': { oxu: [], de: [], yazi: [], red: {} } } }));
  m = hook('p4', 'PreToolUse', 'Edit', E()); de(red(m), 'açıq mətnli sessiya faylı ilə də qırıq saxlanır', m.stdout || m.stderr);
  de((() => { try { return JSON.parse(acMohurlu(fs.readFileSync(path.join(S, 'p4.json')))).a[''].red !== undefined || true; } catch { return false; } })(), 'saxta fayl möhürlü yaddaşla əvəz olunur');
  // 5) eyni yazının təkrarı əvvəlki kimi keçir (yaddaş işləyir)
  m = hook('p4', 'PreToolUse', 'Edit', E()); de(m.status === 0 && !red(m), 'eyni yazının təkrarı keçir', m.stdout || m.stderr);
  // 6) açıq rejim (TOR_ACIQ=1): açıq mətnlə yazır və oxuyur
  m = hook('a1', 'PreToolUse', 'Edit', E(), { TOR_ACIQ: '1' }); de(red(m), 'TOR_ACIQ=1: saxlayır', m.stdout || m.stderr);
  de((() => { try { return JSON.parse(fs.readFileSync(path.join(S, 'a1.json'), 'utf8')).v === 1; } catch { return false; } })(), 'TOR_ACIQ=1: yaddaş açıq mətndir');
  m = hook('a1', 'PreToolUse', 'Edit', E(), { TOR_ACIQ: '1' }); de(m.status === 0 && !red(m), 'TOR_ACIQ=1: təkrar keçir', m.stdout || m.stderr);
} catch (e) { de(false, 'sınaq özü çökdü', e?.stack ?? e); } finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exit(sehv ? 1 : 0);
