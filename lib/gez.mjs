// 1-ci qat: papkaları gəzir. Nəyi oxumaq, nəyi oxumamaq burada həll olunur. Gizli fayl (açar, sertifikat) heç vaxt açılmır.
import fs from 'node:fs'; import path from 'node:path'; import { git, duzOxu, icOxu } from './yerli.mjs';
export const QOVLUQ = new Set('node_modules .git .hg .svn .tor .venv venv env __pycache__ .mypy_cache .pytest_cache .ruff_cache .tox site-packages dist build out target bin obj .next .nuxt .svelte-kit .output .turbo .cache .parcel-cache coverage .nyc_output htmlcov vendor bower_components .idea .gradle .terraform Pods DerivedData .expo tmp temp logs .runtime sexsi secrets .secrets .ssh .aws .azure .gcloud .gnupg'.split(' '));
// açar saxlayan qovluqlar: Windows-da «Secrets» və «secrets» eyni qovluqdur
const GIZLI_QOVLUQ = new Set('.runtime sexsi secrets .secrets .ssh .aws .azure .gcloud .gnupg .docker .kube'.split(' '));
export const qovluqYox = x => QOVLUQ.has(x) || GIZLI_QOVLUQ.has(x.toLowerCase());
const KOD = new Set('js mjs cjs jsx ts mts cts tsx vue svelte py pyi pyw go java kt kts cs php rb rs swift c h cc cpp hpp m dart sh bash zsh ps1 psm1 bat cmd sql html htm ejs hbs njk jinja jinja2 j2 twig erb css scss sass less json jsonc json5 yaml yml toml ini cfg conf properties env md mdx txt rst graphql gql proto prisma xml xaml gradle cmake tf lua pl r scala ex exs vb tpl tmpl gohtml mustache handlebars liquid eml pcss cxx hxx hh ino ksh psd1 csx phtml rake gemspec webmanifest markdown'.split(' '));
const ADLI = /^(Dockerfile|Makefile|Procfile|Jenkinsfile|Gemfile|Rakefile|CMakeLists\.txt|\.env[\w.-]*|\.gitlab-ci\.yml)$/;
const KILID = /(^|\/)(package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|poetry\.lock|Pipfile\.lock|composer\.lock|Cargo\.lock|go\.sum|uv\.lock|bun\.lockb?)$/;
export const GIZLI = /(^|\/)(id_(rsa|dsa|ecdsa|ed25519)[^/]*|[^/]*\.(pem|key|pfx|p12|p8|jks|keystore|crt|cer|der|kdbx?|ppk|gpg|pgp|asc|ovpn|secrets?|token)|\.netrc|\.npmrc|\.pypirc|\.pgpass|\.git-credentials|\.htpasswd|([^/]*[._-])?(credentials?|secrets?|passwords?|parollar|parol|sifreler|şifrələr)([._-][\w.-]+)?|service[-_]?account[^/]*\.json|client_secret[^/]*\.json|[^/]*firebase-adminsdk[^/]*\.json|([^/]*[._-])?tokens?\.(json|txt|ya?ml)|kubeconfig[^/]*|cookies?\.(json|txt)|[^/]*\.tfstate[^/]*|[^/]*\.tfvars(\.json)?|appsettings\.[^/]+\.json|local\.settings\.json|[^/]*\.(pem|key|pfx|p12)\.\w+)$/i;
// .env oxuya verilmir: içi açardır. Yalnız nümunəsi (.env.example) oxunur, o da təkcə adlar üçün (dəyişibmi — muhitIzi yalnız ümumi izə qatır)
const ENV = /(^|\/)[^/]*\.env(\.[\w-]+)*$/i, NUMUNE = /\.(example|sample|template|dist|defaults?|schema|tpl)$|(^|\/)(example|sample|template)\.env$/i;
// kodun, sənədin, şablonun və üslubun adında bu söz ola bilər (passwords.js, token.css): onlar oxunur
const GIZLI_KOD = /(^|\/)(secrets?|credentials?)\.([cm]?[jt]s|py[iw]?|rb|php|go|sh|ps1|md|txt)$/i, OTURUM = /(^|\/)(sessions?|auth)\.json$/i, DIL_QOVLUGU = /(^|\/)(locales?|i18n|langs?|languages?|translations?|messages|dil|diller|schemas?|fixtures?|tests?)\//i;
export const gizliFayl = f => (ENV.test(f) && !NUMUNE.test(f)) || GIZLI_KOD.test(f) || (OTURUM.test(f) && !DIL_QOVLUGU.test(f)) || (GIZLI.test(f) && !/\.([cm]?[jt]sx?|vue|svelte|py[iw]?|go|java|kts?|cs|php|rb|rs|swift|dart|c|cc|cpp|h|hpp|sh|bash|ps1|sql|html?|css|scss|less|md|mdx)$/i.test(f) && !NUMUNE.test(f.replace(/\.(json|ya?ml|toml|ini)$/i, '')));
export const dilKod = f => { const b = f.split('/').pop(), u = b.includes('.') ? b.split('.').pop().toLowerCase() : ''; return ADLI.test(b) || KOD.has(u); };
// «canli», «canli/», «./canli», «canli/**», «canli\» — hamısı bir qovluqdur
const duzelt = p => String(p).trim().replace(/\\/g, '/').replace(/^\.\//, '').replace(/(?:\/+\*{0,2})+$/, '');
const uyur = x => { const p = duzelt(x); if (!p.replace(/[*/]/g, '')) return /(?!)/; const r = p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\/?/g, '\u0001').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]').replace(/\u0001/g, '(?:.*/)?'); return new RegExp((p.startsWith('/') ? '^' + r.slice(1) : '(^|/)' + r) + '(/|$)'); };

