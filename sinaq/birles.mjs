// `birles`: ayrı-ayrı keçən iki budağın birlikdə pozulması tutulur, layihəyə və git anbarına heç nə yazılmır.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { adYaxsi } from '../lib/emr-birles.mjs';
const N = path.resolve(import.meta.dirname, '..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-birles-')), K = path.join(D, 'is'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 900)}`); } };
const M = path.join(D, 'temp'); fs.mkdirSync(M); const env = { ...process.env, TOR_DIL: 'az', TOR_EV: path.join(D, 'ev'), TMP: M, TEMP: M, TMPDIR: M }, git = (...x) => { const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'core.autocrlf=false', ...x], { cwd: K, encoding: 'utf8' }); if (r.status) throw new Error(x.join(' ') + ': ' + r.stderr); return r.stdout.trim(); };
const tor = (...x) => { const r = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), ...x], { cwd: K, encoding: 'utf8', env }); return { k: r.status, m: r.stdout + r.stderr }; };
const yaz = (f, m) => { fs.mkdirSync(path.dirname(path.join(K, f)), { recursive: true }); fs.writeFileSync(path.join(K, f), m); }, deyis = (f, a, b) => { const s = fs.readFileSync(path.join(K, f), 'utf8'); if (!s.includes(a)) throw new Error('nümunə dəyişib: ' + f); yaz(f, s.replace(a, b)); };
const budaq = (ad, ne, esas = 'esas') => { git('switch', '-q', esas); git('switch', '-qc', ad); ne(); git('add', '-A'); git('commit', '-qm', ad); git('switch', '-q', 'esas'); };
// obyektlərin siyahısı və işçi fayllar: əmrdən əvvəl və sonra eyni olmalıdır
const hal = () => JSON.stringify([git('status', '--porcelain'), git('for-each-ref'), git('count-objects', '-v'), git('ls-files', '-s')]);
try {
  fs.cpSync(path.join(N, 'numune'), K, { recursive: true }); tor('qos', '.'); git('init', '-q', '-b', 'esas'); git('add', '-A'); git('commit', '-qm', 'esas');
  budaq('metn', () => deyis('src/siyahi.js', 'kim, cem: cem(),', 'kim, cem: String(cem()),')); budaq('elave', () => deyis('src/bildiris.js', 'vaxt(plan.cem)', 'vaxt(plan.cem + (plan.elaveDeqiqe ?? 0))')); budaq('reqem', () => deyis('src/siyahi.js', 'kim, cem: cem(),', 'kim, cem: Number(cem()),'));
  const evvel = hal(); let r = tor('birles', 'metn', 'elave'); de(r.k === 1 && /birinci budaq 6, ikinci budaq 6, birlikdə 6/.test(r.m) && /BİRLİKDƏ POZULUR: 1 sınaq/.test(r.m), 'ayrı-ayrı keçir, birlikdə pozulur', r.m); de(hal() === evvel, 'layihə və git anbarı dəyişmir', hal());
  r = tor('birles', 'reqem', 'elave'); de(r.k === 0 && /Birlikdə də hamısı keçdi/.test(r.m), 'zərərsiz birləşmə keçir', r.m); r = tor('birles', 'metn', 'reqem'); de(r.k === 1 && /TOQQUŞMA: 1 fayl/.test(r.m) && r.m.includes('src/siyahi.js'), 'mətn toqquşması', r.m);
  r = tor('birles', 'metn'); de(r.k === 0 && /içindədir/.test(r.m), 'ikinci ad verilməyəndə — indiki hal', r.m); r = tor('birles', 'yoxdur'); de(r.k === 1 && /Belə budaq yoxdur: «yoxdur»/.test(r.m), 'olmayan budaq', r.m); r = tor('birles', '--output=x', 'metn'); de(r.k === 1 && !fs.existsSync(path.join(K, 'x')), 'açar budaq adı kimi keçmir', r.m); de(tor('birles').k === 1, 'adsız');
  const j = JSON.parse(tor('birles', 'metn', 'elave', '--json').m); de(j.hal === 'pozulur' && j.dusen.length === 1 && j.kod === 1, '--json', JSON.stringify(j));
  // sınağın görmədiyi qırıq: biri funksiyanın adını dəyişir, o biri köhnə adla yeni çağırış yazır
  budaq('ad', () => { for (const f of fs.readdirSync(path.join(K, 'src'))) { const m = fs.readFileSync(path.join(K, 'src', f), 'utf8'); yaz('src/' + f, m.replace(/\bvaxt\b(?!\.js)/g, 'vaxtYaz')); } for (const f of fs.readdirSync(path.join(K, 'ekran')).filter(x => x.endsWith('.js'))) { const m = fs.readFileSync(path.join(K, 'ekran', f), 'utf8'); yaz('ekran/' + f, m.replace(/\bvaxt\b(?!\.js)/g, 'vaxtYaz')); } }); budaq('cagiris', () => yaz('src/yeni.js', "import { vaxt } from './vaxt.js';\nexport const saatYaz = d => vaxt(d) + '!';\n"));
  r = tor('birles', 'ad', 'cagiris'); de(r.k === 2 && /birlikdə əlaqə qırılır/.test(r.m) && r.m.includes('src/yeni.js'), 'sınaqsız qırıq əlaqə tutulur', r.m);
  // budağın özündə düşən və budaqda silinən sınaq birləşmənin günahı deyil
  budaq('xarab', () => yaz('sinaq/xarab.test.js', "import t from 'node:test';\nt('həmişə düşür', () => { throw new Error('x'); });\n")); r = tor('birles', 'xarab', 'elave'); de(r.k === 3 && /özündə də düşən sınaq: 1/.test(r.m) && !/POZULUR/.test(r.m), 'əvvəldən düşən sınaq', r.m);
  budaq('sil', () => fs.rmSync(path.join(K, 'sinaq/hesabat.test.js'))); r = tor('birles', 'sil', 'elave'); de(r.k === 0, 'silinən sınaq itmiş sayılmır', r.m);
  // içindən heç bir sınaq qeydə alınmayan fayl «hamısı keçdi» sayılmır
  budaq('bos', () => yaz('sinaq/bos.test.js', "import t from 'node:test';\nif (process.env.HEC_VAXT) t('x', () => {});\n")); r = tor('birles', 'bos', 'elave'); de(r.k === 3 && /nəticə natamamdır/.test(r.m), 'sınaq qeydə almayan fayl: nəticə natamamdır', r.k + ' ' + r.m);
  // git ayarındakı süzgəc və qarmaq işə düşmür
  const iz = path.join(D, 'isledi').replace(/\\/g, '/'); budaq('suzgec', () => { yaz('.gitattributes', '*.js filter=pis diff=pis merge=pis\n'); yaz('qeyd.js', '// a\n'); }); git('config', 'filter.pis.smudge', `touch "${iz}"`); git('config', 'diff.pis.textconv', `touch "${iz}"`); git('config', 'diff.pis.command', `touch "${iz}"`); r = tor('birles', 'suzgec', 'elave'); de(r.k === 0 && !fs.existsSync(iz), 'süzgəc və diff əmri işə düşmür', r.m); git('config', '--remove-section', 'filter.pis'); git('config', '--remove-section', 'diff.pis');
  // git-in qəbul etdiyi hər ad qəbul olunur
  for (const ad of ['feature/#12', 'fix(ui)', 'a=b', 'v1.0,rc', 'x$y']) { git('branch', ad, 'reqem'); r = tor('birles', ad, 'elave'); de(r.k === 0 && /Birlikdə də hamısı keçdi/.test(r.m), 'budaq adı: ' + ad, r.m); }
  // yazılmamış dəyişiklik müqayisəyə girmir və bu deyilir; çıxış kodu dəyişmir, süzgəc işə düşmür
  r = tor('birles', 'reqem', 'elave'); de(!/daxil deyil/.test(r.m), 'təmiz qovluqda xəbərdarlıq yoxdur', r.m);
  de(JSON.parse(tor('birles', 'reqem', 'elave', '--json').m).yazilmamis === false, '--json: təmiz');
  yaz('.git/info/attributes', '*.js filter=pis\n'); git('config', 'filter.pis.clean', `touch "${iz}"`); git('config', 'filter.pis.required', 'true'); const kohne = new Date(Date.now() - 3600_000); fs.utimesSync(path.join(K, 'src/siyahi.js'), kohne, kohne);
  yaz('yeni-fayl.txt', 'x'); r = tor('birles', 'reqem', 'elave'); de(r.k === 0 && /Commit edilməmiş dəyişikliklər müqayisəyə daxil deyil/.test(r.m) && !fs.existsSync(iz), 'yazılmamış dəyişiklik deyilir', r.m);
  r = tor('birles', 'metn', '--json'); de(r.k === 0 && JSON.parse(r.m).yazilmamis === true, '--json: yazilmamis', r.m); fs.rmSync(path.join(K, 'yeni-fayl.txt')); fs.rmSync(path.join(K, '.git/info/attributes')); git('config', '--remove-section', 'filter.pis');
  // işçi sahə paketləri: nüsxədə paketin adı birləşmiş kodu açır, layihədəkini yox
  {
    const P = path.join(D, 'sahe'), g = (...x) => { const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'core.autocrlf=false', ...x], { cwd: P, encoding: 'utf8' }); if (r.status) throw new Error(x.join(' ') + ': ' + r.stderr); }, y = (f, m) => { fs.mkdirSync(path.dirname(path.join(P, f)), { recursive: true }); fs.writeFileSync(path.join(P, f), m); };
    const t = (ad, ne) => `import t from 'node:test'; import a from 'node:assert'; import { q } from '${ad}'; import { x } from 'xarici'; t('${ne}', () => { a.equal(q(), 10); a.equal(x, 1); });\n`, bag = (h, l) => { fs.mkdirSync(path.dirname(path.join(P, l)), { recursive: true }); fs.symlinkSync(path.join(P, h), path.join(P, l), 'junction'); };
    y('package.json', '{"type":"module","workspaces":["packages/*"]}'); y('.gitignore', 'node_modules\n');
    for (const [k, ad] of [['lib', '@w/lib'], ['duz', 'duz'], ['ic', 'ic']]) { y(`packages/${k}/package.json`, `{"name":"${ad}","type":"module","exports":"./index.js"}`); y(`packages/${k}/index.js`, 'export const q = () => 10;\n'); }
    y('packages/app/package.json', '{"name":"app","type":"module"}'); y('node_modules/xarici/package.json', '{"name":"xarici","type":"module","exports":"./index.js"}'); y('node_modules/xarici/index.js', 'export const x = 1;\n');
    bag('packages/lib', 'node_modules/@w/lib'); bag('packages/duz', 'node_modules/duz'); bag('packages/ic', 'packages/app/node_modules/ic');
    spawnSync(process.execPath, [path.join(N, 'tor.mjs'), 'qos', '.'], { cwd: P, env });
    g('init', '-q', '-b', 'esas'); g('add', '-A'); g('commit', '-qm', 'esas');
    for (const [k, ad, f] of [['lib', '@w/lib', 'sinaq/a.test.js'], ['duz', 'duz', 'sinaq/b.test.js'], ['ic', 'ic', 'packages/app/sinaq/c.test.js']]) {
      g('switch', '-qc', 'kod-' + k, 'esas'); y(`packages/${k}/index.js`, 'export const q = () => 1000;\n'); g('commit', '-qam', 'kod'); g('switch', '-qc', 'sinaq-' + k, 'esas'); y(f, t(ad, k)); g('add', '-A'); g('commit', '-qm', 'sinaq'); g('switch', '-q', 'esas');
      const c = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), 'birles', 'kod-' + k, 'sinaq-' + k], { cwd: P, encoding: 'utf8', env }); de(c.status === 1 && /BİRLİKDƏ POZULUR: 1 sınaq/.test(c.stdout), 'işçi sahə paketi: ' + ad, c.stdout + c.stderr);
    }
    de(['node_modules/xarici/index.js', 'node_modules/@w/lib/index.js', 'node_modules/duz/index.js', 'packages/app/node_modules/ic/index.js'].every(f => fs.existsSync(path.join(P, f))), 'nüsxə silinəndə əsl paketlər qalır');
  }
  de(!fs.readdirSync(M).some(f => f.startsWith('tor-imtahan-')), 'müvəqqəti qovluq qalmır', fs.readdirSync(M));
  for (const [f, x] of [['src/a.js', 1], ['../a', 0], ['a/../b', 0], ['a//b', 0], ['/a', 0], ['C:/a', 0], ['a\\b', 0], ['.git/config', 0], ['a/.GIT/x', 0], ['con.txt', 0], ['a./b', 0], ['a\nb', 0], ['şəkil ə.js', 1]]) de(adYaxsi(f) === !!x, 'fayl adı: ' + JSON.stringify(f));
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
