// vitest, jest və mocha: layihənin öz node_modules qovluğundakı proqram işlədilir, JSON hesabatı hər halın bir sətrinə çevrilir. Heç nə yüklənmir.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { duzOxu } from './yerli.mjs';
export const CERCEVE = new Set(['vitest', 'jest', 'mocha']);
const js = f => /\.[cm]?[jt]sx?$/.test(f);
// bu növün sınaq faylları (adına görə; node:test faylları buraya düşmür)
export const cerceveFayl = (nov, fayllar) => fayllar.filter(f => js(f) && !/\.d\.[cm]?ts$/.test(f) && (/\.(test|spec)\.[^/]+$/.test(f) || (nov === 'jest' && /(^|\/)__tests__\/[^/]+$/.test(f)) || (nov === 'mocha' && /(^|\/)(test|spec)\//.test(f) && !/(^|\/)(fixtures?|helpers?|support)\//.test(f))));
// proqramın əsas faylı → tam yol | null (monorepoda yuxarı qovluqda ola bilər)
export function cerceveYeri(kok, nov) { for (let d = path.resolve(kok); ; d = path.dirname(d)) { const q = path.join(d, 'node_modules', nov); try { const b = JSON.parse(String(duzOxu(path.join(q, 'package.json'), 4 << 20) ?? '')).bin, f = path.join(q, typeof b === 'string' ? b : b[nov]); if (fs.existsSync(f)) return f; } catch { /* burada deyil */ } if (path.dirname(d) === d) return null; } }
export function cerceveEmr(nov, bin, cixis, F, P) { const a = P?.arq ?? [], f = F.map(faylArq); return [...(P?.node ?? []), bin, ...{ vitest: ['run', ...a, '--reporter=json', '--outputFile=' + cixis, ...f], jest: [...a, '--json', '--outputFile=' + cixis, '--runTestsByPath', ...f], mocha: [...a, '--reporter', 'json', '--reporter-option', 'output=' + cixis, ...f] }[nov]]; }
// hesabat → muxbir.mjs ilə eyni sətirlər
export function cerceveSetir(nov, j) {
  if (nov === 'mocha') { const G = new Set((j.pending ?? []).map(t => t.file + '\0' + t.fullTitle)); return [...j.tests.map(t => ({ ad: t.fullTitle, fayl: t.file, kecdi: !(t.err && Object.keys(t.err).length), kec: G.has(t.file + '\0' + t.fullTitle), ms: t.duration ?? 0, sehv: t.err?.message })), ...(j.failures ?? []).filter(t => !j.tests.some(x => x.fullTitle === t.fullTitle && x.file === t.file)).map(t => ({ ad: t.fullTitle, fayl: t.file, kecdi: false, kec: false, ms: 0, sehv: t.err?.message }))]; }
  const setir = s => (s ?? '').replace(/\x1b\[[\d;]*m/g, '').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 2).join(' ');
  return j.testResults.flatMap(f => { const L = (f.assertionResults ?? []).map(t => ({ ad: [...(t.ancestorTitles ?? []), t.title].join(' > '), fayl: f.name, kecdi: t.status !== 'failed', kec: /^(pending|skipped|todo|disabled)$/.test(t.status), ms: t.duration ?? 0, sehv: setir(t.failureMessages?.[0]) || undefined }));
    return f.status === 'failed' && !L.some(x => !x.kecdi) ? [...L, { ad: f.name, fayl: f.name, kecdi: false, kec: false, ms: 0, sehv: setir(f.message) || 'fayl açılmadı' }] : L; }); }
// ---- layihənin «test» skripti: iz də, yoxlama da sınaq proqramının arqumentlərini və sınaq fayllarının siyahısını YALNIZ buradan alır ----
// Skriptin sözləri (sh qaydası ilə) → [{ t, q: dırnaqda idi } | { op }] | null (dəyişən, əmr əvəzləməsi, yarımçıq dırnaq)
function sozler(s) { const o = []; let t = null, q = false; const son = () => { if (t !== null) o.push({ t, q }); t = null; q = false; };
  for (let i = 0; i < s.length; i++) { const c = s[i];
    if (/\s/.test(c)) { son(); continue; }
    if (c === "'") { const j = s.indexOf("'", i + 1); if (j < 0) return null; t = (t ?? '') + s.slice(i + 1, j); q = true; i = j; continue; }
    if (c === '"') { let j = i + 1, m = ''; for (; j < s.length && s[j] !== '"'; j++) { if (s[j] === '\\' && /["\\$`]/.test(s[j + 1] ?? '')) j++; else if (s[j] === '$' || s[j] === '`') return null; m += s[j]; } if (j >= s.length) return null; t = (t ?? '') + m; q = true; i = j; continue; }
    if (c === '\\' && /[\s"'\\$`&|;()<>*?]/.test(s[i + 1] ?? '')) { t = (t ?? '') + s[++i]; q = true; continue; }
    if (c === '$' || c === '`') return null;
    if (/[&|;<>()]/.test(c)) { son(); const iki = s.slice(i, i + 2); if (iki === '&&' || iki === '||') { o.push({ op: iki }); i++; } else o.push({ op: c }); continue; }
    t = (t ?? '') + c; }
  son(); return o; }
const W = s => new Set(s.split(' '));
// val — ardınca dəyər gələn, bool — dəyərsiz, at — iz və yoxlamaya keçməyən (izləmə, örtük, hesabat, snapshot yeniləmə, süzgəc), qisa — tək hərfli adlar
const BAYRAQ = {
  mocha: { val: W('require config package extension spec ignore exclude timeout slow ui grep fgrep reporter reporterOption reporterOptions file jobs global globals nodeOption retries watchFiles watchIgnore watchExtensions loader'),
    bool: W('recursive exit bail checkLeaks colors color diff fullTrace inlineDiffs invert forbidOnly forbidPending allowUncaught asyncOnly delay parallel sort watch dryRun traceWarnings enableSourceMaps growl timeouts config opts package'),
    at: W('watch watchFiles watchIgnore watchExtensions reporter reporterOption reporterOptions dryRun parallel jobs'), qisa: { r: 'require', t: 'timeout', s: 'slow', u: 'ui', g: 'grep', f: 'fgrep', R: 'reporter', O: 'reporterOption', j: 'jobs', n: 'nodeOption', b: 'bail', c: 'colors', A: 'asyncOnly', i: 'invert', p: 'parallel', S: 'sort', w: 'watch', G: 'growl' } },
  jest: { val: W('config rootDir roots testMatch testRegex testPathIgnorePatterns testPathPattern testPathPatterns testNamePattern env testEnvironment testEnvironmentOptions maxWorkers testTimeout selectProjects ignoreProjects projects setupFiles setupFilesAfterEnv testRunner moduleDirectories modulePaths cacheDirectory seed reporters outputFile changedSince findRelatedTests shard testResultsProcessor coverageDirectory coverageProvider coverageReporters collectCoverageFrom workerIdleMemoryLimit preset transform'),
    bool: W('ci silent runInBand passWithNoTests forceExit detectOpenHandles colors color verbose watch watchAll coverage collectCoverage json updateSnapshot onlyChanged onlyFailures lastCommit changedFilesWithAncestor listTests runTestsByPath bail expand errorOnDeprecated cache logHeapUsage useStderr injectGlobals detectLeaks randomize showSeed watchman stackTrace'),
    at: W('watch watchAll coverage collectCoverage coverageDirectory coverageProvider coverageReporters collectCoverageFrom reporters outputFile json updateSnapshot onlyChanged onlyFailures lastCommit changedSince changedFilesWithAncestor findRelatedTests listTests runTestsByPath shard bail testResultsProcessor testPathPattern testPathPatterns'), qisa: { c: 'config', t: 'testNamePattern', w: 'maxWorkers', i: 'runInBand', u: 'updateSnapshot', o: 'onlyChanged', b: 'bail', f: 'onlyFailures', e: 'expand' } },
  vitest: { val: W('config root dir environment pool project testTimeout hookTimeout teardownTimeout testNamePattern mode exclude shard maxWorkers minWorkers retry reporter outputFile slowTestThreshold maxConcurrency bail'),
    bool: W('run watch globals ui open silent hideSkippedTests isolate passWithNoTests allowOnly dom logHeapUsage fileParallelism changed typecheck update singleThread threads coverage color colors'),
    at: W('run watch ui open coverage reporter outputFile update changed shard bail'), qisa: { c: 'config', r: 'root', t: 'testNamePattern', w: 'watch', u: 'update' } } };
const QACAN = /^(?:\.\/)?node_modules[\\/](?:jest[\\/]bin[\\/]jest(?:\.js)?|mocha[\\/]bin[\\/]_?mocha(?:\.c?js)?|vitest[\\/]vitest\.mjs|\.bin[\\/](?:jest|mocha|vitest))$/;
// Nəzarət (watch) bayraqları bir dəfəlik qaçışda mənasızdır, sözbəsöz işləyən skript isə onlarla heç vaxt bitmir: yalnız sınaq proqramını açan addımdan atılır («=false» qalır). Dəyişiklik yoxdursa, mətn olduğu kimi qayıdır
const NEZARET = { jest: /^--watch(All)?(=(?!false$).*)?$/, mocha: /^(--watch|-w)(=(?!false$).*)?$/, vitest: /^(--watch|-w)(=(?!false$).*)?$/, node: /^--watch(-preserve-output)?(=(?!false$).*)?$/ }, NEZARET_DEYERLI = { mocha: /^--watch-?(files|ignore|extensions?|Files|Ignore|Extensions?)(=.*)?$/, node: /^--watch-path(=.*)?$/ };
export function nezaretsiz(skript) {
  const S = String(skript).match(/\s+|(?:"(?:\\.|[^"\\])*"|'[^']*'|[^\s"';&|()<>])+|&&|\|\||[\s\S]/g) ?? [], addim = [[]]; let deyisdi = false;
  S.forEach((t, i) => { if (/^(&&|\|\||[;&|()])$/.test(t)) addim.push([]); else if (!/^\s+$/.test(t)) addim.at(-1).push(i); });
  const sil = i => { S[i] = ''; if (/^\s+$/.test(S[i - 1] ?? '')) S[i - 1] = ''; deyisdi = true; };
  for (const A of addim) {
    const ad = t => QACAN.test(t) ? /(jest|mocha|vitest)/.exec(t.slice(t.indexOf('node_modules') + 12))?.[1] : /^(?:(?:\.\/)?node_modules\/\.bin\/)?_?(jest|mocha|vitest)$/.exec(t)?.[1];
    let k = A.findIndex(i => ad(S[i])), nov = k < 0 ? null : ad(S[A[k]]); if (!nov && A.some(i => S[i] === '--test')) { k = A.findIndex(i => S[i] === 'node'); if (k >= 0) nov = 'node'; } if (!nov) continue;
    if (nov === 'vitest' && /^(watch|dev)$/.test(S[A[k + 1]] ?? '')) { S[A[k + 1]] = 'run'; deyisdi = true; }
    for (let j = k + 1; j < A.length; j++) { const t = S[A[j]], n = S[A[j + 1]] ?? '';
      if (NEZARET_DEYERLI[nov]?.test(t)) { sil(A[j]); if (!t.includes('=') && n && !n.startsWith('-')) sil(A[++j]); }
      else if (NEZARET[nov].test(t)) { if (!t.includes('=') && n === 'false') continue; sil(A[j]); if (n === 'true') sil(A[++j]); }
      else if (nov === 'mocha' && /^-[A-Za-z]{2,}$/.test(t) && t.includes('w')) { S[A[j]] = t.replaceAll('w', ''); deyisdi = true; } } }
  return deyisdi ? S.join('').trim() : String(skript); }
// skript anlaşılmayanda deyilən söz: belə skript heç vaxt özbaşına işə salınmır (yolYaz), yalnız istifadəçi əmri özü verəndə
export const anlasilmirMetn = (skript, nov, qovluq) => `npm test skripti anlaşılmadı: «${skript.slice(0, 120)}». Tor bu skripti özü işə salmır və ${nov} sınaqlarını ayrıca işlətmir — onları öz əmri ilə işlət. Skripti bütün addımları ilə bilərəkdən işlətmək üçün: \`tor yaz -- npm test${qovluq ? ' --prefix ' + (/^[\w./@-]+$/.test(qovluq) ? qovluq : '"' + qovluq + '"') : ''}\``;
// bir addımın sözləri → { muhit, node, arq: [sözlər] } | null (bu addım «nov» proqramını açmır)
function bas(nov, S) { const muhit = {}, node = [], oz = t => t.replace(/^(?:\.[\\/])?node_modules[\\/]\.bin[\\/]/, '') === nov || (nov === 'mocha' && t === '_mocha'); let i = 0;
  for (; i < S.length; i++) { const t = S[i].t, m = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(t); if (m) muhit[m[1]] = m[2];
    else if (t === 'cross-env' || t === 'env' || t === 'exec' || t === '--') continue;
    else if (t === 'npx') { while (/^(--no-install|--no|--yes|-y)$/.test(S[i + 1]?.t)) i++; }
    else if ((t === 'yarn' || t === 'pnpm' || t === 'npm') && (S[i + 1]?.t === 'exec' || (t !== 'npm' && oz(S[i + 1]?.t ?? '')))) continue;
    else if (t === 'c8' || t === 'nyc') { while (S[i + 1] && !oz(S[i + 1].t) && !['node', 'npx', 'cross-env'].includes(S[i + 1].t)) i++; }
    else break; }
  if (S[i]?.t === 'node') { for (i++; S[i]?.t.startsWith('-'); i++) { node.push(S[i].t); if (/^(-r|--require|--import|--loader|--env-file|--conditions|-C)$/.test(S[i].t)) node.push(S[++i]?.t ?? ''); } if (!QACAN.test(S[i]?.t ?? '') || !S[i].t.includes(nov)) return null; }
  else if (!S[i] || !(oz(S[i].t) || (QACAN.test(S[i].t) && S[i].t.includes(nov)))) return null;
  return { muhit, node, arq: S.slice(i + 1) }; }
// skript → { muhit, node, arq: saxlanan bayraqlar, pos: [{ t, q }] } | null: anlaşılmadı
export function skriptAnla(nov, s) {
  if (!s.trim()) return { muhit: {}, node: [], arq: [], pos: [] };
  const hamisi = sozler(s); if (!hamisi) return null;
  const addim = [[]]; for (const x of hamisi) { if (x.op === '&&' || x.op === '||' || x.op === ';') addim.push([]); else addim.at(-1).push(x); }
  let tapilan = null; for (const a of addim) { if (a[0]?.t === 'cd' && !tapilan) return null; const k = a.findIndex(x => x.op), b = bas(nov, k < 0 ? a : a.slice(0, k)); if (!b) continue; if (tapilan || k >= 0) return null; tapilan = b; }
  if (!tapilan) return null;
  const B = BAYRAQ[nov], arq = [], pos = []; let A = tapilan.arq;
  if (nov === 'vitest' && /^(run|watch|dev)$/.test(A[0]?.t)) A = A.slice(1); else if (nov === 'vitest' && /^(related|bench|list|typecheck|init)$/.test(A[0]?.t)) return null;
  for (let i = 0; i < A.length; i++) { const t = A[i].t;
    if (t === '--') { pos.push(...A.slice(i + 1)); break; }
    if (t.length < 2 || t[0] !== '-') { pos.push(A[i]); continue; }
    let ad, deyer;
    if (t.startsWith('--')) { const j = t.indexOf('='); ad = t.slice(2, j < 0 ? undefined : j).replace(/-(\w)/g, (_, c) => c.toUpperCase()); if (j >= 0) deyer = t.slice(j + 1); }
    else if (t.length === 2) ad = B.qisa[t[1]] ?? t[1];
    else { if ([...t.slice(1)].every(c => B.bool.has(B.qisa[c]))) { for (const c of t.slice(1)) if (!B.at.has(B.qisa[c])) arq.push('-' + c); continue; } return null; }
    const no = /^no([A-Z])/.exec(ad), kok = (no ? no[1].toLowerCase() + ad.slice(3) : ad).split('.')[0], atilir = B.at.has(kok), L = [t];
    if (deyer === undefined && !no) { const n = A[i + 1]?.t;
      if (B.val.has(kok) && !(B.bool.has(kok) && (n === undefined || n.startsWith('-')))) { if (n === undefined) return null; L.push(n); i++; deyer = n; }
      else if (n === 'true' || n === 'false') { L.push(n); i++; }
      else if (!B.bool.has(kok) && !/^(experimental|trace|inspect|expose|no[A-Z]|harmony|enable)/.test(ad) && n !== undefined && !n.startsWith('-')) return null; } // tanınmayan bayrağın dəyəridir, yoxsa sınaq faylı — bilinmir
    if (kok === 'testPathPattern' || kok === 'testPathPatterns' || (nov === 'mocha' && kok === 'spec')) { if (deyer === undefined) return null; pos.push({ t: deyer, q: true }); }
    else if (!atilir) arq.push(...L); }
  return { muhit: tapilan.muhit, node: tapilan.node, arq, pos }; }
// «npm test» → «npm run x» zənciri açılır
export function skriptAc(scripts) { let s = String(scripts?.test ?? ''); if (/no test specified/.test(s)) return ''; for (let i = 0, m; i < 3 && (m = /^(?:npm|pnpm|yarn)(?:\s+run)?\s+([\w:.-]+)$/.exec(s.trim())) && scripts?.[m[1]]; i++) s = scripts[m[1]]; return s; }
// naxış (**, *, ?, {a,b}) → RegExp
const naxisRe = g => { let o = '', q = 0; for (let i = 0; i < g.length; i++) { const c = g[i]; if (c === '*' && g[i + 1] === '*') { if (g[i + 2] === '/') { o += '(?:.*/)?'; i += 2; } else { o += '.*'; i++; } } else if (c === '*') o += '[^/]*'; else if (c === '?') o += '[^/]'; else if (c === '{') { q++; o += '(?:'; } else if (c === '}' && q) { q--; o += ')'; } else if (c === ',' && q) o += '|'; else o += c.replace(/[$()+.[\\\]^|{}]/, '\\$&'); } try { return new RegExp('^' + o + '$'); } catch { return /(?!)/; } };
const yalin = p => p.replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/$/, '');
// proqramdan soruşmadan: ada görə, skriptin göstərdiyi fayl / naxışlarla
function adaGore(nov, fayllar, pos) {
  if (!pos.length) return cerceveFayl(nov, fayllar);
  if (nov === 'mocha') { const R = pos.map(p => { const t = yalin(p); return [t, naxisRe(t)]; }); return fayllar.filter(f => js(f) && R.some(([t, r]) => f === t || r.test(f) || (f.startsWith(t + '/') && !f.slice(t.length + 1).includes('/')))); }
  return cerceveFayl(nov, fayllar).filter(f => pos.some(p => { if (nov === 'vitest') return f.includes(yalin(p)); try { return new RegExp(p).test(f); } catch { return f.includes(p); } })); }
// mocha-nın öz yükləyicisi: skriptin arqumentləri + .mocharc / package.json → sınaq faylları; konfiqdə spec varsa, o, tək faylın yanında da işləyər — onda konfiq arqumentlərə açılır
const MOCHA_SIYAHI = `const [d, a] = process.argv.slice(1), L = require(d + '/lib/cli/options'), C = require(d + '/lib/cli/collect-files'), A = JSON.parse(a), o = L.loadOptions(A.hamisi), k = L.loadOptions(A.arq), z = L.loadOptions(['--no-config', '--no-package']);
const spec = o._ && o._.length ? o._.map(String) : [].concat(o.spec || './test');
const r = C({ ignore: [].concat(o.ignore || o.exclude || []), extension: [].concat(o.extension || ['js', 'cjs', 'mjs']), file: [], recursive: o.recursive, sort: o.sort, spec });
let arq = null; if (k._ && k._.length) { arq = ['--no-config', '--no-package']; for (const [n, v] of Object.entries(k)) { if (/^(_|spec|config|package|opts|reporter|reporter-?[oO]ptions?|watch.*|[a-z]+[A-Z].*)$/.test(n) || n.length < 2 || JSON.stringify(v) === JSON.stringify(z[n])) continue; if (v === true) arq.push('--' + n); else if (v === false) arq.push('--no-' + n); else for (const x of [].concat(v)) arq.push('--' + n + '=' + (typeof x === 'object' ? JSON.stringify(x) : x)); } }
process.stdout.write('\\n@@TOR' + JSON.stringify({ F: r.files || r, arq }) + '\\n');`;
// proqramın özündən: bu skriptlə hansı faylları işlədərdi → { F: [tam yol], arq? } | null (soruşmaq alınmadı)
function sorus(nov, qovluq, bin, P, pos) {
  const env = { ...process.env, ...P.muhit, CI: '1', NO_COLOR: '1' }; delete env.NODE_TEST_CONTEXT;
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-siyahi-')), ac = a => spawnSync(process.execPath, [...P.node, ...a], { cwd: qovluq, env, encoding: 'utf8', timeout: 60_000, windowsHide: true, maxBuffer: 1 << 26 });
  try {
    if (nov === 'jest') { const r = ac([bin, ...P.arq, '--listTests', ...pos]); return r.status === 0 ? { F: r.stdout.split(/\r?\n/).filter(x => path.isAbsolute(x) && fs.existsSync(x)) } : null; }
    if (nov === 'vitest') { const c = path.join(T, 's.json'), r = ac([bin, 'list', '--filesOnly', '--json=' + c, ...P.arq, ...pos]); return r.status === 0 ? { F: JSON.parse(fs.readFileSync(c, 'utf8')).map(x => x.file) } : null; }
    const r = ac(['-e', MOCHA_SIYAHI, path.dirname(path.dirname(bin)), JSON.stringify({ hamisi: [...P.arq, ...pos], arq: P.arq })]), m = /\n@@TOR(.*)\n/.exec(r.stdout ?? ''); if (!m) return null; const x = JSON.parse(m[1]); return { F: x.F.map(f => path.resolve(qovluq, f)), arq: x.arq };
  } catch { return null; } finally { try { fs.rmSync(T, { recursive: true, force: true }); } catch {} } }
// → { bin, muhit, node, arq, pos, fayllar: [qovluğa nisbi] } | null: skript anlaşılmadı. icra: false — layihənin proqramı açılmır, siyahı ada görədir
export function cercevePlan(nov, qovluq, skript, fayllar, { icra = false } = {}) {
  const P = skriptAnla(nov, skript); if (!P) return null; const bin = cerceveYeri(qovluq, nov);
  // dırnaqsız «a/**/*.js»-i əvvəlcə sh açır (globstar-sız: ** = *); heç nəyə uyğun gəlməsə, naxış proqrama olduğu kimi çatır
  const pos = P.pos.flatMap(({ t, q }) => { if (q || process.platform === 'win32' || !t.includes('**')) return [t]; const r = naxisRe(yalin(t).replace(/\*\*/g, '*')), U = fayllar.filter(f => r.test(f)); return U.length ? U : [t]; });
  const S = icra && bin ? sorus(nov, qovluq, bin, P, pos) : null, esl = f => { try { return fs.realpathSync.native(f); } catch { return f; } }, kok = esl(qovluq);
  const L = S?.F.length ? S.F.map(f => path.relative(kok, esl(f)).replace(/\\/g, '/')).filter(f => f && !f.startsWith('../') && !path.isAbsolute(f) && !/(^|\/)node_modules\//.test(f)) : adaGore(nov, fayllar, pos);
  return { bin, muhit: P.muhit, node: P.node, arq: S?.arq ?? P.arq, pos, fayllar: [...new Set(L)].sort() }; }
// «-» ilə başlayan fayl adı bayraq sayılmasın
export const faylArq = f => f.startsWith('-') ? './' + f : f;
