// Seçilmiş yoxlama: tam qəbul vermir, eyni halda təkrar işləmir, hal dəyişən kimi yenidən işləyir, uğursuz qaçış yadda «keçdi» qalmır.
import './ev.mjs'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process';
process.env.TOR_DIL ??= 'az';
const wd = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-secilmis-')), CLI = path.resolve(import.meta.dirname, '../tor.mjs'), yaz = (f, x) => { fs.mkdirSync(path.dirname(path.join(wd, f)), { recursive: true }); fs.writeFileSync(path.join(wd, f), x); };
const tor = (kod, ...a) => { const r = spawnSync(process.execPath, [CLI, ...a], { cwd: wd, encoding: 'utf8', timeout: 60_000, windowsHide: true }); assert.equal(r.status, kod, a.join(' ') + '\n' + r.stdout + r.stderr); return r.stdout; };
const fn = (ad, m) => `export function ${ad}(g) { return g * ${m}; }\n`, sn = (ad, y) => `import test from 'node:test'; import assert from 'node:assert/strict'; import { ${ad} } from '../src/${ad}.mjs';\ntest('${ad} hesabı', () => assert.equal(${ad}(100), ${y}));\n`;
const isledi = /sınaq işlədi/, artiq = /artıq keçib/;
try {
  yaz('src/saf.mjs', fn('saf', 0.75)); yaz('src/vergi.mjs', fn('vergi', 0.5)); yaz('test/saf.test.mjs', sn('saf', 75)); yaz('test/vergi.test.mjs', sn('vergi', 50));
  tor(0, 'qos', '.'); tor(0, 'yoxla', '--hamisi');
  yaz('src/saf.mjs', fn('saf', '3 / 4')); let m = tor(0, 'yoxla'); assert.match(m, isledi); assert.match(m, /1 \/ 2 fayl/);
  m = tor(0, 'yoxla'); assert.match(m, artiq); assert.doesNotMatch(m, isledi);
  assert.match(tor(0, 'bax'), /dəyişib/);                                   // müqayisə nöqtəsi yerində qalıb
  yaz('src/saf.mjs', fn('saf', 0.7)); assert.match(tor(1, 'yoxla'), /POZULDU/); assert.match(tor(1, 'yoxla'), /POZULDU/); // pozuq hal «keçib» sayılmır
  yaz('src/saf.mjs', fn('saf', '3 / 4')); assert.match(tor(0, 'yoxla'), isledi);  // düzələn hal təzədən yoxlanır
  // ölçü və tarix eynidir, məzmun yox
  const f = path.join(wd, 'src/saf.mjs'), t = fs.statSync(f); fs.writeFileSync(f, fn('saf', '3 / 5')); fs.utimesSync(f, t.atime, t.mtime); assert.match(tor(1, 'yoxla'), /POZULDU/);
  yaz('src/saf.mjs', fn('saf', '3 / 4')); assert.match(tor(0, 'yoxla', '--hamisi'), /Tam sınaq keçdi/); assert.match(tor(0, 'yoxla'), /uyğundur/);
  console.log('TOR_SECILMIS_OK');
} finally { if (path.basename(wd).startsWith('tor-secilmis-')) fs.rmSync(wd, { recursive: true, force: true, maxRetries: 3 }); }
