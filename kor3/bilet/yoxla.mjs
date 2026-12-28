// Hər dəyişikliyi esas-ın müvəqqəti nüsxəsinə qoyur, testləri işlədir və cavab.json ilə tutuşdurur.
//   nice -n 19 node yoxla.mjs            hamısı
//   nice -n 19 node yoxla.mjs 05 24      yalnız seçilənlər
//   nice -n 19 node yoxla.mjs --yaz      "dusen" sahəsini əsl qaçışdan yazır
// Müvəqqəti yer YOXLA_TMP ilə dəyişir.
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { constants, setPriority, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const BASE = join(ROOT, 'esas');
const CHANGES = join(ROOT, 'deyisiklik');
const ANSWERS = join(ROOT, 'cavab.json');
const REPORTER = pathToFileURL(join(ROOT, 'hesabatci.mjs')).href;

const args = process.argv.slice(2);
const write = args.includes('--yaz');
const only = args.filter((arg) => !arg.startsWith('--'));

setPriority(constants.priority.PRIORITY_LOW);
const parent = process.env.YOXLA_TMP ?? tmpdir();
mkdirSync(parent, { recursive: true });
const copy = mkdtempSync(join(parent, 'bilet-yoxla-'));

function runTests() {
  const started = Date.now();
  const { stdout, stderr } = spawnSync(
    process.execPath,
    ['--test', '--test-isolation=none', `--test-reporter=${REPORTER}`, 'test/*.test.ts'],
    { cwd: copy, encoding: 'utf8', timeout: 20_000, maxBuffer: 1 << 26 },
  );
  const results = stdout.split('\n').filter((line) => line.startsWith('{')).map((line) => JSON.parse(line));
  return {
    total: results.length,
    failed: results.filter((item) => !item.ok).map((item) => item.name).sort(),
    ms: Date.now() - started,
    stderr,
  };
}

function filesOf(dir, prefix = '') {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesOf(path, `${prefix}${name}/`) : [`${prefix}${name}`];
  });
}

const problems = [];
const complain = (id, text) => problems.push(`${id}: ${text}`);

try {
  cpSync(BASE, copy, { recursive: true });
  const base = runTests();
  console.log(`esas: ${base.total} test, düşən ${base.failed.length}, ${base.ms} ms`);
  if (base.total < 70 || base.failed.length > 0) complain('esas', `dəst təmiz deyil\n${base.failed.join('\n')}\n${base.stderr}`);

  const answers = JSON.parse(readFileSync(ANSWERS, 'utf8'));
  const folders = readdirSync(CHANGES).sort();
  if (folders.length !== answers.length) complain('cavab', `${folders.length} qovluq, ${answers.length} cavab`);

  for (const folder of folders) {
    const id = folder.slice(0, 2);
    if (only.length > 0 && !only.includes(id)) continue;
    const answer = answers.find((item) => item.id === id);
    if (!answer) {
      complain(id, 'cavab yoxdur');
      continue;
    }
    const files = filesOf(join(CHANGES, folder));
    for (const file of files) {
      const same = existsSync(join(BASE, file)) && readFileSync(join(BASE, file)).equals(readFileSync(join(CHANGES, folder, file)));
      if (same) complain(id, `${file} dəyişməyib`);
      mkdirSync(dirname(join(copy, file)), { recursive: true });
      copyFileSync(join(CHANGES, folder, file), join(copy, file));
    }
    const { total, failed, ms, stderr } = runTests();
    for (const file of files) {
      if (existsSync(join(BASE, file))) copyFileSync(join(BASE, file), join(copy, file));
      else rmSync(join(copy, file));
    }

    if (write) answer.dusen = failed;
    if (total !== base.total) complain(id, `${total}/${base.total} test işlədi\n${stderr}`);
    if (JSON.stringify([...answer.dusen].sort()) !== JSON.stringify(failed)) {
      complain(id, `düşənlər fərqlidir\n  cavabda: ${answer.dusen.join(' | ')}\n  əslində: ${failed.join(' | ')}`);
    }
    if ((answer.nov === 'temiz') !== (failed.length === 0)) complain(id, `${answer.nov}, amma ${failed.length} test düşür`);
    const places = new Set(answer.yer.map((place) => place.split('#')[0]));
    for (const file of files) if (!places.has(file)) complain(id, `${file} "yer"də yoxdur`);
    for (const file of places) if (!files.includes(file)) complain(id, `${file} qovluqda yoxdur`);
    for (const place of answer.pozulan_yer) {
      if (!existsSync(join(BASE, place.split('#')[0]))) complain(id, `${place} esas-da yoxdur`);
    }
    console.log(`${folder.padEnd(28)} ${answer.nov.padEnd(6)} düşən ${String(failed.length).padStart(2)}  ${ms} ms`);
  }
  if (write) writeFileSync(ANSWERS, `${JSON.stringify(answers, null, 2)}\n`);
} finally {
  rmSync(copy, { recursive: true, force: true });
}

console.log(problems.length === 0 ? 'Hamısı cavab.json ilə tutur.' : `\nUYĞUNSUZLUQ:\n${problems.join('\n')}`);
process.exitCode = problems.length === 0 ? 0 : 1;
