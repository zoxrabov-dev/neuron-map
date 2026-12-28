// Bütün dəyişiklikləri bir-bir esas-ın müvəqqəti nüsxəsinə qoyur, testləri işlədir
// və düşən halları cavab.json-dakı "dusen" ilə tutuşdurur.
//   nice -n 19 node yoxla.mjs           hamısı
//   nice -n 19 node yoxla.mjs 03 14     yalnız bunlar
//   nice -n 19 node yoxla.mjs --yaz     "dusen" siyahısını əsl qaçışdan cavab.json-a yazır
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ME = fileURLToPath(import.meta.url);
const ROOT = path.dirname(ME);
const BASE = path.join(ROOT, 'esas');
const CHANGES = path.join(ROOT, 'deyisiklik');
const ANSWERS = path.join(ROOT, 'cavab.json');
const LIMIT = 20000;

// --- test axını: bu fayl həm də --test-reporter kimi yüklənir
export default async function* reporter(source) {
  const open = [];
  const tests = [];
  for await (const { type, data } of source) {
    if (type === 'test:start') {
      open.length = data.nesting;
      open[data.nesting] = data.name;
    }
    if (type !== 'test:pass' && type !== 'test:fail') continue;
    const cause = data.details?.error?.failureType;
    if (data.details?.type === 'suite' && (type === 'test:pass' || cause === 'subtestsFailed')) continue;
    const file = data.file ? path.relative(process.cwd(), data.file).split(path.sep).join('/') : '?';
    const names = open.slice(0, data.nesting).concat(data.name);
    tests.push({ name: [file, ...names].join(' › '), ok: type === 'test:pass' });
  }
  yield JSON.stringify(tests);
}

function tempRoot() {
  const root = process.env.YOXLA_TEMP || path.join(os.tmpdir(), 'kassa-yoxla');
  fs.mkdirSync(root, { recursive: true });
  return root;
}

