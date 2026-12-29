// E5: (a) tor yenilənəndən sonra köhnə dayaqdakı «koddan kənar girişlərin izi» başqa düsturla hesablanıb: dəyişməyən layihədə «bax» 3 kodu ilə
//     «Qrafdan kənar giriş dəyişib» deməməli, iz bir dəfə yenidən götürülməli və bu deyilməlidir;
//     (b) köç bir dəfəlikdir: sonradan koddan kənar giriş (.env, asılılıq, torun oxumadığı fayl) doğrudan dəyişsə, seçilmiş yoxlama əvvəlki kimi imtina edir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const PAKET = fileURLToPath(new URL('../../', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-'));
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az', TOR_ACIQ: '1' }; for (const k of ['NODE_TEST_CONTEXT', 'NODE_OPTIONS']) delete env[k]; // açıq rejim: dayaq faylını sınaq özü dəyişə bilsin
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
const P = path.join(D, 'p'), yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
const is = (...arg) => spawnSync(process.execPath, [path.join(PAKET, 'tor.mjs'), ...arg], { cwd: P, encoding: 'utf8', timeout: 120000, windowsHide: true, env }), cix = m => (m.stdout ?? '') + (m.stderr ?? '');
const git = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: P, encoding: 'utf8' });
const DAYAQ = () => { const tap = q => { for (const e of fs.readdirSync(q, { withFileTypes: true })) { const p = path.join(q, e.name); if (e.isDirectory()) { const r = tap(p); if (r) return r; } else if (e.name === 'dayaq.json') return p; } return null; }; return tap(path.join(P, '.tor')); };
try {
  fs.mkdirSync(P); yaz('package.json', JSON.stringify({ name: 'p', version: '1.0.0', type: 'commonjs', scripts: { test: 'node --test' } }));
  yaz('lib/m.js', 'exports.twice = (x) => x * 2\n'); yaz('.env', 'A=1\n'); yaz('data/x.csv', 'a,b\n1,2\n');
  yaz('test/a.test.js', "const test = require('node:test'), assert = require('node:assert')\nconst { twice } = require('../lib/m')\ntest('twice', () => assert.strictEqual(twice(2), 4))\n");
  yaz('test/b.test.js', "const test = require('node:test'), assert = require('node:assert')\ntest('ayrı', () => assert.strictEqual(1, 1))\n");
  git('init', '-q', '.'); git('add', '-A', '-f'); git('commit', '-qm', 'ilk'); de(is('qos', '.').status === 0, 'qoşulur'); is('yaz');
  const df = DAYAQ(); de(!!df, 'dayaq faylı var');
  const d0 = JSON.parse(fs.readFileSync(df, 'utf8')); de(typeof d0.elaveVer === 'string' && d0.elaveVer.length > 0 && d0.elaveIz !== undefined, 'dayaqda izin hansı düsturla götürüldüyü yazılıb (elaveVer)', JSON.stringify(Object.keys(d0)));
  // (a) köhnə versiyanın dayağı: düstur nişanı yoxdur, iz başqa cürdür
  fs.writeFileSync(df, JSON.stringify({ ...d0, elaveVer: undefined, elaveIz: 'kohne-dustur-izi' }));
  let m = is('bax'); de(m.status === 0 && !/Qrafdan kənar giriş dəyişib/.test(cix(m)), 'yenilənmədən sonra dəyişməyən layihədə «bax» 0 kodu ilə bitir', cix(m));
  de(/TOR yenilənib: koddan kənar girişlərin/.test(cix(m)), 'izin yenidən götürüldüyü deyilir', cix(m));
  const d1 = JSON.parse(fs.readFileSync(df, 'utf8')); de(d1.elaveVer === d0.elaveVer && d1.elaveIz === d0.elaveIz, 'dayaq yeni düsturla yazılıb');
  m = is('bax'); de(m.status === 0 && !/TOR yenilənib: koddan kənar/.test(cix(m)), 'ikinci dəfə deyilmir', cix(m));
  // köhnə dayaq + kod dəyişikliyi: «yoxla» sınağı işlədir və qırığı tutur
  fs.writeFileSync(df, JSON.stringify({ ...d0, elaveVer: undefined, elaveIz: 'kohne-dustur-izi' })); yaz('lib/m.js', 'exports.twice = (x) => x * 3\n');
  m = is('yoxla'); de(m.status === 1 && /POZULDU/.test(cix(m)) && /twice/.test(cix(m)), 'yenilənmədən sonra «yoxla» sınağı işlədir və qırığı tutur', cix(m));
  yaz('lib/m.js', 'exports.twice = (x) => x * 2\n');
  // (b) köç bir dəfəlikdir: sonradan koddan kənar giriş doğrudan dəyişsə, seçilmiş yoxlama əvvəlki kimi imtina edir (3 kodu) və tam yoxlamanı deyir
  yaz('.env', 'A=2\n'); yaz('lib/m.js', 'exports.twice = (x) => x * 2 // şərh\n');
  m = is('yoxla'); de(m.status === 3 && /Qrafdan kənar giriş dəyişib/.test(cix(m)), 'sonradan .env dəyişib: seçilmiş yoxlama imtina edir', cix(m));
  m = is('yoxla', '--hamisi'); de(m.status === 0 && /2 sınaq işlədi/.test(cix(m)), '«yoxla --hamisi» işləyir və qəbul edir', cix(m));
  m = is('bax'); de(m.status === 0, 'qəbuldan sonra «bax» təmizdir', cix(m));
} catch (e) { de(false, 'sınaq özü çökdü', e?.stack ?? e); } finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exit(sehv ? 1 : 0);
