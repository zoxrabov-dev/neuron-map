// Hər dəyişikliyi esas-ın müvəqqəti nüsxəsinə qoyub testləri işlədir, düşənləri cavab.json ilə tutuşdurur.
//   node yoxla.mjs          bütün dəyişikliklər
//   node yoxla.mjs 03 17    yalnız bunlar
//   node yoxla.mjs --yaz    ölçülən siyahını cavab.json-a yazır
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const ROOT = import.meta.dirname;
const TEMP = join(ROOT, "_yoxla");
const ANSWER = join(ROOT, "cavab.json");
const args = process.argv.slice(2);
const write = args.includes("--yaz");
const only = args.filter((arg) => /^\d+$/.test(arg));

const env = { ...process.env, PYTHONDONTWRITEBYTECODE: "1", TEMP: join(TEMP, "tmp"), TMP: join(TEMP, "tmp"), TMPDIR: join(TEMP, "tmp") };
delete env.NODE_TEST_CONTEXT;

function run(command, params, cwd) {
  const done = spawnSync(command, params, { cwd, env, encoding: "utf8", timeout: 60000 });
  if (done.error) throw done.error;
  return done.stdout + done.stderr;
}

function python(cwd) {
  const out = run("python", ["-X", "utf8", "-m", "unittest", "discover", "-s", "tests/server"], cwd);
  const total = Number(out.match(/^Ran (\d+) tests?/m)?.[1] ?? 0);
  const failed = [...out.matchAll(/^(?:FAIL|ERROR): \S+ \(([\w.]+)\)/gm)].map((m) => m[1]);
  return { total, failed };
}

function web(cwd) {
  const out = run("node", ["--test", "--test-isolation=none", "--test-reporter=tap", "tests/web/*.test.mjs"], cwd);
  const total = Number(out.match(/^# tests (\d+)/m)?.[1] ?? 0);
  const failed = [...out.matchAll(/^not ok \d+ - (.+)\r?\n[\s\S]*?location: '(.+?):\d+:\d+'/gm)]
    .map((m) => `${basename(m[2].replaceAll("\\\\", "/"))} › ${m[1].trim()}`);
  return { total, failed };
}

function measure(folder) {
  rmSync(TEMP, { recursive: true, force: true });
  mkdirSync(env.TEMP, { recursive: true });
  const copy = join(TEMP, "esas");
  cpSync(join(ROOT, "esas"), copy, { recursive: true });
  if (folder) cpSync(join(ROOT, "deyisiklik", folder), copy, { recursive: true });
  const parts = [python(copy), web(copy)];
  return {
    total: parts[0].total + parts[1].total,
    failed: [...new Set(parts.flatMap((part) => part.failed))].sort(),
  };
}

const answers = JSON.parse(readFileSync(ANSWER, "utf8"));
const folders = readdirSync(join(ROOT, "deyisiklik")).sort();
let wrong = 0;

try {
  const base = measure(null);
  console.log(`esas: ${base.total} test, düşən ${base.failed.length}`);
  if (base.failed.length) wrong += 1;

  for (const answer of answers) {
    if (only.length && !only.includes(answer.id)) continue;
    const folder = folders.find((name) => name.startsWith(answer.id + "-"));
    const { total, failed } = measure(folder);
    if (write) answer.dusen = failed;
    const same = JSON.stringify(failed) === JSON.stringify([...answer.dusen].sort());
    const kind = (answer.nov === "temiz") === (failed.length === 0);
    const full = total === base.total;
    const ok = same && kind && full;
    if (!ok) wrong += 1;
    console.log(`${ok ? "düz  " : "SƏHV "} ${folder} [${answer.nov}] düşən ${failed.length}${full ? "" : `, test sayı ${total}`}`);
    if (!ok || args.includes("--ad")) for (const name of failed) console.log("        " + name);
  }
} finally {
  rmSync(TEMP, { recursive: true, force: true });
}

if (write) writeFileSync(ANSWER, JSON.stringify(answers, null, 2) + "\n");
console.log(wrong ? `uyğun gəlməyən: ${wrong}` : "hamısı uyğundur");
process.exitCode = wrong ? 1 : 0;