// → { fayllar: [{ yol, boy, vaxt, iz }], hamisi: [yollar], atilan: { gizli, boyuk, istisna, ayar } }
// istisna siyahısı layihənin .tor/ayar.json faylındadır (oxunma): həm oxu, həm sınaq, həm imtahan ona tabedir
export const istisnalar = kok => { try { const x = JSON.parse(String(icOxu(kok, '.tor/ayar.json') ?? '').replace(/^\uFEFF/, '')).oxunma; return (Array.isArray(x) ? x : [x]).filter(p => typeof p === 'string'); } catch { return []; } };
export const istisnadir = kok => { const L = istisnalar(kok).map(uyur); return f => L.some(x => x.test(f)); };
// Qəbul sübutuna qrafdan kənardakı girişlər də daxildir. Yalnız ümumi iz saxlanır.
// Ölçü həddindən böyük fayl ötürülmür: məzmun əvəzinə ad + ölçü + vaxt izə qatılır. Oxunmayan fayl isə natamam ölçmədir.
import { createHash } from 'node:crypto';
// Layihənin siyahısına düşməyən, amma nəticəni dəyişən mühit: quraşdırılmış asılılıqlar və .env faylları. Yalnız ümumi izə qatılır, məzmun saxlanmır.
// node_modules-dan yalnız .package-lock.json, o yoxdursa birbaşa asılılıqların package.json-u oxunur; Python-da venv-in dist-info adları.
const PAKET = /^(?:@[\w~-][\w.~-]*\/)?[\w~-][\w.~-]*$/, ENV_ADI = /^\.env|\.env(\.[\w-]+)*$/i;
function muhitIzi(kok, hamisi, gizli, ist, icerde) {
  const L = [], sha = x => createHash('sha256').update(x).digest('hex'), bas = path.resolve(kok);
  const oxu = duzOxu;
  const json = b => { try { return JSON.parse(b.toString('utf8').replace(/^\uFEFF/, '')); } catch { return null; } };
  // monorepo paketində asılılıqlar yuxarıda qurulur: anbarın kökünə (.git) qədər axtarılır
  let ust = bas; for (let d = bas; ; d = path.dirname(d)) { if (fs.existsSync(path.join(d, '.git'))) { ust = d; break; } if (path.dirname(d) === d) break; }
  const yuxari = d => { const Y = [d]; while (d !== ust && path.dirname(d) !== d) Y.push(d = path.dirname(d)); return Y; };
  const kilid = new Set(), surum = new Map();
  for (const f of new Set(['package.json', ...hamisi.filter(x => x.endsWith('/package.json')).sort()])) {
    const j = json(icOxu(kok, f) ?? ''); if (!j) continue;
    const Y = yuxari(path.dirname(path.join(bas, f))), m = Y.find(d => fs.existsSync(path.join(d, 'node_modules'))); if (!m) continue;
    const k = path.join(m, 'node_modules', '.package-lock.json');
    if (kilid.has(k)) continue;
    const b = oxu(k); if (b) { kilid.add(k); L.push(['kilid', path.relative(bas, m), sha(b)]); continue; }
    for (const a of Object.keys({ ...j.dependencies, ...j.devDependencies, ...j.optionalDependencies, ...j.peerDependencies }).filter(x => PAKET.test(x)).sort()) {
      for (const d of Y) { const p = path.join(d, 'node_modules', a, 'package.json'); let v = surum.get(p); if (v === undefined) { const x = oxu(p), y = x && json(x); v = x ? `${y?.name}@${y?.version}` : null; surum.set(p, v); } if (v) { L.push([f, a, v]); break; } }
    }
  }
  for (const v of ['.venv', 'venv', 'env']) {
    const q = path.join(bas, v), S = [path.join(q, 'Lib', 'site-packages')];
    try { for (const e of fs.readdirSync(path.join(q, 'lib')).sort()) if (/^(python|pypy)/.test(e)) S.push(path.join(q, 'lib', e, 'site-packages')); } catch { /* venv yoxdur */ }
    for (const s of S) try { const a = fs.readdirSync(s).filter(x => /\.(dist|egg)-info$/.test(x)).sort(); if (a.length) L.push([v, a]); } catch { /* yoxdur */ }
  }
  for (const d of [...new Set(['.', ...[...hamisi, ...gizli].map(x => path.posix.dirname(x))])].sort()) {
    let es; try { es = fs.readdirSync(path.join(kok, d)); } catch { continue; }
    for (const ad of es.filter(x => ENV_ADI.test(x)).sort()) {
      const f = d === '.' ? ad : d + '/' + ad; if (NUMUNE.test(f) || ist.some(x => x.test(f))) continue;
      let s; try { s = fs.statSync(path.join(kok, f)); } catch { continue; } if (!s.isFile()) continue; // .env adlı venv qovluğu və ya boru açılmır
      const b = icerde(f) ? oxu(path.join(kok, f), 1024 * 1024) : null; L.push([f, b ? sha(b) : `${s.size}/${s.mtimeMs}`]);
    }
  }
  return L;
}
// Qrafdan kənar girişin izinin ölçü üsulu (hansı fayllar, mühitin nəyi qatılır). Üsul dəyişəndə artır: köhnə üsulla yazılmış iz yenisi ilə tutuşdurulmur (bax layihe.mjs, dayaq)
export const ELAVE_NOV = 2;
function elaveOlc(kok, hamisi, R, natamam, muhit) {
  const parsed = new Set(R.map(x => x.yol));
  const hash = createHash('sha256');
  const buf = Buffer.allocUnsafe(64 * 1024);
  let qaliq = 512 * 1024 * 1024;
  for (const f of hamisi.filter(x => !parsed.has(x)).sort()) {
    let fd;
    try {
      fd = fs.openSync(path.join(kok, f),'r');
      const a = fs.fstatSync(fd);
      if (!a.isFile()) { natamam = true; break; }
      // böyük fayl (və ya büdcədən artığı) oxunmur: adı, ölçüsü və vaxtı ilə tanınır — bir nəhəng fayl hər yoxlamanı əbədi dayandırmasın
      if (a.size > 16 * 1024 * 1024 || a.size > qaliq) { hash.update(JSON.stringify([f,a.size,a.mtimeMs,'iz'])); continue; }
      hash.update(JSON.stringify([f,a.size]));
      let seen = 0;
      while (seen < a.size) {
        const len = fs.readSync(fd, buf, 0, Math.min(buf.length, a.size - seen), null);
        if (!len) break;
        hash.update(buf.subarray(0, len));
        seen += len;
      }
      const b = fs.fstatSync(fd);
      if (seen !== a.size || b.size !== a.size || b.mtimeMs !== a.mtimeMs) natamam = true;
      qaliq -= a.size;
    } catch { natamam = true; } finally { if (fd !== undefined) fs.closeSync(fd); }
  }
  if (muhit.length) hash.update(JSON.stringify(['muhit', muhit]));
  return { elaveIz: hash.digest('hex'), natamam };
}
// bu ölçüdən böyük fayl oxunmur (bayt)
export const cokBoyukdur = (f, boy, enBoyuk = 1_500_000) => boy > enBoyuk || (/\.(json|jsonc|txt|xml|md|yaml|yml)$/i.test(f) && boy > 400_000);
export function gez(kok, { subut = false, oxunma, enBoyuk = 1_500_000 } = {}) {
  const ist = (Array.isArray(oxunma) ? oxunma.filter(p => typeof p === 'string') : istisnalar(kok)).map(uyur), R = [], hamisi = [], atilan = { gizli: [], boyuk: [], istisna: 0, ayar: [] };
  let L = null, natamam = false; const g = git(kok, ['ls-files', '-co', '--exclude-standard', '-z']);
  if (g.status === 0 && typeof g.stdout === 'string') L = [...new Set(g.stdout.split('\0').filter(Boolean))];
  if (!L) { L = []; let qad = []; try { qad = String(icOxu(kok, '.gitignore', 1024 * 1024) ?? '').split('\n').map(x => x.trim()).filter(x => x && !x.startsWith('#') && !x.startsWith('!')).map(x => uyur(x.replace(/\/$/, ''))); } catch { /* yoxdur */ }
    const ic = (d, r, dr) => { if (dr > 25) { natamam = true; return; } let es; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { natamam = true; return; } for (const e of es) { const q = r ? r + '/' + e.name : e.name; if (e.isSymbolicLink() || qad.some(x => x.test(q))) continue; if (e.isDirectory()) { if (!qovluqYox(e.name)) ic(path.join(d, e.name), q, dr + 1); } else L.push(q); } }; ic(kok, '', 0); }
  // torun öz qovluğu (və ya nüsxəsi) layihənin içinə qoyulubsa, layihənin kodu sayılmır; torun özü layihə olanda isə oxunur
  const V = new Set(L), OZ = L.filter(f => f.endsWith('/lib/sebeke.mjs')).map(f => f.slice(0, -14)).filter(d => V.has(d + 'tor.mjs') && V.has(d + 'lib/siqnal.mjs'));
  // qovluq və ya fayl keçidi layihədən kənara aparırsa, o tərəf oxunmur
  let kr; try { kr = fs.realpathSync.native(kok); } catch { kr = path.resolve(kok); } const IC = new Map(), icerde = d => { let v = IC.get(d); if (v === undefined) { try { const r = fs.realpathSync.native(path.join(kok, d)); v = r === kr || r.startsWith(kr.endsWith(path.sep) ? kr : kr + path.sep); } catch { v = false; } IC.set(d, v); } return v; };
  for (const f of L) { if (/^(?:[\\/]|[A-Za-z]:)|(?:^|[\\/])\.\.(?:[\\/]|$)/.test(f)) continue; const qv = path.posix.dirname(f); if (OZ.some(d => f.startsWith(d)) || (qv !== '.' && qv.split('/').some(qovluqYox))) { atilan.istisna++; continue; } if (ist.some(x => x.test(f))) { atilan.istisna++; atilan.ayar.push(f); continue; } if (gizliFayl(f)) { atilan.gizli.push(f); continue; }
    if (qv !== '.' && !icerde(qv)) { atilan.istisna++; continue; } let s; try { s = fs.lstatSync(path.join(kok, f)); if (s.isSymbolicLink()) { if (!icerde(f)) { atilan.istisna++; continue; } s = fs.statSync(path.join(kok, f)); } } catch (e) { if (e.code !== "ENOENT") natamam = true; continue; } if (!s.isFile()) continue; hamisi.push(f); if (!dilKod(f) || KILID.test(f) || /\.min\.(js|css)$/.test(f)) continue; if (cokBoyukdur(f, s.size, enBoyuk)) { atilan.boyuk.push(f); continue; } R.push({ yol: f, boy: s.size, vaxt: s.mtimeMs, iz: `${s.ctimeMs}/${s.dev}/${s.ino}` }); }
  return { fayllar: R, hamisi, atilan, ...(subut ? elaveOlc(kok, hamisi, R, natamam, muhitIzi(kok, hamisi, atilan.gizli, ist, icerde)) : {}) }; }
