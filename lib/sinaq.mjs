// Layihənin öz sınaqlarını işlədir və hər halın nəticəsini adı ilə qaytarır (node:test, vitest, jest, mocha, unittest, pytest). Yalnız `yoxla`, `yaz` və `imtahan` əmrlərindən çağırılır.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { isGizlet, gizletSerh } from './oxu-gizlet.mjs'; import { icOxu } from './yerli.mjs';
import { CERCEVE, cerceveEmr, cerceveSetir, cercevePlan, skriptAc, nezaretsiz } from './cerceve.mjs';
const BURA = path.dirname(fileURLToPath(import.meta.url));
// Standart ad faylın içindəki idxaldan asılı deyil. Köməkçi modul da test qeyd edə bilər.
export const nodeTestFayli = f => /\.[cm]?[jt]s$/.test(f) && !/\.d\.[cm]?ts$/.test(f)
  && /(^|\/)test\/|(^|\/)(?:test|test-[^/]+|[^/]+[._-]test)\.[cm]?[jt]s$/.test(f);
const elaveNamized = f => /\.[cm]?[jt]sx?$/.test(f) && !/\.d\.[cm]?ts$/.test(f) &&
  /(^|\/)(tests|__tests__|spec|sinaq)\/|\.(test|spec)\.|(^|\/)test_[^/]*$/.test(f);
