// Yol yazan: sınaq və ya istənilən əmr işləyəndə hansı işin hansı funksiyalardan keçdiyi (sened/QURULUS.md, bənd 6). Layihənin kodu dəyişmir.
//   tap(kok)                                   → [{ nov, emr, fayllar, tek?, ayri?, qovluq? }] — layihənin öz sınaq əmrləri
//   yolYaz({ kok, emrler, isler, python, vaxt }) → { yollar: [{ is, fayl, kecdi, ms, h: [[yol, sətir, ad], …], ortaq?, atlanib? }], xeta: [], emrler: [{ emr, kod, ms }] }
//     emrler — tap()-ın verdiyi obyektlər, { ad, emr }, sadə mətn («node x.mjs») və ya siyahı (['node', 'x.mjs']); yoxdursa tap(kok). isler — yalnız bu fayllar («test/a.mjs» və ya iş adı) işə salınır (tap()-ın obyektləri də olar). vaxt — bir əmrə ən çoxu, ms. xeta — mətnlər.
// İş adı: «fayl › qrup › sınaq»; modul yüklənəndə işləyən kod — «yükləmə: fayl»; çərçivəsiz əmr — əmrin özü.
// h-da ad: funksiyanın adı; '' — adsız geri çağırış; '<modul>' — faylın üst səviyyə kodu (sətir 1). ortaq: true — paralel gedən hallar V8-də ayrılmır, bu iş qonşusunun da funksiyalarını daşıyır.
import { nodeTestFayli, elaveTestFayli, pyTestFayli, pytestLayihesi, pythonSec, komekciFayl } from './sinaq.mjs'; import { cercevePlan, skriptAc, faylArq, nezaretsiz } from './cerceve.mjs';
import { isGizlet, gizletSerh } from './oxu-gizlet.mjs'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import mod from 'node:module'; import { spawn, spawnSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { gez as qatGez } from './gez.mjs'; import { duzOxu } from './yerli.mjs';
const YER = path.dirname(fileURLToPath(import.meta.url)), WIN = process.platform === 'win32', duz = p => p.replace(/\\/g, '/'), V = process.versions.node.split('.').map(Number);
const KENAR = /^(node_modules|site-packages|dist|build|coverage|__pycache__|venv|env|\.[^.].*)$/;

// ---- layihənin sınaq əmrini tapmaq ----
// gez — torun oxuduğu fayllar (istisna, gizli və git-in görmədiyi qovluqlar yoxdur); xam — diskdə olan hər şey: kənarda qalan sınaq varsa, ümumi əmr işlədilmir, fayllar bir-bir açılır
const gez = kok => qatGez(kok).hamisi, SINAQDIR = /(^|\/)(test|tests|__tests__|spec)\/.*\.[cm]?[jt]sx?$|(^|\/)(test-[^/]*|test|[^/]*[._-](test|spec))\.[cm]?[jt]sx?$|(^|\/)(test[^/]*|[^/]*_test)\.py$/;
function xam(kok, d = '', o = [], der = 0) { let L; try { L = fs.readdirSync(path.join(kok, d), { withFileTypes: true }); } catch { return o; } for (const e of L) { const r = d ? d + '/' + e.name : e.name; if (e.isDirectory()) { if (der < 9 && !KENAR.test(e.name)) xam(kok, r, o, der + 1); } else o.push(r); } return o; }
// `node --test` faylın adını naxış kimi oxuyur, qabıq isə %AD%-ı açır: belə işarələr «?» (istənilən bir işarə) ilə verilir
const naxisAd = f => f.replace(/[[\]{}*!%]/g, '?');
const oxu = p => String(duzOxu(p) ?? ''); // yalnız adi fayl, həddə sığan (keçid cihaza aparırsa — boş)
// Qabığa gedən söz hərfi qalmalıdır (fayl adı əmr deyil). sh: tək dırnaq. cmd.exe: qoşa dırnaq; içində % ! " varsa, dırnaqlar da daxil hər xüsusi işarə ^ ilə. iki — .cmd örtüyü sözü ikinci dəfə oxuyur
const cmdQacir = (s, iki) => { let q = `"${s.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\*)$/, '$1$1')}"`.replace(/[()\][%!^"`<>&|;, *?]/g, '^$&'); return iki ? q.replace(/[()\][%!^"`<>&|;, *?]/g, '^$&') : q; };
export const dirnaq = (s, win = WIN, iki = false) => (win ? /^[\w./\\:@=-]+$/ : /^[\w./:@=-]+$/).test(s) ? s : !win ? `'${s.replaceAll("'", `'\\''`)}'` : iki || /[%!"]/.test(s) ? cmdQacir(s, iki) : `"${s}"`;
// Öz örtük ölçüsü yazıcının sayğacını sıfırlayır — əmrdən yalnız o çıxır, sınaq eyni qalır
const ortuksuz = e => e.replace(/(^|&&\s*)(?:npx\s+)?(?:c8|nyc)\s+(?:--?[\w-]+(?:=\S+)?\s+)*/g, '$1').replace(/\s--(?:experimental-test-coverage|test-coverage-[\w-]+(?:[= ]\S+)?|coverage(?:[.=]\S+)?)(?=\s|$)/g, '');
export { pythonTap } from './sinaq.mjs';
// Ad üzrə kəşf ilə qəbulda eyni qayda işləyir. İdxal dolayı ola bilər.
const nodeFayllar = (kok, F) => F.filter(f => nodeTestFayli(f) ||
  (/\.[cm]?[jt]sx?$/.test(f) && /(^|\/)(tests|__tests__|spec|sinaq)\/|\.(test|spec)\.|(^|\/)test_/.test(f)
    && elaveTestFayli(f, oxu(path.join(kok, f)))));
const nodeArg = f => './' + naxisAd(f);
export function tap(kok, { python } = {}) {
  kok = path.resolve(kok); const F = gez(kok), o = [], V = new Set(F), kenarda = xam(kok).filter(f => SINAQDIR.test(f) && !V.has(f)), kenar = d => kenarda.some(f => !d || d === '.' || f.startsWith(d.replace(/\/?$/, '/')));
  for (const pj of F.filter(f => /(^|\/)package\.json$/.test(f)).sort((a, b) => a.split('/').length - b.split('/').length)) {
    const q = path.posix.dirname(pj), Q = q === '.' ? '' : q + '/', alt = F.filter(f => f.startsWith(Q)).map(f => f.slice(Q.length)); let j; try { j = JSON.parse(oxu(path.join(kok, pj))); } catch { continue; }
    const s = skriptAc(j.scripts);
    const T = alt.filter(f => /\.[cm]?[jt]sx?$/.test(f) && !/\.d\.[cm]?ts$/.test(f) && (/(^|\/)(test|tests|__tests__|spec)\//.test(f) || /(^|\/)(test-[^/]*|test|[^/]*[._-](test|spec))\.\w+$/.test(f))), var1 = { ...j.dependencies, ...j.devDependencies }, bin = n => var1[n] || fs.existsSync(path.join(kok, q, 'node_modules/.bin', n));
    const emr = ortuksuz(nezaretsiz(s)), qov = Q ? { qovluq: q } : {}, sinaqli = T.filter(f => /\b(test|it|describe|suite)\s*(?:\.\w+)?\(/.test(oxu(path.join(kok, q, f)))), ad = f => Q + f;
    const nt = nodeFayllar(path.join(kok, q), alt);
    const cer = /\bvitest\b/.test(s) ? 'vitest' : /\bjest\b/.test(s) ? 'jest' : /\bmocha\b/.test(s) ? 'mocha' : /\bnode\b.*\s--test\b/.test(s) ? 'node-test' : s ? 'emr' : ['vitest', 'jest', 'mocha'].find(bin) ?? (nt.length ? 'node-test' : null);
    if (!cer) continue; const zencir = /&&|\|\||;/.test(s);
    if (cer === 'node-test') { o.push({ nov: 'node-test', emr: emr || 'node --test', fayllar: nt.map(ad), tek: 'node ' + ([...emr.matchAll(/\s(--(?:import|require|loader|experimental-[\w-]+|conditions|env-file[\w-]*|test-concurrency|test-timeout|expose-gc)(?:=\S+|\s+(?!-)\S+)?)/g)].map(m => m[1]).filter(x => !zencir || x).join(' ') + ' --test {f}').trim(), ...(kenar(q) || nt.some(f => !nodeTestFayli(f)) ? { birbir: true } : {}), ...qov }); }
    else if (cer === 'emr') o.push({ nov: 'emr', emr, fayllar: sinaqli.map(ad), ...qov });
    else { const P = cercevePlan(cer, path.join(kok, q), s, alt, { icra: true }); // skript anlaşılmırsa, proqram təxminlə açılmır: skript bütöv işləyir
      if (!P) { /* anlasilmir: yalnız deyilir, yolYaz onu işə salmır */ o.push({ nov: 'emr', emr, fayllar: sinaqli.map(ad), anlasilmir: cer, ...qov }); continue; }
      const bas = [...(cer === 'vitest' ? ['run'] : []), ...P.arq, ...(cer === 'jest' ? ['--runTestsByPath'] : [])], tek = [cer, ...bas, '{f}'];
      o.push({ nov: cer, emr: emr || { vitest: 'vitest run', jest: 'jest', mocha: 'mocha' }[cer], fayllar: (P.bin || P.pos.length ? P.fayllar : sinaqli).map(ad), tek: tek.map(x => x === '{f}' ? x : dirnaq(x)).join(' '), tekA: P.bin ? [process.execPath, ...P.node, P.bin, ...bas, '{f}'] : tek, muhit: P.muhit, ayri: true, dugme: /--experimental-vm-modules\b/.test(s) ? '--experimental-vm-modules' : '', ...qov }); }
  }
  if (!F.some(f => /(^|\/)package\.json$/.test(f))) {
    const T = nodeFayllar(kok, F);
    if (T.length) o.push({ nov: 'node-test', emr: [process.execPath, '--test', ...T.map(nodeArg)], fayllar: T, tek: 'node --test {f}' });
  }
  // Python
  const P = F.filter(pyTestFayli); if (P.length) {
    const py = pythonSec(kok, python), ut = P, ptIzi = pytestLayihesi(F, P, f => oxu(path.join(kok, f)));
    // pytest yoxdursa, onun sınaqlarını unittest ilə boş uğura çevirmə. İcraçı xətanı qaytarmalıdır.
    if (ptIzi) o.push({ nov: 'pytest', emr: `${dirnaq(py)} -m pytest -q`, fayllar: P, tek: `${dirnaq(py)} -m pytest -q {f}`, tekA: [py, '-m', 'pytest', '-q', '{f}'], ...(kenar('') ? { birbir: true } : {}) });
    else if (ut.length) { const G = new Map(); for (const f of ut) { let d = path.posix.dirname(f), t = d; while (t !== '.' && F.includes(t + '/__init__.py')) t = path.posix.dirname(t); const k = d + '|' + t; if (!G.has(k)) G.set(k, []); G.get(k).push(f); }
      for (const [k, L] of G) { const [d, t] = k.split('|'), b = `${dirnaq(py)} -m unittest discover -s ${dirnaq(d)}${t !== d ? ' -t ' + dirnaq(t) : ''}`; if ([...G].some(([k2]) => k2 !== k && k2.split('|')[1] === t && d.startsWith(k2.split('|')[0] === '.' ? '' : k2.split('|')[0] + '/') && k2.split('|')[0] !== d && F.includes(d + '/__init__.py'))) { G.get([...G.keys()].find(k2 => k2 !== k && k2.split('|')[1] === t && (k2.split('|')[0] === '.' || d.startsWith(k2.split('|')[0] + '/')))).push(...L); continue; } o.push({ nov: 'unittest', emr: b + (L.every(f => /(^|\/)test[^/]*\.py$/.test(f)) ? '' : ' -p "*test*.py"'), fayllar: L, tek: b + ' -p {ad}', tekA: [py, '-m', 'unittest', 'discover', '-s', d, ...(t !== d ? ['-t', t] : []), '-p', '{ad}'], ...(kenar(d) ? { birbir: true } : {}) }); } }
  }
  return o;
}

// ---- işə salma ----
const oldur = c => { if (WIN) spawnSync(path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'taskkill.exe'), ['/pid', String(c.pid), '/T', '/F'], { windowsHide: true }); else try { process.kill(-c.pid, 'SIGKILL'); } catch {} };
// Siyahı birbaşa açılır; proqram tapılmasa (Windows-da npm.cmd kimi) — qabıqla
const islet = async (emr, cwd, env, vaxt) => { const r = await ac(emr, cwd, env, vaxt); return Array.isArray(emr) && /\b(ENOENT|EINVAL)\b/.test(r.acilmadi ?? '') ? ac(emr.map((x, i) => dirnaq(x, WIN, WIN && i > 0)).join(' '), cwd, env, vaxt) : r; };
const ac = (emr, cwd, env, vaxt) => new Promise(r => { const t = performance.now(), s = { windowsHide: true, cwd, env, detached: !WIN, stdio: ['ignore', 'pipe', 'pipe'] }; let c, q = '', bitdi = false; try { c = Array.isArray(emr) ? spawn(emr[0], emr.slice(1), s) : spawn(emr, { ...s, shell: true }); } catch (e) { return r({ kod: -1, ms: 0, son: e.message, acilmadi: e.message }); }
  const al = d => { q = (q + d).slice(-4000); }; c.stdout.on('data', al); c.stderr.on('data', al); const z = setTimeout(() => { bitdi = true; oldur(c); }, vaxt); const son = kod => { clearTimeout(z); r({ kod, ms: performance.now() - t, son: q, vaxt: bitdi, acilmadi }); }; let acilmadi; c.on('error', e => { q += e.message; acilmadi = e.message; son(-1); }); c.on('close', k => son(k ?? -1)); });

// «npm test» nəzarət bayrağı ilə heç vaxt bitmir: onda onun addımları (pre/post və «npm run x» zənciri ilə) bayraqsız, bir-bir işlədilir; bayraq yoxdursa, əmr olduğu kimi qalır
function tamAddim(q) { let S; try { S = JSON.parse(oxu(path.join(q, 'package.json'))).scripts; } catch { return ['npm test']; }
  const on = [], son = []; let ad = 'test', s = String(S?.test ?? '');
  for (let i = 0; i < 4; i++) { if (S?.['pre' + ad]) on.push(S['pre' + ad]); if (S?.['post' + ad]) son.unshift(S['post' + ad]); const m = /^(?:npm|pnpm|yarn)(?:\s+run)?\s+([\w:.-]+)$/.exec(nezaretsiz(s).trim()); if (!m || !S?.[m[1]]) break; ad = m[1]; s = String(S[ad]); }
  const L = [...on, s, ...son], T = L.map(nezaretsiz); return T.some((x, i) => x !== L[i]) ? T : ['npm test']; }
// Layihənin öz tam sınaq əmri (skriptdə sınaq çərçivəsindən başqa addım varsa) → null | { emr, kod, vaxt, setirler }. Yalnız tam qəbulda çağırılır
export async function tamEmr(kok, fayllar, vaxt = 600000) {
  kok = path.resolve(kok); if (process.env.TOR_TAM_EMR === kok) return null; // əmr özü tor-u çağırırsa, dövrə düşməsin
  const env = { ...process.env, CI: '1', NO_COLOR: '1', TOR_TAM_EMR: kok }, PATH = Object.keys(env).find(k => k.toUpperCase() === 'PATH') ?? 'PATH'; delete env.NODE_TEST_CONTEXT; env[PATH] = [path.dirname(process.execPath), env[PATH] ?? ''].join(path.delimiter);
  for (const f of fayllar) { const q = path.posix.dirname(f), emr = q === '.' ? 'npm test' : `npm test (${q})`, d = path.join(kok, q), A = tamAddim(d), bin = [d, kok].map(x => path.join(x, 'node_modules', '.bin')); let c; for (const a of A) { c = await islet(a, d, A[0] === 'npm test' ? env : { ...env, [PATH]: [...bin, env[PATH]].join(path.delimiter) }, vaxt); if (c.kod !== 0 || c.vaxt) break; } if (c.kod !== 0 || c.vaxt) return { emr, kod: c.kod, vaxt: c.vaxt, setirler: gizletSerh(c.son.replace(/\x1b\[[\d;]*m/g, '')).split(/\r?\n/).filter(x => x.trim()).slice(-8).map(x => x.slice(0, 200)) }; }
  return null;
}

export async function yolYaz({ kok, emrler, isler, python, vaxt = 600000 } = {}) {
  kok = fs.realpathSync.native(path.resolve(kok)); if (isler?.some(x => x?.emr)) { emrler = [...(emrler ?? []), ...isler.filter(x => x?.emr)]; isler = isler.filter(x => !x?.emr); }
  const xeta = [], cixis = [], isleyen = [], E = (emrler ?? tap(kok, { python })).map(e => typeof e === 'string' || Array.isArray(e) ? { nov: 'emr', emr: e, fayllar: [] } : e); if (!E.length) xeta.push({ emr: '', sebeb: 'layihədə sınaq əmri tapılmadı' });
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'neyron-yol-')), PY = path.join(T, 'py'); fs.mkdirSync(PY); const OLCU = JSON.stringify(gez(path.resolve(kok)).filter(f => /\.([cm]?[jt]sx?)$/.test(f)).map(f => { try { return [f, fs.statSync(path.join(kok, f)).size]; } catch { return null; } }).filter(Boolean));
  // Python-a qoşulma: bu fayl əvvəl yazıcını işə salır, sonra öz qovluğunu yoldan çıxarıb layihənin / sistemin öz sitecustomize-ını çağırır
  fs.writeFileSync(path.join(PY, 'sitecustomize.py'), `import sys, os\n_q = os.path.normcase(os.path.dirname(os.path.abspath(__file__)))\nsys.path[:] = [p for p in sys.path if os.path.normcase(os.path.abspath(p or '.')) != _q or not p]\n_b, sys.dont_write_bytecode = sys.dont_write_bytecode, True\ntry:\n    import importlib.util as _u\n    _s = _u.spec_from_file_location('neyron_yol_py', ${JSON.stringify(duz(path.join(YER, 'yol_py.py')))})\n    _m = sys.modules['neyron_yol_py'] = _u.module_from_spec(_s)\n    _s.loader.exec_module(_m)\n    _m.basla()\nexcept Exception as _e:\n    open(os.path.join(os.environ.get('NEYRON_YOL', '.'), 'xeta.txt'), 'a', encoding='utf-8').write('python: %r\\n' % (_e,))\nsys.dont_write_bytecode = _b\nsys.modules.pop('sitecustomize', None)\ntry:\n    import sitecustomize\nexcept ImportError:\n    pass\n`);
  const js = path.join(YER, 'yol-js.mjs'), OPT = V[0] >= 24 && !process.env.YOL_IMPORT ? `--require "${duz(js)}"` : `--import ${pathToFileURL(js).href}`, PYP = duz(PY);
  const sec = isler?.length ? new Set(isler.map(x => duz(String(x)).replace(/^(iş:)?(yükləmə: )?/, '').split(' › ')[0])) : null; let n = 0; const Y = new Map();
  try {
    for (const e of E) {
      if (e.anlasilmir) continue; // təxminlə açılmayan skript işə salınmır: içində yerləşdirmə kimi addım ola bilər. Bilərəkdən: `yaz -- <əmr>`
      const cwd = path.join(kok, e.qovluq ?? ''), Q = e.qovluq ? e.qovluq + '/' : '', L = (e.fayllar ?? []).filter(f => !sec || sec.has(f)); if (sec && e.fayllar?.length && !L.length) continue;
      // fayl adı heç vaxt qabıq sətrinə hörülmür: əmr — siyahı; göstəriş (emr) ayrıca mətndir
      const yerine = (x, f) => x === '{f}' ? faylArq(f) : x === '{ad}' ? path.posix.basename(f) : x, metnle = (t, f) => t.replace('{f}', () => dirnaq(faylArq(f))).replace('{ad}', () => dirnaq(path.posix.basename(f)));
      const qac = e.tek && (sec || e.ayri || e.birbir) && L.length ? L.map(f => { const g = f.slice(Q.length); return { fayl: f, ad: e.ayri ? f : null, muhit: e.muhit, goster: e.tekA ? metnle(e.tek, g) : null, emr: e.tekA ? e.tekA.map(x => yerine(x, g)) : e.nov === 'node-test' && e.tek.startsWith('node ') && e.tek.endsWith(' {f}') ?
        [process.execPath, ...e.tek.slice(5, -4).trim().split(/\s+/), nodeArg(g)] : metnle(e.tek, g) }; }) : [{ emr: e.emr, fayl: '', ad: null, isAdi: e.ad }];
      for (const q of qac) {
        const jurnal = path.join(T, String(++n)), env = { ...process.env, ...q.muhit }; fs.mkdirSync(jurnal); fs.writeFileSync(path.join(jurnal, 'fayllar.json'), OLCU); for (const k of Object.keys(env)) if (/^(NEYRON_|NODE_TEST_CONTEXT$|NODE_TEST_WORKER_ID$|NODE_V8_COVERAGE$)/.test(k)) delete env[k];
        const PATH = Object.keys(env).find(k => k.toUpperCase() === 'PATH') ?? 'PATH'; env[PATH] = [path.join(cwd, 'node_modules', '.bin'), ...(cwd === kok ? [] : [path.join(kok, 'node_modules', '.bin')]), env[PATH] ?? '', path.dirname(process.execPath)].join(path.delimiter);
        Object.assign(env, { NEYRON_YOL: jurnal, NEYRON_KOK: kok, NEYRON_OPT: OPT, NEYRON_PY: PYP, NODE_OPTIONS: ((env.NODE_OPTIONS ?? '') + ' ' + (e.dugme ?? '') + ' ' + OPT).trim(), PYTHONPATH: PYP + (env.PYTHONPATH ? path.delimiter + env.PYTHONPATH : '') });
        // İz layihədə __pycache__ və .pytest_cache qoymur (köhnə pytest keşinə yol_py.py baxmır)
        env.PYTHONDONTWRITEBYTECODE = '1'; if (!/no:cacheprovider/.test([String(q.emr), env.PYTEST_ADDOPTS, ...['pytest.ini', 'pyproject.toml', 'setup.cfg', 'tox.ini'].map(f => oxu(path.join(cwd, f)))].join(' '))) env.PYTEST_ADDOPTS = `${env.PYTEST_ADDOPTS ?? ''} -o "cache_dir=${duz(path.join(T, 'pytest-cache'))}"`.trim();
        const c = await islet(q.emr, cwd, env, vaxt), yalniz = (q.fayl ? [q.fayl] : L).every(x => komekciFayl(kok, x)) && (q.fayl || L.length > 0), bos = yalniz && c.kod === 5 && /^(pytest|unittest)$/.test(e.nov); if (bos) c.kod = 0; /* yalnız köməkçi olan qrup: Python «sınaq yoxdur» deyə 5 qaytarır */ const emr = q.goster ?? (Array.isArray(q.emr) ? q.emr.map(x => dirnaq(x)).join(' ') : q.emr); isleyen.push({ emr, kod: c.kod, ms: Math.round(c.ms) }); if (c.vaxt) xeta.push({ emr, sebeb: `${vaxt} ms-də bitmədi, dayandırıldı` });
        const y = yig(jurnal, { kok, emr, kod: c.kod, ms: c.ms, ad: q.ad, isAdi: q.isAdi, xeta }); if (bos) for (const x of y) x.kecdi = true; cixis.push(...y); if (!y.length && !(c.kod === 0 && yalniz)) xeta.push({ emr, sebeb: 'heç bir layihə funksiyası yazılmadı', kod: c.kod, son: c.son.slice(-600) });
      }
    }
  } finally { try { fs.rmSync(T, { recursive: true, force: true, maxRetries: 3 }); } catch {} }
  for (const y of cixis) y.is = isGizlet(y.is, y.fayl);
  for (const y of cixis) { const k = (Y.get(y.is) ?? 0) + 1; Y.set(y.is, k); if (k > 1) y.is += '~' + k; }
  const tek = [...new Set(xeta.map(x => x.sebeb + (x.emr ? ` («${x.emr}»${x.kod ? ', çıxış kodu ' + x.kod : ''})` : '') + (x.son?.trim() ? ': ' + x.son.trim() : '')))].map(gizletSerh); // hər prosesin eyni qeydi bir dəfə
  return { yollar: cixis, xeta: tek, emrler: isleyen };
}

// ---- jurnalları işlərə yığmaq ----
function yig(J, { kok, emr, kod, ms, ad: tekAd, isAdi, xeta }) {
  const P = new Map(), nis = p => { if (!p) return ''; const r = path.relative(kok, path.resolve(kok, p)); return r.startsWith('..') || path.isAbsolute(r) ? '' : duz(r); };
  for (const f of fs.readdirSync(J)) { if (f === 'xeta.txt') { xeta.push({ emr, sebeb: oxu(path.join(J, f)).trim() }); continue; } let p = null; for (const s of oxu(path.join(J, f)).split('\n')) { if (!s) continue; let r; try { r = JSON.parse(s); } catch { continue; } if (r[0] === 'P') { p = { ...r[1], H: new Map(), S: [], B: new Map(), U: new Map(), X: new Map(), M: new Map(), kod: null, ms: 0, Z: '' }; P.set(p.id, p); } else if (!p) continue;
    else if (r[0] === 'H') p.H.set(r[1], { ust: r[2], tip: r[3], ad: r[4], fayl: r[5] }); else if (r[0] === 'S') p.S.push(r); else if (r[0] === 'B') p.B.set(r[1], r); else if (r[0] === 'U') p.U.set(r[1], r[2]); else if (r[0] === 'M') p.M.set(r[1], r[2]); else if (r[0] === 'Z') p.Z = r[1]; else if (r[0] === 'E') { p.kod = r[1]; p.ms = r[2] ?? 0; }
    else if (r[0] === 'D') xeta.push({ emr, sebeb: r[1] }); else if (r[0] === 'X') { const m = p.X.get(r[1]) ?? new Map(); p.X.set(r[1], m); for (let i = 0; i < r[2].length; i += 4) m.set(r[2][i], r[2].slice(i + 1, i + 4)); } } }
  // Zorla dayandırılan prosesdə sətirlər yazılmaya bilər — onda fayldan hesablanır (tipi silinmiş mətnin sətirləri faylınkı ilə eynidir)
  const M = new Map(), metn = f => { if (!M.has(f)) { let m = oxu(path.join(kok, f)); if (/\.[cm]?ts$/.test(f) && mod.stripTypeScriptTypes) try { const w = process.emitWarning; process.emitWarning = () => {}; try { m = mod.stripTypeScriptTypes(m); } finally { process.emitWarning = w; } } catch {} M.set(f, m); } return M.get(f); };
  const yerler = (p, s) => p.py ? s[3] : s[3].flatMap(([sid, q]) => { const o = [], x = p.X.get(sid), f = p.U.get(sid); for (let i = 0; i < q.length; i += 2) { const v = x?.get(q[i]); o.push(v ? [v[2] || f, v[0], v[1]] : [f, metn(f).slice(0, Math.max(0, q[i])).split('\n').length, q[i + 1].split('.').pop()]); } return o; });
  const isler = new Map(), is = (k, o) => { if (!isler.has(k)) isler.set(k, { ...o, S: new Map() }); return isler.get(k); }, qoy = (i, p, s) => { for (const y of yerler(p, s)) i.S.set(y.join('\0'), y); if (s[1].length > 1) i.ortaq = true; };
  const emrIsi = () => is('*', { is: tekAd ?? isAdi ?? emr, fayl: tekAd ?? ([...P.values()].filter(p => !p.ust).map(p => nis(p.esas) || p.Z).filter(Boolean).sort()[0] || '') /* proseslərin sırası təsadüfidir: fayl həmişə eyni seçilir */, kecdi: kod === 0, ms }), halIsi = (p, id) => { const h = p.H.get(id); if (!h || h.tip !== 'hal') return null; const z = [], f = p.py ? h.fayl : p.bir ? nis(h.fayl) : nis(p.esas) || nis(h.fayl); for (let x = h; x && x.tip !== 'kok'; x = p.H.get(x.ust)) z.unshift(x.ad); const b = p.B.get(id); return is(id, { is: [f, ...z].filter(Boolean).join(' › '), fayl: f, kecdi: b?.[2] ?? false, ms: Math.round((b?.[3] ?? 0) * 10) / 10, atlanib: b?.[4] || undefined, todo: b?.[5] || undefined }); };
  const halli = p => [...p.H.values()].some(h => h.tip === 'hal'), sahib = new Map(); for (const p of P.values()) for (const [id, h] of p.H) if (h.tip === 'hal') sahib.set(id, p);
  // Hallı prosesin yüklənmə işi; halsız test faylı da belədir; qalan proses — onu açanın işi, sonda əmrin özü
  const yuk = (p, f) => f ? is('y:' + p.id + f, { is: 'yükləmə: ' + f, fayl: f, kecdi: halli(p) || p.kod === 0, ms: Math.max(0, Math.round((p.ms - [...p.B.values()].reduce((s, b) => s + b[3], 0)) * 10) / 10) }) : emrIsi();
  const ev = p => { for (let x = p, i = 0; x && i < 50; x = P.get(x.ust), i++) if (!x.py && !x.bir && (halli(x) || P.get(x.ust)?.testler)) return yuk(x, nis(x.esas) || nis([...x.H.values()].find(h => h.tip === 'hal')?.fayl)); return emrIsi(); };
  if (tekAd) emrIsi();
  for (const p of P.values()) {
    const ata = p.ata.map(a => sahib.has(a) ? halIsi(sahib.get(a), a) : null).filter(Boolean);
    if (ata.length) { for (const s of p.S) for (const i of ata) { qoy(i, p, s); if (ata.length > 1) i.ortaq = true; } continue; }
    if (p.py && halli(p)) { const T = new Set([...p.H.values()].map(h => h.fayl).filter(Boolean)); if (p.Z) T.add(p.Z); const goren = new Set(); // yükləmə: faylın özü və idxal zənciri
      for (const t of T) { const g = new Set([t]); for (const x of g) { for (const y of p.M.get(x) ?? []) g.add(y); for (let d = path.posix.dirname(x); ; d = path.posix.dirname(d)) { g.add(d === '.' ? '__init__.py' : d + '/__init__.py'); if (d === '.') break; } } const S = p.S.filter(s => s[4] && g.has(s[4])); if (!S.length) continue; const i = yuk(p, t); i.ms = 0; for (const s of S) { goren.add(s); qoy(i, p, s); } } for (const s of p.S) if (!s[1].length && !s[2].length && !goren.has(s)) qoy(p.Z ? yuk(p, p.Z) : emrIsi(), p, s); }
    else for (const s of p.S) if (!s[1].length && !s[2].length) qoy(ev(p), p, s);
    for (const [id, h] of p.H) { if (h.tip !== 'hal') continue; const i = halIsi(p, id), A = new Set(p.B.get(id)?.[6] ?? []); if (p.py) A.add('h:' + id); else for (let x = id; x; x = p.H.get(x)?.ust) A.add(x); for (const s of p.S) if (s[1].includes(id) || s[2].some(q => A.has(q))) qoy(i, p, s); }
  }
  const sira = [...isler.values()], ilk = i => i.is === 'yükləmə: ' + i.fayl ? 0 : 1; sira.sort((a, b) => a.fayl < b.fayl ? -1 : a.fayl > b.fayl ? 1 : ilk(a) - ilk(b)); // proseslər istənilən ardıcıllıqla bitir — siyahı həmişə eyni düzülür
  return sira.map(({ S, ...i }) => { for (const k of Object.keys(i)) if (i[k] === undefined) delete i[k]; return { ...i, ms: Math.round(i.ms * 10) / 10, h: [...S.values()].sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1] || (a[2] < b[2] ? -1 : 1)) }; });
}