// monorepo paketləri və ts / js «paths» qısa adları
// yığma çıxışı sayıla bilən qovluq adları: idxal və package.json ora baxır, faylları isə yığanda yaranır
const CIXIS_AD = new Set(['lib', 'dist', 'build', 'out', 'output', 'es', 'esm', 'cjs', 'umd', 'compiled']);
export function adlar(kok, hamisi) { const paketler = new Map(), alias = [];
  // cixis: [çıxış qovluğu, mənbə qovluğu] cütləri. Yalnız sübutu olanlar: qovluğun layihədə faylı yoxdur VƏ (tsconfig outDir odur, ya package.json girişi ora baxır, ya da .gitignore onu gizlədir) və yanında mənbə qovluğu var
  const cixis = [], cixisNamized = new Set(), qov = new Set(); for (const f of hamisi) { let d = path.posix.dirname(f); while (d !== '.' && !qov.has(d)) { qov.add(d); d = path.posix.dirname(d); } }
  /* üçüncü yer — sübutun növü: 'ts' (tsconfig outDir: fayl-fayl qarşılıq), 'git' (.gitignore qovluğu gizlədir), 'paket' (yalnız package.json girişi ora baxır — zəif: qovluğun faylları elə indi silinibsə, bu, yığma sübutu deyil; bax qiriq.mjs) */
  const cixisElave = (c, k, nov) => { c = c.replace(/^\.\//, '').replace(/\/+$/, ''); k = k.replace(/^\.\//, '').replace(/\/+$/, ''); if (!(c && c !== '.' && c !== k && !c.startsWith('..') && !qov.has(c) && (k === '' || qov.has(k)))) return; const v = cixis.find(x => x[0] === c); if (!v) cixis.push([c, k, nov]); else if (v[2] === 'paket' && nov !== 'paket') v[2] = nov; }; const oxu = f => { try { return JSON.parse(String(icOxu(kok, f) ?? '').replace(/^\uFEFF/, '').replace(/("(?:\\.|[^"\\])*")|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (m, s) => s ?? '').replace(/,(\s*[}\]])/g, '$1')); } catch { return null; } };
  for (const f of hamisi) { const b = f.split('/').pop(), d = path.posix.dirname(f) === '.' ? '' : path.posix.dirname(f); if (b === 'package.json') { const j = oxu(f); if (j && typeof j === 'object') { const e = j.exports; const ilk = typeof e === 'string' ? e : typeof e?.['.'] === 'string' ? e['.'] : e?.['.']?.import ?? e?.['.']?.default, main = (typeof ilk === 'string' ? ilk : null) ?? j.module ?? j.main ?? null; if (typeof j.name === 'string' && j.name) paketler.set(j.name, { dir: d || '.', main, ...(e && typeof e === 'object' && Object.keys(e).some(k => k.startsWith('./')) ? { exports: e } : {}) }); else if (typeof main === 'string') paketler.set('\0' + d, { dir: d || '.', main }); /* adsız paket: yalnız qovluq idxalı üçün (require('..')) */
      const G = []; const yig = x => { if (typeof x === 'string') G.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(yig); }; yig([j.main, j.module, j.types, j.typings, j.exports, j.bin]); for (const g of G) { const q = path.posix.normalize(g).split('/'); if (q.length > 1 && CIXIS_AD.has(q[0])) cixisNamized.add((d && d + '/') + q[0]); } } if (j?.imports) for (const [k, v] of Object.entries(j.imports)) { const y = typeof v === 'string' ? v : v?.default; if (typeof y === 'string') alias.push([k, [path.posix.join(d, y)]]); } }
    else if (/^(ts|js)config(\.[\w-]+)?\.json$/.test(b)) { const j = oxu(f), c = j?.compilerOptions; if (typeof c?.outDir === 'string') { const k = typeof c.rootDir === 'string' ? path.posix.join(d, c.rootDir) : qov.has((d && d + '/') + 'src') ? (d && d + '/') + 'src' : d; cixisElave(path.posix.join(d, c.outDir), k === '.' ? '' : k, 'ts'); } if (c?.paths) for (const [k, v] of Object.entries(c.paths)) alias.push([k, v.map(x => path.posix.join(d, c.baseUrl ?? '.', x))]); if (c?.baseUrl && !c.paths) alias.push(['*', [path.posix.join(d, c.baseUrl, '*')]]); } }
  { const menbe = d => ['src', 'source'].map(k => (d && d + '/') + k).find(k => qov.has(k)); for (const c of cixisNamized) { const d = path.posix.dirname(c) === '.' ? '' : path.posix.dirname(c), k = menbe(d); if (k) cixisElave(c, k, 'paket'); }
    // .gitignore: yanında «src» olan, layihədə faylı olmayan «lib», «dist» … git üçün gizlidirsə, o da yığma çıxışıdır (bir git çağırışı)
    const N = []; for (const d of ['', ...qov]) { const k = menbe(d); if (k) for (const x of CIXIS_AD) { const c = (d && d + '/') + x; if (!qov.has(c) && c !== k && !cixis.some(y => y[0] === c && y[2] !== 'paket')) N.push([c, k]); } }
    /* sual QOVLUĞUN özü haqqındadır: «*.js» kimi fayl qaydası (TypeScript layihələrində adi şeydir) lib, dist, build… qovluqlarını yığma çıxışı etmir — ona görə uzantısı heç bir qaydaya düşməyən ad soruşulur */ const SUAL = '/a.torsual';
    if (N.length && N.length <= 4000) { let G = null; try { const r = git(kok, ['check-ignore', '-z', '--stdin'], 1 << 24, N.map(x => x[0] + SUAL).join('\0') + '\0', 8000); if (r.status === 0 || r.status === 1) G = new Set(String(r.stdout).split('\0').filter(Boolean)); } catch { /* git yoxdur */ }
      if (!G) { let qad = []; try { qad = String(icOxu(kok, '.gitignore') ?? '').split('\n').map(x => x.trim()).filter(x => x && !x.startsWith('#') && !x.startsWith('!')).map(x => uyur(x.replace(/\/$/, ''))); } catch { /* yoxdur */ } G = new Set(N.filter(x => qad.some(q => q.test(x[0]))).map(x => x[0] + SUAL)); }
      for (const [c, k] of N) if (G.has(c + SUAL)) cixisElave(c, k, 'git'); } }
  return { paketler, alias, cixis }; }
// gəzintinin qəsdən baxmadığı yer (env/, build/, logs/ qovluqları, secrets.ts kimi adlar): orada fayl ola bilər, sadəcə oxunmur — «belə fayl yoxdur» deyilə bilməz
export const gorunmez = b => String(b).split('/').some(x => qovluqYox(x)) || ['', '.ts', '.js', '.mjs', '.cjs', '.tsx', '.jsx', '.json'].some(u => gizliFayl(b + u));
// layihə ilə gələn ayar faylı bir yeri torun gözündən gizlədə bilər: bu həmişə açıq deyilir
export const ayarYaz = G => { const L = (G?.atilan?.ayar ?? []).filter(dilKod); return L.length ? `; .tor/ayar.json-a görə ${L.length} fayl oxunmur (${L.slice(0, 3).join(', ')}${L.length > 3 ? ' …' : ''})` : ''; };
