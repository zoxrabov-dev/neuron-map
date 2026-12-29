// E6: layihənin öz sınaq aləti bir sınağa vaxt həddi qoyursa (borp: 30 s və ya -t N; node --test-timeout=N), tor da eyni həddi verir:
// ilişən bir fayl bütün vaxtı yemir, ondan sonrakı faylın düşən sınağı deyilir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const PAKET = fileURLToPath(new URL('../../', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-'));
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['NODE_TEST_CONTEXT', 'NODE_OPTIONS', 'TOR_ACIQ']) delete env[k];
let ok = 0, sehv = 0, no = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-700))); };
const qur = (skript, elave = {}) => { const P = path.join(D, 'p' + (++no)); fs.mkdirSync(P);
  const yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
  const is = (...arg) => spawnSync(process.execPath, [path.join(PAKET, 'tor.mjs'), ...arg], { cwd: P, encoding: 'utf8', timeout: 240000, windowsHide: true, env });
  const git = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: P, encoding: 'utf8' });
  yaz('package.json', JSON.stringify({ name: 'p', version: '1.0.0', type: 'commonjs', scripts: { test: skript }, ...elave }));
  yaz('lib/m.js', 'exports.twice = (x) => x * 2\n');
  yaz('test/a-hang.test.js', "const test = require('node:test')\ntest('heç bitmir', () => new Promise(() => { setInterval(() => {}, 1000) }))\n");
  yaz('test/b.test.js', "const test = require('node:test'), assert = require('node:assert')\nconst { twice } = require('../lib/m')\ntest('twice', () => assert.strictEqual(twice(2), 4))\n");
  git('init', '-q', '.'); git('add', '-A'); git('commit', '-qm', 'ilk'); const q = is('qos', '.'); yaz('lib/m.js', 'exports.twice = (x) => x * 3\n'); return { is, qos: q, yaz }; };
const cix = m => (m.stdout ?? '') + (m.stderr ?? '');
try {
  { const { is, qos } = qur('borp --timeout 3000', { devDependencies: { borp: '^0.20.0' } }); de(qos.status === 0, 'borp: qoşulur'); const t = Date.now(), m = is('yoxla', '--hamisi', '--vaxt=60'), s = (Date.now() - t) / 1000;
    de(/«twice»/.test(cix(m)) && m.status === 1, 'borp --timeout 3000: ilişən fayldan sonrakı düşən sınaq deyilir', cix(m)); de(/a-hang\.test\.js|heç bitmir/.test(cix(m)), 'borp: ilişən sınaq da düşən kimi göstərilir', cix(m)); de(s < 45, `borp: bütün vaxtı gözləmir (${s.toFixed(1)} s)`); }
  { const { is, qos } = qur('borp -t 2500 --reporter spec', { devDependencies: { borp: '^0.20.0' } }); de(qos.status === 0, 'borp -t: qoşulur'); const m = is('yoxla', '--hamisi', '--vaxt=60'); de(/«twice»/.test(cix(m)) && m.status === 1, 'borp -t 2500: düşən sınaq deyilir', cix(m)); }
  { const { is, qos } = qur('node --test --test-timeout=2500'); de(qos.status === 0, 'node: qoşulur'); const m = is('yoxla', '--hamisi', '--vaxt=60'); de(/«twice»/.test(cix(m)) && m.status === 1, 'node --test-timeout=2500: düşən sınaq deyilir', cix(m)); }
  // hədd qoyulmayıb: tor özündən hədd uydurmur; vaxt bitəndə hansı faylın nəticəsi gəlmədiyini deyir
  { const { is, qos } = qur('node --test'); de(qos.status === 0, 'həddsiz: qoşulur'); const m = is('yoxla', '--hamisi', '--vaxt=6'); de(m.status === 3 && /vaxt/.test(cix(m)) && !/hamısı keçdi/.test(cix(m)), 'həddsiz layihədə vaxt bitir: sübut yoxdur, 3 kodu', cix(m)); de(/Nəticəsi gəlməyən ilk fayl[^\n]*a-hang\.test\.js/.test(cix(m)), 'ilişən fayl adı ilə deyilir', cix(m)); }
} catch (e) { de(false, 'sınaq özü çökdü', e?.stack ?? e); } finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exit(sehv ? 1 : 0);
