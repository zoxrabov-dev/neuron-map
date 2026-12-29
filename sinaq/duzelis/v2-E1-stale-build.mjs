// E1: sınaqlar mənbəni yox, yığılmış faylı işlədirsə (test → ../lib/m, lib/ isə src/-dən yığılır) və yığma dəyişən mənbədən köhnədirsə,
// «yoxla» onları işlədib «hamısı keçdi» demir: 3 kodu ilə dayanır və əvvəl yığmağı deyir. Yığandan sonra adi qaydada işləyir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const PAKET = fileURLToPath(new URL('../../', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-'));
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['NODE_TEST_CONTEXT', 'NODE_OPTIONS', 'TOR_ACIQ']) delete env[k];
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
const qur = ad => { const P = path.join(D, ad); fs.mkdirSync(P, { recursive: true });
  const yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
  const is = (...arg) => spawnSync(process.execPath, [path.join(PAKET, 'tor.mjs'), ...arg], { cwd: P, encoding: 'utf8', timeout: 120000, windowsHide: true, env });
  const git = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: P, encoding: 'utf8' });
  const vaxt = (f, t) => { const d = new Date(t); fs.utimesSync(path.join(P, f), d, d); };
  return { P, yaz, is, git, vaxt }; };
const cix = m => (m.stdout ?? '') + (m.stderr ?? '');
try {
  // 1) src/ → lib/ (tsconfig outDir), sınaq lib/-i işlədir
  { const { yaz, is, git, vaxt } = qur('ts');
    yaz('package.json', JSON.stringify({ name: 'p', version: '1.0.0', type: 'commonjs', scripts: { pretest: 'node yig.js', test: 'node --test' } }));
    yaz('tsconfig.json', JSON.stringify({ compilerOptions: { outDir: 'lib', rootDir: 'src' } }));
    yaz('yig.js', "const fs=require('fs');fs.mkdirSync('lib',{recursive:true});fs.writeFileSync('lib/m.js',fs.readFileSync('src/m.ts','utf8').replace(/: number/g,''))\n");
    yaz('src/m.ts', 'exports.twice = (x: number) => x * 2\n'); yaz('src/o.ts', 'exports.one = () => 1\n'); yaz('lib/m.js', 'exports.twice = (x) => x * 2\n'); yaz('.gitignore', 'lib/\n');
    yaz('test/a.test.js', "const test = require('node:test'), assert = require('node:assert')\nconst { twice } = require('../lib/m')\ntest('twice', () => assert.strictEqual(twice(2), 4))\n");
    git('init', '-q', '.'); git('add', '-A'); git('commit', '-qm', 'ilk'); de(is('qos', '.').status === 0, 'ts: qoşulur');
    const kecmis = Date.now() - 3600_000; vaxt('lib/m.js', kecmis);
    yaz('src/m.ts', 'exports.twice = (x: number) => x * 3\n'); // mənbə pozuldu, lib/ köhnə qaldı: köhnə lib ilə sınaq keçərdi
    let m = is('yoxla'); de(m.status === 3 && /yığma isə bu dəyişiklikdən köhnədir/.test(cix(m)) && !/hamısı keçdi/.test(cix(m)), 'ts: köhnə yığma ilə sınaq işləmir, 3 kodu', cix(m));
    de(/«lib\/» ← «src\/»/.test(cix(m)) && /npm run pretest/.test(cix(m)), 'ts: hansı qovluq və hansı əmr — deyilir', cix(m));
    m = is('yoxla', '--hamisi'); de(m.status === 3 && /yığma isə bu dəyişiklikdən köhnədir/.test(cix(m)), 'ts: --hamisi də dayanır', cix(m));
    m = is('check', '--lang=en'); de(m.status === 3 && /build is older than this change/.test(cix(m)), 'ts: ingiliscə', cix(m));
    m = spawnSync(process.execPath, [path.join(PAKET, 'tor.mjs'), 'yoxla'], { cwd: path.join(D, 'ts'), encoding: 'utf8', timeout: 120000, env: { ...env, TOR_YIGILIB: '1' } }); de(m.status !== 3 || !/yığma isə bu dəyişiklikdən köhnədir/.test(cix(m)), 'ts: TOR_YIGILIB=1 bu yoxlamanı keçir', cix(m));
    spawnSync(process.execPath, ['yig.js'], { cwd: path.join(D, 'ts') }); // yığıldı: indi sınaq yeni kodu görür və düşür
    m = is('yoxla'); de(m.status === 1 && /POZULDU/.test(cix(m)) && /twice/.test(cix(m)), 'ts: yığandan sonra sınaq işləyir və qırığı tutur', cix(m));
    yaz('src/m.ts', 'exports.twice = (x: number) => x * 2\n'); spawnSync(process.execPath, ['yig.js'], { cwd: path.join(D, 'ts') });
    m = is('yoxla', '--hamisi'); de(m.status === 0 && /keçdi/.test(cix(m)), 'ts: düzələndən və yığandan sonra keçir', cix(m));
    // mənbə faylı silinir: silinmə anı qovluğun vaxtından götürülür; yığandan sonra imtina qalmır
    vaxt('lib/m.js', Date.now() - 3600_000); fs.rmSync(path.join(D, 'ts', 'src/o.ts'));
    m = is('yoxla', '--hamisi'); de(m.status === 3 && /yığma isə bu dəyişiklikdən köhnədir/.test(cix(m)), 'ts: mənbə faylı silinib, yığma köhnədir: dayanır', cix(m));
    spawnSync(process.execPath, ['yig.js'], { cwd: path.join(D, 'ts') }); m = is('yoxla', '--hamisi'); de(!/yığma isə bu dəyişiklikdən köhnədir/.test(cix(m)), 'ts: silinmədən sonra yığılıb: daha dayanmır', cix(m)); }
  // 2) sınaq mənbəni birbaşa işlədir: yığma köhnə olsa da, mane olmur
  { const { yaz, is, git, vaxt } = qur('duz');
    yaz('package.json', JSON.stringify({ name: 'p', version: '1.0.0', type: 'commonjs', scripts: { build: 'node yig.js', test: 'node --test' } }));
    yaz('tsconfig.json', JSON.stringify({ compilerOptions: { outDir: 'lib', rootDir: 'src' } }));
    yaz('src/m.js', 'exports.twice = (x) => x * 2\n'); yaz('lib/m.js', 'exports.twice = (x) => x * 2\n'); yaz('.gitignore', 'lib/\n'); yaz('yig.js', '\n');
    yaz('test/a.test.js', "const test = require('node:test'), assert = require('node:assert')\nconst { twice } = require('../src/m')\ntest('twice', () => assert.strictEqual(twice(2), 4))\n");
    git('init', '-q', '.'); git('add', '-A'); git('commit', '-qm', 'ilk'); de(is('qos', '.').status === 0, 'düz: qoşulur');
    vaxt('lib/m.js', Date.now() - 3600_000); yaz('src/m.js', 'exports.twice = (x) => x * 3\n');
    const m = is('yoxla'); de(m.status === 1 && /POZULDU/.test(cix(m)) && !/yığma isə/.test(cix(m)), 'düz: mənbəni işlədən sınaq adi qaydada işləyir', cix(m)); }
  // 3) dəyişən fayl yığılan qovluqda deyil (yalnız sınaq və ya kökdəki fayl): mane olmur
  { const { yaz, is, git, vaxt } = qur('kenar');
    yaz('package.json', JSON.stringify({ name: 'p', version: '1.0.0', type: 'commonjs', scripts: { pretest: 'node yig.js', test: 'node --test' } }));
    yaz('tsconfig.json', JSON.stringify({ compilerOptions: { outDir: 'lib', rootDir: 'src' } }));
    yaz('src/m.ts', 'exports.twice = (x: number) => x * 2\n'); yaz('lib/m.js', 'exports.twice = (x) => x * 2\n'); yaz('.gitignore', 'lib/\n');
    yaz('yig.js', "const fs=require('fs');fs.mkdirSync('lib',{recursive:true});fs.writeFileSync('lib/m.js',fs.readFileSync('src/m.ts','utf8').replace(/: number/g,''))\n");
    yaz('test/a.test.js', "const test = require('node:test'), assert = require('node:assert')\nconst { twice } = require('../lib/m')\ntest('twice', () => assert.strictEqual(twice(2), 4))\n");
    git('init', '-q', '.'); git('add', '-A'); git('commit', '-qm', 'ilk'); de(is('qos', '.').status === 0, 'kənar: qoşulur');
    vaxt('lib/m.js', Date.now() - 3600_000); vaxt('src/m.ts', Date.now() - 7200_000);
    yaz('test/a.test.js', "const test = require('node:test'), assert = require('node:assert')\nconst { twice } = require('../lib/m')\ntest('twice', () => assert.strictEqual(twice(3), 6))\n");
    const m = is('yoxla'); de(m.status === 0 && !/yığma isə/.test(cix(m)), 'kənar: yalnız sınaq dəyişibsə, yığma soruşulmur', cix(m)); }
  // 4) yığma qovluğu .gitignore-dadır (lib/ ← src/, eyni adlı .js): sınaq lib/-i işlədir
  { const { yaz, is, git, vaxt } = qur('git');
    yaz('package.json', JSON.stringify({ name: 'p', version: '1.0.0', scripts: { build: 'node build.js', pretest: 'npm run build', test: 'node --test' } }));
    yaz('build.js', "require('fs').mkdirSync('lib',{recursive:true}); require('fs').copyFileSync('src/m.js','lib/m.js'); require('fs').copyFileSync('src/o.js','lib/o.js')\n");
    yaz('src/m.js', 'module.exports.twice = function twice (x) { return x * 2 }\n'); yaz('src/o.js', 'module.exports.one = () => 1\n'); yaz('.gitignore', 'lib/\n');
    yaz('test/m.test.js', "const test = require('node:test'), assert = require('node:assert')\nconst { twice } = require('../lib/m')\ntest('twice', () => assert.strictEqual(twice(2), 4))\n");
    yaz('test/o.test.js', "const test = require('node:test'), assert = require('node:assert')\nconst { one } = require('../lib/o')\ntest('one', () => assert.strictEqual(one(), 1))\n");
    spawnSync(process.execPath, ['build.js'], { cwd: path.join(D, 'git') }); git('init', '-q', '.'); git('add', '-A'); git('commit', '-qm', 'ilk'); de(is('qos', '.').status === 0, 'git: qoşulur'); is('yaz');
    vaxt('lib/m.js', Date.now() - 3600_000); vaxt('lib/o.js', Date.now() - 3600_000); yaz('src/m.js', 'module.exports.twice = function twice (x) { return x * 3 }\n');
    let m = is('yoxla'); de(m.status === 3 && /yığma isə bu dəyişiklikdən köhnədir/.test(cix(m)) && !/hamısı keçdi/.test(cix(m)), 'git: köhnə yığma ilə «hamısı keçdi» deyilmir, 3 kodu', cix(m));
    spawnSync(process.execPath, ['build.js'], { cwd: path.join(D, 'git') }); m = is('yoxla'); de(m.status === 1 && /twice/.test(cix(m)), 'git: yığandan sonra qırıq tutulur', cix(m)); }
} catch (e) { de(false, 'sınaq özü çökdü', e?.stack ?? e); } finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exit(sehv ? 1 : 0);
