// sinaq-watch: nəzarət (watch) bayraqlı «test» skripti sözbəsöz işlədilmir (heç vaxt bitməzdi); əlavə addımlar isə yenə işləyir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const TOR = fileURLToPath(new URL('../../tor.mjs', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-'));
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['NODE_TEST_CONTEXT', 'NODE_OPTIONS']) delete env[k];
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-900))); };
let P; const yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); }, var_ = f => fs.existsSync(path.join(P, f));
const tor = (...a) => { const r = spawnSync(process.execPath, [TOR, ...a], { cwd: P, env, encoding: 'utf8', timeout: 90_000, windowsHide: true }); return { kod: r.status, m: r.stdout + r.stderr }; };
const SRC = 'export const topla = (a, b) => a + b;\n', SINAQ = "import test from 'node:test'; import assert from 'node:assert';\nimport { topla } from '../src/a.mjs';\ntest('toplama', () => { assert.equal(topla(1, 2), 3); });\n";
const qur = (ad, pj) => { P = path.join(D, ad); fs.mkdirSync(P); yaz('package.json', JSON.stringify({ name: ad, type: 'module', ...pj })); yaz('src/a.mjs', SRC); yaz('test/a.test.mjs', SINAQ); };
import { nezaretsiz } from '../../lib/cerceve.mjs';
try {
  for (const [a, b] of [['jest --watchAll', 'jest'], ['jest --watch=true --ci', 'jest --ci'], ['vitest --watch', 'vitest'], ['vitest watch', 'vitest run'], ['mocha -w', 'mocha'], ['mocha --watch --watch-files src', 'mocha'], ['node --test --watch', 'node --test'], ['node --watch --test', 'node --test'], ['tsc && npx jest --watch', 'tsc && npx jest']]) de(nezaretsiz(a) === b, 'atılır: ' + a, nezaretsiz(a));
  for (const s of ['jest -w 2', 'jest --watchAll=false', 'jest --watch false', 'tsc --watch && jest', 'node --watch server.js', 'jest -t "x --watch"', 'jest --watchman=false']) de(nezaretsiz(s) === s, 'toxunulmur: ' + s, nezaretsiz(s));
  qur('sade', { scripts: { test: 'node --test --watch' } }); tor('qos', '.');
  let r = tor('yaz', '--vaxt=30'); de(r.kod === 0 && /yol yazıldı: [1-9]/.test(r.m), 'iz bitir', r.m);
  yaz('src/a.mjs', 'export const topla = (a, b) => b + a;\n'); r = tor('yoxla', '--hamisi', '--vaxt=30'); de(r.kod === 0, 'qəbul olunur', r.m);
  yaz('src/a.mjs', 'export const topla = (a, b) => a - b;\n'); r = tor('yoxla', '--hamisi', '--vaxt=30'); de(r.kod === 1, 'qırıq yenə tutulur', r.m);
  // əlavə addım: pre və «npm run» zənciri ilə birlikdə işləyir, düşəndə qəbul yoxdur
  qur('elave', { scripts: { pretest: 'node on.mjs', test: 'npm run vahid', vahid: 'node --test --watch && node son.mjs' } }); yaz('on.mjs', "import fs from 'node:fs'; fs.writeFileSync('../ON', 'x');\n"); yaz('son.mjs', "import fs from 'node:fs'; fs.writeFileSync('../SON', 'x'); if (fs.existsSync('DUSSUN')) process.exit(1);\n"); tor('qos', '.');
  r = tor('yoxla', '--hamisi', '--vaxt=30'); de(r.kod === 0 && var_('../ON') && var_('../SON'), 'əlavə addımlar işləyir', r.m);
  yaz('DUSSUN', 'x'); yaz('src/a.mjs', 'export const topla = (a, b) => b + a;\n'); r = tor('yoxla', '--hamisi', '--vaxt=30'); de(r.kod === 1 && /tam sınaq əmri keçmədi/.test(r.m), 'əlavə addım düşəndə tutulur', r.m);
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
