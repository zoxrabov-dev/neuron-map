// sinaq-blind: anlaşılmayan «test» skripti (içində yerləşdirmə addımı ola bilər) iz / yoxlama tərəfindən heç vaxt işə salınmır; yalnız «yaz -- <əmr>» ilə bilərəkdən
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const TOR = fileURLToPath(new URL('../../tor.mjs', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-'));
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['NODE_TEST_CONTEXT', 'NODE_OPTIONS']) delete env[k];
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-900))); };
let P; const yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); }, var_ = f => fs.existsSync(path.join(P, f));
const tor = (...a) => { const r = spawnSync(process.execPath, [TOR, ...a], { cwd: P, env, encoding: 'utf8', timeout: 90_000, windowsHide: true }); return { kod: r.status, m: r.stdout + r.stderr }; };
const SRC = 'export const topla = (a, b) => a + b;\n', SINAQ = "import test from 'node:test'; import assert from 'node:assert';\nimport { topla } from '../src/a.mjs';\ntest('toplama', () => { assert.equal(topla(1, 2), 3); });\n";
const qur = (ad, pj) => { P = path.join(D, ad); fs.mkdirSync(P); yaz('package.json', JSON.stringify({ name: ad, type: 'module', ...pj })); yaz('src/a.mjs', SRC); yaz('test/a.test.mjs', SINAQ); };
const DEP = "import fs from 'node:fs'; fs.writeFileSync('DEPLOYED', 'x');\n";
try {
  qur('kok', { scripts: { test: 'mocha $MOCHA_ARGS && node deploy.mjs' } }); yaz('deploy.mjs', DEP); tor('qos', '.');
  let r = tor('yaz'); de(!var_('DEPLOYED') && /skripti anlaşılmadı/.test(r.m) && /özü işə salmır/.test(r.m) && r.m.includes('`tor yaz -- npm test`'), 'iz skripti işə salmır və necə salmağı deyir', r.m);
  r = tor('qos', '.', '--tam'); de(!var_('DEPLOYED'), 'qos --tam işə salmır', r.m);
  yaz('src/a.mjs', 'export const topla = (a, b) => b + a;\n'); r = tor('yoxla'); de(!var_('DEPLOYED'), 'yoxla işə salmır', r.m); r = tor('yoxla', '--hamisi'); de(!var_('DEPLOYED') && r.kod === 3, 'yoxla --hamisi işə salmır, qəbul da etmir', r.m);
  for (const [dil, soz] of [['en', /never runs this script on its own.*`tor trace -- npm test`/], ['ru', /этот скрипт не запускает.*`tor trace -- npm test`/]]) { r = tor('yaz', '--lang=' + dil); const s = r.m.split('\n').find(l => /npm test/.test(l)) ?? ''; de(soz.test(s) && !/[əğışçöü]/i.test(s.replace(/«[^»]*»|"[^"]*"/g, '')), 'mesaj: ' + dil, r.m); }
  // əksi: istifadəçi əmri özü verəndə hamısı işləyir
  r = tor('yaz', '--', process.execPath, 'deploy.mjs'); de(var_('DEPLOYED'), '«yaz -- <əmr>» bilərəkdən işə salır', r.m);
  // alt paketin anlaşılmayan skripti də (yoxlamanın ikinci keçidi daxil) işə salınmır; kökün anlaşılan sınağı izlənir
  qur('alt', { scripts: { test: 'node --test' } }); yaz('p/package.json', JSON.stringify({ name: 'p', scripts: { test: 'mocha $X && node deploy.mjs' } })); yaz('p/deploy.mjs', DEP); tor('qos', '.');
  r = tor('yaz'); de(!var_('p/DEPLOYED') && /tor yaz -- npm test --prefix p`/.test(r.m) && /yol yazıldı: [1-9]/.test(r.m), 'alt paket: deyilir, işə salınmır, kök izlənir', r.m);
  r = tor('yoxla', '--hamisi'); de(!var_('p/DEPLOYED') && r.kod === 3, 'alt paket: yoxla --hamisi işə salmır', r.m);
  for (const [dil, soz] of [['en', /never runs this script on its own.*`tor trace -- npm test --prefix p`/], ['ru', /этот скрипт не запускает.*`tor trace -- npm test --prefix p`/]]) { r = tor('yaz', '--lang=' + dil); de(soz.test(r.m), 'alt paket mesajı: ' + dil, r.m); }
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