export const elaveTestFayli = (f,metn) => elaveNamized(f) && /['"]node:test['"]/.test(metn);
// Sınaq adı daşımayan və sınaq elan etməyən fayl (test/helper.js; .py-də: test funksiyası, Test sinfi, TestCase törəməsi olmayan testing.py) köməkçi NAMİZƏDİDİR. Mətn tək başına hökm deyil:
// köməkçi yalnız işləyəndə nə nəticə, nə yüklənmə xətası verən VƏ izi olmayan fayldır (islet). O yenə işlədilir, yıxılsa yenə qırıqdır
const SINAQ_ADI = /(^|\/)(?:test|test[-_][^/]+|[^/]+[._-](?:test|spec))\.[cm]?[jt]sx?$/;
const ELAN = /(?<![\w$.])(?:test|it|describe|suite)(?:\s*\.\s*\w+)*\s*[(`]|\bimport\s+(?!type\b)(?:[\w$]+\s*(?:,|\bfrom\b)|\*\s*as\s)[^;'"]*['"](?:node:)?test['"]|\bimport\s*\{[^}]*(?<![\w$])(?:test|it|describe|suite)(?![\w$])[^}]*\}\s*from\s*['"]node:test['"]|require\(\s*['"]node:test['"]\s*\)/;
// CommonJS-dən yalnız mock və s. götürmək sınaq elan etmək deyil (ESM forması kimi): yalnız test / it / describe / suite sayılır
const cjsSuz = t => t.replace(/\{([^{}]*)\}\s*=\s*require\(\s*['"]node:test['"]\s*\)/g, (m, ad) => /(?<![\w$])(?:test|it|describe|suite)(?![\w$])|\.\.\./.test(ad) ? m : '').replace(/require\(\s*['"]node:test['"]\s*\)\s*\.\s*(?!(?:test|it|describe|suite)(?![\w$]))[\w$]+/g, '');
const PY_ELAN = /^[ \t]*(?:(?:async[ \t]+)?def[ \t]+test|class[ \t]+Test|class[ \t]+\w+[ \t]*\([^)]*TestCase\b)/m;
export function komekciFayl(kok, f) { const py = /\.py$/.test(f); if (!py && (!/\.[cm]?[jt]sx?$/.test(f) || SINAQ_ADI.test(f))) return false; try { const b = icOxu(kok, f); if (b === null) return false; const m = String(b); return py ? !PY_ELAN.test(m) : !ELAN.test(cjsSuz(m.replace(/^\s*\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, ''))); } catch { return false; } }
// İzdə sınaq sübutu: faylın adlı işi. «yükləmə: » və faylın öz adını daşıyan bütöv-proses işi (mocha, jest) yüklənmədən ayrılmır
// yalnız adı «fayl › sınaq» olan iş sınaqdır. Bütün əmrin ümumi işi («node --test …») bir faylın adını daşısa da, o faylda sınaq olduğunu demir
export const izliSinaq = yollar => new Set((yollar ?? []).filter(y => y.fayl && y.h?.length && y.is.startsWith(y.fayl + ' › ')).map(y => y.fayl));
export const pyTestFayli = f => /(^|\/)(test[^/]*|[^/]*_test)\.py$/.test(f);
// İz də, yoxlama da «pytest, yoxsa unittest» sualına YALNIZ buradan cavab alır. «def test_» yalnız sətrin əvvəlindən sayılır: içəri çəkilmiş def unittest metodudur
export const pytestLayihesi = (fayllar, testler, oxu) => fayllar.some(f => /(^|\/)(conftest\.py|pytest\.ini)$/.test(f))
  || /\[tool\.pytest|\[tool:pytest/.test(fayllar.filter(f => /(^|\/)(pytest\.ini|pyproject\.toml|setup\.cfg|tox\.ini)$/.test(f)).map(oxu).join('\n'))
  || testler.some(f => /^\s*(?:import|from) pytest\b|^(?:async\s+)?def test_\w*\s*\(|^class Test\w*\s*(?:\(\s*(?:object)?\s*\))?\s*:/m.test(oxu(f)));
// Python-u işə salan hər yer: açıq verilən (ayar.json), TOR_PYTHON, layihənin .venv-i, sistemin python3 / python-u
export function pythonTap(kok) { const WIN = process.platform === 'win32'; for (const v of ['.venv', 'venv', 'env']) { const p = path.resolve(kok, v, WIN ? 'Scripts/python.exe' : 'bin/python'); if (fs.existsSync(p)) return p.replace(/\\/g, '/'); } return WIN ? 'python' : 'python3'; }
export const pythonSec = (kok, python) => python || process.env.TOR_PYTHON || pythonTap(kok);
const bayraqlar = t => [...t.matchAll(/(?:^|\s|NODE_OPTIONS=['"]?)(--(?:test-isolation=\w+|import[= ]\S+|require[= ]\S+|loader[= ]\S+|experimental-[\w-]+|conditions[= ]\S+|env-file[= ]\S+))/g)].map(m => m[1]).filter(x => !/coverage/.test(x)).flatMap(x => x.split(' '));
const SADE_CERCEVE = /^(?:(?:cross-env\s+)?NODE_OPTIONS=(["']?)--experimental-vm-modules\1\s+)?(?:(?:npx\s+)?(?:vitest(?:\s+run)?|jest|mocha)|node(?:\s+--experimental-[\w-]+)*\s+(?:\.\/)?node_modules\/(?:jest\/bin\/jest\.js|mocha\/bin\/mocha(?:\.c?js)?|vitest\/vitest\.mjs(?:\s+run)?))(?:\s+--(?:run|ci|silent|runInBand|passWithNoTests|forceExit|detectOpenHandles|colors?|no-colors?|verbose|exit|reporter[= ]\S+))*$/;
// icra: true (yaz, yoxla) — sınaq fayllarının siyahısı layihənin öz proqramından soruşulur
export function sinaqTap(kok, fayllar, { icra = false } = {}) {
  const R = { js: [], py: null, basqa: null, xususi: null, cer: null, bin: null, bayraq: [], tamEmr: [], plan: null, anlasilmir: null }; let kokdeki = null, kokSkript = '', kokSinaq = false;
  const V = new Set(fayllar);
  const oxu = f => {
    try { return fs.readFileSync(path.join(kok, f), 'utf8'); }
    catch { R.basqa ??= 'fayl oxunmur'; return ''; }
  };
  // Əlavə əmr, filtr və ya çərçivəni sakitcə atıb tam qəbul vermə.
  for (const f of fayllar.filter(f => /(^|\/)package\.json$/.test(f))) {
    let p;
    try { p = JSON.parse(oxu(f)); } catch { R.xususi ??= f; continue; }
    const t = nezaretsiz(String(p?.scripts?.test ?? '').trim()); // nəzarət bayrağı skripti «artıq iş görən» etmir
    if (!t || /no test specified/.test(t)) continue;
    if (f === 'package.json') kokSinaq = true;
    /* layihənin öz sınaq aləti bir sınağa vaxt həddi qoyursa (node --test-timeout=N; borp: -t / --timeout N, yazılmayıbsa 30 s), tor da eyni həddi verir: yoxsa ilişən bir fayl bütün vaxtı yeyir və ondan sonrakıların nəticəsi heç gəlmir */
    if (f === 'package.json') { const a = ' ' + skriptAc(p.scripts) + ' ', m = a.match(/\s--test-timeout[= ](\d+)\s/); if (m) R.sinaqVaxt = +m[1]; else if (/[\s/]borp\s/.test(a) && !/\s--no-timeout\s/.test(a)) R.sinaqVaxt = +(a.match(/\s(?:--timeout|-t)[= ](\d+)\s/)?.[1] ?? 30000); }
    const artiq = () => { if (!/(^|\/)(test|tests|__tests__|fixtures?|examples?)\//.test(f)) R.tamEmr.push(f); }; // skript çərçivə çağırışından artıq iş görür: tam qəbulda özü də işləməlidir
    const acilan = skriptAc(p.scripts).trim(), b = (/\b(vitest|jest|mocha)\b/.test(acilan) ? acilan : t).match(/\b(vitest|jest|mocha|ava|tap|jasmine|playwright|cypress)\b/); if (b && f === 'package.json') kokSkript = acilan;
    if (b || !/^node\s/.test(t) || !/(?:^|\s)--test(?:\s|$)/.test(t) || /[;&|$`<>]/.test(t) ||
        p.scripts.pretest || p.scripts.posttest) { if (!b || p.scripts.pretest || p.scripts.posttest || !SADE_CERCEVE.test(t)) artiq(); if (b) { R.basqa ??= b[1]; if (f === 'package.json') kokdeki = b[1]; } else R.xususi ??= f; if (f === 'package.json') R.bayraq.push(...bayraqlar(t)); continue; }
    const flags = t.replace(/^node\s+/, '').replace(/(^|\s)--test(?=\s|$)/g,' ')
      .replace(/(^|\s)--(?:test-concurrency|test-timeout)[= ]\d+(?=\s|$)/g,' ')
      .replace(/(^|\s)--(?:experimental-test-coverage|test-coverage)(?=\s|$)/g,' ')
      .replace(/(?:^|\s)(--(?:test-isolation=\w+|import[= ]\S+|require[= ]\S+|loader[= ]\S+|experimental-[\w-]+|conditions[= ]\S+|env-file[= ]\S+|expose-gc))(?=\s|$)/g,
        (_,fl)=>{ if (f === 'package.json') R.bayraq.push(...fl.split(' ')); else R.xususi ??= f; return ' '; });
    // sınaq faylının naxışı («test/*.test.ts») əlavə addım deyil
    if (flags.replace(/["']/g, '').split(/\s+/).some(x => x && (x.startsWith('-') || !nodeTestFayli(x.replace(/\*+/g, 'x'))))) { R.xususi ??= f; artiq(); }
  }
  if (kokSinaq) R.tamEmr = R.tamEmr.filter(f => f === 'package.json'); // kökdə sınaq əmri varsa, layihənin tam sınağı odur
  if (kokdeki && kokdeki === R.basqa && CERCEVE.has(kokdeki)) { const P = cercevePlan(kokdeki, kok, kokSkript, fayllar, { icra }); // öz proqramı quraşdırılıbsa, tor onu özü işlədir
    if (!P) R.anlasilmir = { nov: kokdeki, skript: kokSkript }; else if (P.bin) { R.cer = kokdeki; R.bin = P.bin; R.plan = P; R.js = P.fayllar; if (R.js.length) R.basqa = null; } }
  // skript anlaşılmayıbsa, onun sınaqlarını başqa proqramla (node:test) işlətmək yalançı nəticə verər: yalnız özü node:test idxal edən fayl götürülür
  if (!R.cer) R.js = fayllar.filter(f => (!R.anlasilmir && nodeTestFayli(f)) || (elaveNamized(f) && elaveTestFayli(f,oxu(f))) || (R.anlasilmir && nodeTestFayli(f) && /['"]node:test['"]/.test(oxu(f))));
  const py = fayllar.filter(pyTestFayli);
  if (py.length) {
    const cfg = [...V].filter(f => /(^|\/)(pytest\.ini|pyproject\.toml|setup\.cfg|tox\.ini)$/.test(f)).map(oxu).join('\n');
    if (/^\s*python_files\s*=/m.test(cfg)) R.basqa ??= 'pytest python_files';
    const ptst = pytestLayihesi([...V], py, oxu);
    const kokTap = d => {
      if (d === '.' || !V.has(d + '/__init__.py')) return d;
      let u = d;
      while (u.includes('/') && V.has(path.posix.dirname(u) + '/__init__.py')) u = path.posix.dirname(u);
      return path.posix.dirname(u);
    };
    const qrup = Object.create(null);
    for (const f of py) (qrup[kokTap(path.posix.dirname(f))] ??= []).push(f);
    R.py = { nov: ptst ? 'pytest' : 'unittest', fayllar: py, qrup };
  }
  return R;
}
// node --test fayl adını naxış kimi oxuyur: a[1].test.js özünə uyğun gəlmir. Naxış işarəsi «?» (istənilən bir işarə) ilə əvəz olunur
const naxis = f => f.replace(/[[\]{}()*!+@]/g, '?');
// → { hal: Map(ad → {kecdi, fayl, ms, sehv, kec}), ms, xeta, islemedi: [nəticəsi gəlməyən fayl], bosFayl: Set(içindən heç bir sınaq qeydə alınmayan fayl) }
// imtahana verilən mühit: yalnız proqramların açılması üçün lazım olanlar. İstifadəçinin açarları və yolları (OPENAI_API_KEY, DATA_DIR, OneDrive …) pozulmuş koda çatmır
const SADE_MUHIT = /^(path|pathext|systemroot|systemdrive|windir|comspec|os|number_of_processors|processor_\w+|programfiles.*|commonprogramfiles.*|programw6432|lang|language|lc_\w+|tz|term|shell|virtual_env|nodefaultcurrentdirectoryinexepath|ld_library_path|dyld_\w+)$/i;
export function islet(kok, T, { yalniz = null, vaxt = 120_000, python, env = {}, temiz = false, izli = null } = {}) {
  const komek = f => !izli?.has(f) && komekciFayl(kok, f); // yükləmədən başqa izi olan fayl sınaq faylıdır
  const sargi = new Set(); // özü nəticə verməyən, başqa sınaq faylının sınaqlarını elan edən fayl (test/helpers/run.js)
  python = pythonSec(kok, python);
  const hal = new Map(), qrupBuraxilan = new Map(), t0 = Date.now(), mv = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-'));
  let xeta = null; const esl = f => { try { return fs.realpathSync.native(f); } catch { return f; } }, kokE = esl(kok); // qısa ad (RUNNER~1) və keçid (/var → /private/var) eyni yerdir
  const nisbi = f => path.relative(kokE, esl(f.startsWith('file:') ? fileURLToPath(f) : path.resolve(kok, f))).replace(/\\/g, '/');
  // Hər prosesin çıxışı yalnız həmin prosesdən toplanmış nəticələrlə tutuşdurulur.
  // Qismən nəticələr diaqnostika üçün qalır, xeta doludursa təsdiq üçün yetərli deyil.
  function oxu(f, r, nov, A) {
    let dusen = 0, say = 0, son = false;
    if (r.error) xeta ??= nov + ' — ' + (r.error.code === 'ETIMEDOUT' ? 'vaxt bitdi' : gizletSerh(r.error.message));
    else if (r.signal) xeta ??= nov + ' — proses dayandı (' + r.signal + ')';
    else if (r.status == null) xeta ??= nov + ' — prosesin çıxış kodu yoxdur';
    let metn;
    try { metn = fs.readFileSync(f, 'utf8'); }
    catch { /* səbəbsiz «alınmadı» heç nə demir: prosesin kodu və son sözü də yazılır (məs. node: bad option: --test-isolation=none) */ const son = gizletSerh(String(r.stderr || r.stdout || '').trim().split(/\r?\n/).map(x => x.trim()).filter(Boolean).slice(-2).join(' / ').slice(0, 240)); xeta ??= nov + ' — nəticə faylı alınmadı' + (r.status ? ', çıxış kodu ' + r.status : '') + (son ? ' ⟵ ' + son : ''); return; }
    const S = metn.split(/\r?\n/), giris = []; for (let i = S.length - 1, g = null; i >= 0; i--) { if (S[i].startsWith('{"giris":')) try { g = JSON.parse(S[i]).giris; } catch { g = null; } giris[i] = g; }
    for (const [i, l] of S.entries()) {
      if (!l.trim() || l.startsWith('{"giris":')) continue;
      try {
        const x = JSON.parse(l);
        if (son) throw new Error('yekundan sonrakı nəticə');
        if (nov === 'Node' && x?.son === true) {
          const c = x.yekun;
          if (x.say !== say || (c && (c.tests !== say || c.cancelled)))
            xeta ??= 'Node — yekun sayğaclar uyğun deyil və ya hallar buraxılıb';
          son = true;
          continue;
        }
        if (typeof x?.ad !== 'string' || typeof x.kecdi !== 'boolean' ||
            (x.fayl != null && typeof x.fayl !== 'string') || (x.kec != null && typeof x.kec !== 'boolean')) {
          throw new Error('natamam');
        }
        if (giris[i]) { if (x.fayl && nisbi(x.fayl) !== nisbi(giris[i])) sargi.add(nisbi(x.fayl)); x.fayl = giris[i]; } // sarğıdan (runCases) elan olunan sınaq onu işlədən sınaq faylınındır
        const fy = x.fayl ? nisbi(x.fayl) : null;
        if (x.suite) { // elan olunmuş skip/todo qrupu yarımçıqlıq deyil, sayılır və deyilir
          if (x.kec) qrupBuraxilan.set(fy + ' :: ' + x.ad, fy);
          else if (!x.kecdi) xeta ??= nov + ' — uğursuz sınaq qrupu';
          continue;
        }
        x.ad = isGizlet(x.ad, fy);
        if (x.sehv) x.sehv = gizletSerh(String(x.sehv));
        const k = (fy ?? '') + ' :: ' + x.ad;
        let acar = k, no = 1;
        while (hal.has(acar)) acar = k + ' (' + (++no) + ')';
        hal.set(acar, { ...x, fayl: fy });
        say++;
        if (!x.kecdi && !x.kec) dusen++;
      } catch { xeta ??= nov + ' — sınaq nəticəsi natamamdır və ya oxunmur'; }
    }
    // 1 adi uğursuz sınaq ola bilər. Qalan hallarda prosesin özü uğursuzdur.
    const bos = !say && !qrupBuraxilan.size && A.every(komek); // prosesdə yalnız köməkçilər var: boş qalması xəta deyil (pytest buna 5 kodu verir)
    if (r.status !== 0 && !(r.status === 1 && dusen > 0) && !(bos && nov === 'pytest' && r.status === 5)) xeta ??= nov + ' — uğursuz çıxış kodu ' + r.status;
    if (nov === 'Node' && !son) xeta ??= 'Node — yekun sətir yoxdur';
    if (!say && !qrupBuraxilan.size && !bos) xeta ??= nov + ' — sınaq nəticəsi yoxdur';
  }
  const E = { ...(temiz ? Object.fromEntries(Object.entries(process.env).filter(([k]) => SADE_MUHIT.test(k))) : process.env), NODE_OPTIONS: '', NODE_TEST_CONTEXT: undefined, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1', PYTHONDONTWRITEBYTECODE: '1', ...env }; delete E.NODE_TEST_CONTEXT;
  try { const J = yalniz ? T.js.filter(f => yalniz.has(f)) : T.js; if (J.length && T.cer) { const c = path.join(mv, 'c.json'), s = path.join(mv, 'js.jsonl'), r = spawnSync(process.execPath, cerceveEmr(T.cer, T.bin, c, J, T.plan), { cwd: kok, env: { ...E, CI: '1', NO_COLOR: '1', ...T.plan?.muhit, NODE_OPTIONS: [process.env.NODE_OPTIONS, T.plan?.muhit.NODE_OPTIONS].filter(Boolean).join(' ') }, timeout: vaxt, encoding: 'utf8', windowsHide: true, maxBuffer: 1 << 27 });
      try { const L = cerceveSetir(T.cer, JSON.parse(fs.readFileSync(c, 'utf8'))); fs.writeFileSync(s, L.map(x => JSON.stringify(x)).join('\n')); if (T.cer === 'mocha' && r.status > 1 && L.some(x => !x.kecdi)) r.status = 1; } catch { if (r.error?.code !== 'ETIMEDOUT') xeta ??= T.cer + ' — ' + gizletSerh((r.stderr || r.stdout || '').trim().split('\n').slice(-3).join(' ').slice(0, 300)); } oxu(s, r, T.cer, J); }
    else if (J.length) { const c = path.join(mv, 'js.jsonl'), r = spawnSync(process.execPath, [...(T.bayraq ?? []), '--test', '--test-concurrency=1', ...(T.sinaqVaxt > 0 ? ['--test-timeout=' + Math.max(1000, Math.min(T.sinaqVaxt, vaxt))] : []), '--test-reporter=' + pathToFileURL(path.join(BURA, 'muxbir-giris.mjs')).href, '--test-reporter-destination=' + c, '--', ...J.map(naxis)], { cwd: kok, env: E, timeout: vaxt, encoding: 'utf8', windowsHide: true, maxBuffer: 1 << 27 }); oxu(c, r, 'Node', J); }
    if (T.py) { const L = yalniz ? T.py.fayllar.filter(f => yalniz.has(f)) : T.py.fayllar; if (L.length) { // hər kök qovluq ayrıca proses: eyni adlı modullar bir-birinə qarışmasın
      const Q = T.py.nov === 'pytest' ? [['.', L]] : Object.entries(T.py.qrup).map(([k, A]) => [k, A.filter(f => L.includes(f))]).filter(q => q[1].length); let sira = 0; for (const [k, A] of Q) { const c = path.join(mv, `py${sira}.jsonl`), a = path.join(mv, `ad${sira++}.json`); fs.writeFileSync(a, JSON.stringify(T.py.nov === 'pytest' ? A : A.map(f => (k === '.' ? f : path.posix.relative(k, f)).replace(/\.py$/, '').replace(/\//g, '.')))); const r = spawnSync(python, [path.join(BURA, 'sinaq_py.py'), c, T.py.nov, k, a], { cwd: kok, env: E, timeout: vaxt, encoding: 'utf8', windowsHide: true, maxBuffer: 1 << 27 }); oxu(c, r, T.py.nov, A); } } }
  } finally { try { fs.rmSync(mv, { recursive: true, force: true }); } catch { /* müvəqqəti qovluq */ } }
  // işləməli olan fayldan heç bir nəticə gəlməyibsə, o fayl «keçdi» sayılmır
  const gelen = new Set(), adli = new Set(); for (const x of hal.values()) { gelen.add(x.fayl); if (!x.kecdi || x.ad.replace(/\\/g, '/') !== x.fayl && !/^[A-Za-z]:|^\//.test(x.ad)) adli.add(x.fayl); }
  for (const f of qrupBuraxilan.values()) { gelen.add(f); adli.add(f); }
  const L = [...T.js, ...(T.py?.fayllar ?? [])].filter(f => !yalniz || yalniz.has(f)), komekci = new Set(L.filter(f => !adli.has(f) && (komek(f) || sargi.has(f) && !izli?.has(f) && !SINAQ_ADI.test(f)))); for (const [k, x] of hal) if (komekci.has(x.fayl)) hal.delete(k); // köməkçinin «fayl keçdi» sətri sınaq deyil
  return { hal, ms: Date.now() - t0, xeta, komekci, qrupBuraxilan, islemedi: L.filter(f => !gelen.has(f) && !komekci.has(f)), bosFayl: new Set(L.filter(f => gelen.has(f) && !adli.has(f) && !komekci.has(f))) }; }