function runTests(id, folder) {
  const work = fs.mkdtempSync(path.join(tempRoot(), 'qacis-' + id + '-'));
  const tree = path.join(work, 'esas');
  const out = path.join(work, 'netice.json');
  const temp = path.join(work, 'temp');
  try {
    fs.mkdirSync(temp);
    fs.cpSync(BASE, tree, { recursive: true });
    if (folder) fs.cpSync(folder, tree, { recursive: true, force: true });
    const started = Date.now();
    const run = spawnSync(process.execPath, [
      '--test', '--test-isolation=none',
      '--test-reporter=' + pathToFileURL(ME).href,
      '--test-reporter-destination=' + out,
      'test/*.test.js'
    ], {
      cwd: tree,
      timeout: LIMIT,
      encoding: 'utf8',
      windowsHide: true,
      env: { ...process.env, TEMP: temp, TMP: temp, TMPDIR: temp }
    });
    const ms = Date.now() - started;
    const text = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
    if (!text) throw new Error('testlər işləmədi: ' + (run.error?.message || (run.stderr || run.stdout || '').slice(-600)));
    const tests = JSON.parse(text);
    const failed = tests.filter(t => !t.ok).map(t => t.name).sort();
    if (!failed.length && run.status !== 0) throw new Error('hal düşmədi, amma çıxış kodu ' + run.status + '\n' + (run.stderr || '').slice(-600));
    return { total: tests.length, failed, ms };
  } finally {
    fs.rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
}

function filesIn(folder) {
  return fs.readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter(e => e.isFile())
    .map(e => path.relative(folder, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
    .sort();
}

// "fayl#Ad.metod" yerinin faylda həqiqətən olması
function hasPlace(place, read) {
  const [file, name] = place.split('#');
  const text = read(file);
  if (text === null) return false;
  return !name || name.split('.').every(part => new RegExp('(^|[^\\w$])' + part + '($|[^\\w$])').test(text));
}

function checkAnswer(a, folder) {
  const bad = [];
  const changed = filesIn(folder);
  const read = root => file => {
    const p = path.join(root, file);
    return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
  };
  const places = new Set(a.yer.map(p => p.split('#')[0]));
  changed.filter(f => !places.has(f)).forEach(f => bad.push('yer-də yoxdur: ' + f));
  a.yer.filter(p => !hasPlace(p, read(BASE))).forEach(p => bad.push('yer esas-da tapılmadı: ' + p));
  a.pozulan_yer.forEach(p => {
    if (!hasPlace(p, read(BASE))) bad.push('esas-da tapılmadı: ' + p);
    if (a.yer.includes(p)) bad.push('həm dəyişir, həm pozulan: ' + p);
  });
  changed.forEach(f => {
    const before = read(BASE)(f);
    if (before !== null && before === read(folder)(f)) bad.push('fayl dəyişməyib: ' + f);
  });
  if (a.nov === 'temiz' ? a.dusen.length || a.pozulan_yer.length : !a.dusen.length) bad.push('növ ilə düşən hallar uyğun deyil');
  if (a.nov === 'uzaq' && !a.pozulan_yer.length) bad.push('pozulan yer yazılmayıb');
  return bad;
}

function main() {
  os.setPriority(os.constants.priority.PRIORITY_LOW);
  const args = process.argv.slice(2);
  const write = args.includes('--yaz');
  const only = args.filter(a => /^\d+$/.test(a));
  const answers = JSON.parse(fs.readFileSync(ANSWERS, 'utf8'));
  const folders = Object.fromEntries(fs.readdirSync(CHANGES).map(n => [n.split('-')[0], path.join(CHANGES, n)]));
  let problems = 0;
  let spent = 0;

  const say = (ok, line, details = []) => {
    if (!ok) problems += 1;
    console.log((ok ? 'DÜZ    ' : 'SƏHV   ') + line);
    details.forEach(d => console.log('         ' + d));
  };

  const base = runTests('esas', null);
  spent += base.ms;
  say(!base.failed.length && base.total >= 70, `esas: ${base.total} hal, düşən ${base.failed.length}, ${base.ms} ms`, base.failed);

  for (const a of answers) {
    if (only.length && !only.includes(a.id)) continue;
    if (!folders[a.id]) { say(false, a.id + ' qovluğu yoxdur'); continue; }
    try {
      const run = runTests(a.id, folders[a.id]);
      spent += run.ms;
      if (write) a.dusen = run.failed;
      const want = new Set(a.dusen);
      const got = new Set(run.failed);
      const details = checkAnswer(a, folders[a.id])
        .concat(run.failed.filter(n => !want.has(n)).map(n => 'gözlənilmədən düşdü: ' + n))
        .concat(a.dusen.filter(n => !got.has(n)).map(n => 'düşməli idi, düşmədi: ' + n));
      if (run.total !== base.total) details.push(`hal sayı ${run.total}, esas-da ${base.total}`);
      say(!details.length, `${path.basename(folders[a.id])} [${a.nov}${a.gizli ? ', gizli' : ''}] düşən ${run.failed.length}, ${run.ms} ms`, details);
    } catch (err) {
      say(false, a.id + ': ' + err.message);
    }
  }

  if (!only.length) {
    const count = nov => answers.filter(a => a.nov === nov).length;
    const hidden = answers.filter(a => a.nov === 'uzaq' && a.gizli).length;
    const ids = Object.keys(folders).sort().join();
    say(ids === answers.map(a => a.id).sort().join(), `qovluqlar və cavab.json: ${answers.length} dəyişiklik`);
    say(count('uzaq') === 14 && count('yaxin') === 5 && count('temiz') === 7 && hidden >= 8,
      `uzaq ${count('uzaq')} (gizli ${hidden}), yaxın ${count('yaxin')}, təmiz ${count('temiz')}`);
  }
  if (write) fs.writeFileSync(ANSWERS, JSON.stringify(answers, null, 2) + '\n');
  console.log(`\nCəmi ${(spent / 1000).toFixed(1)} s test. ${problems ? problems + ' uyğunsuzluq' : 'Hamısı uyğundur.'}`);
  process.exitCode = problems ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === ME) main();
