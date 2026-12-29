// int-NETICE: sınaq prosesi nəticə faylı yaratmadan ölürsə, cavab səbəbi də deyir (prosesin kodu və son sözü), üç dildə
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const TOR = fileURLToPath(new URL('../../tor.mjs', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-'));
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['NODE_TEST_CONTEXT', 'NODE_OPTIONS']) delete env[k];
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
const P = path.join(D, 'p'), yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
const tor = (dil, ...a) => { const r = spawnSync(process.execPath, [TOR, ...a], { cwd: P, env: { ...env, TOR_DIL: dil }, encoding: 'utf8', timeout: 120000, windowsHide: true }); return { kod: r.status, m: r.stdout + r.stderr }; };
const git = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: P, encoding: 'utf8' });
try {
  fs.mkdirSync(P);
  // layihənin sınaq əmrindəki bayraq bu Node-da keçmir (köhnə Node-da «bad option», yenisində «yanlış dəyər»): node sınaqlara çatmadan dayanır, nəticə faylı yaranmır
  yaz('package.json', JSON.stringify({ name: 'p', type: 'module', scripts: { test: 'node --test-isolation=yanlisdeyer --test' } }, null, 2) + '\n');
  yaz('src/a.mjs', 'export const topla = (a, b) => a + b;\n'); yaz('test/a.test.mjs', "import test from 'node:test'; import assert from 'node:assert';\nimport { topla } from '../src/a.mjs';\ntest('toplama', () => { assert.equal(topla(1, 2), 3); });\n");
  git('init', '-q', '.'); git('add', '-A'); git('commit', '-qm', 'ilk');
  let r = tor('az', 'qos', '.'); de(r.kod === 0, 'qoşulur', r.m);
  r = tor('az', 'yoxla', '--hamisi'); de(r.kod === 1 && /nəticə faylı alınmadı/.test(r.m), 'sınaq işləməyəndə kod 1 və «nəticə faylı alınmadı»', r.m);
  de(/çıxış kodu [1-9]/.test(r.m) && / ⟵ .*test-isolation/.test(r.m), 'səbəb də yazılır: prosesin kodu və son sözü', r.m);
  for (const [dil, soz] of [['en', /no result file was produced, exit code [1-9]/], ['ru', /файл результатов не получен, код выхода [1-9]/]]) { r = tor(dil, 'check', '--all'); const evvel = r.m.split(' ⟵ ')[0]; de(r.kod === 1 && soz.test(r.m) && !/[əıöüğşçƏİÖÜĞŞÇ]/.test(evvel), dil + ': səbəb tərcümə olunub, prosesin öz sözü olduğu kimi qalır', r.m); }
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
