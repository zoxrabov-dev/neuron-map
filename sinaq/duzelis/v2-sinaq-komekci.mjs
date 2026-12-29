// sinaq-helper / sinaq-pyhelper / sinaq-cjshelper: hansı fayl sınaqdır — mətn yox, qaçış deyir.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { komekciFayl, izliSinaq } from '../../lib/sinaq.mjs';
const TOR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../tor.mjs'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-'));
const env = { ...process.env, TOR_EV: path.join(T, 'ev'), TOR_DIL: 'az' }; delete env.NODE_TEST_CONTEXT; delete env.TOR_PYTHON;
let ok = 0, sehv = 0; const de = (s, ad, x = '') => { if (s) ok++; else { sehv++; console.log('✖ ' + ad + ' ' + String(x).slice(-500)); } };
const yaz = (p, f, m) => { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), m); };
const git = (p, ...a) => spawnSync('git', ['-c', 'user.email=a@b', '-c', 'user.name=a', ...a], { cwd: p, env });
const tor = (p, ...a) => { const r = spawnSync(process.execPath, [TOR, ...a], { cwd: p, env, encoding: 'utf8', timeout: 90_000 }); return { kod: r.status, s: r.stdout + r.stderr }; };
const qur = (ad, F) => { const p = path.join(T, ad); for (const [f, m] of Object.entries({ '.gitignore': 'node_modules/\n.tor/\n__pycache__/\n', ...F })) yaz(p, f, m); git(p, 'init', '-q'); git(p, 'add', '-A'); git(p, 'commit', '-qm', 'i'); tor(p, 'connect', '.'); return p; };
const pkg = '{"name":"x","version":"1.0.0","scripts":{"test":"node --test test/*.js"}}';
const sargi = "const test = require('node:test'), assert = require('node:assert');\nmodule.exports = (fn, L) => { for (const [n, a, w] of L) test(n, () => assert.strictEqual(fn(...a), w)); };\n";
const hal = (fn, sarg) => `const run = require('${sarg}'); const { ${fn} } = require('../src/${fn}');\nrun(${fn}, [['${fn} işi', [2, 3], ${fn === 'add' ? 5 : 6}]]);\n`;
try {
  // bütün əmrin ümumi işi sınaqsız faylın adını daşıyanda o fayl sınaq sayılmır (Node 22, Windows: proseslərin sırası təsadüfidir)
  { const h = [['test/mul.js', 1, '<modul>']], I = izliSinaq([{ is: 'node --test test/*.js', fayl: 'test/mul.js', h }, { is: 'yükləmə: test/add.js', fayl: 'test/add.js', h }, { is: 'test/add.js › t', fayl: 'test/add.js', h }]); de([...I].join() === 'test/add.js', 'ümumi əmr işi sınaq deyil', [...I]); }
  // mətn hökmü yalnız namizəd seçir
  const M = path.join(T, 'm'), kom = (f, m) => { yaz(M, f, m); return komekciFayl(M, f); };
  de(kom('test/h.js', "const { mock } = require('node:test');\nexports.s = () => mock.fn();\n"), 'CJS: yalnız mock');
  de(kom('test/h2.js', "const m = require('node:test').mock;\n"), 'CJS: .mock');
  de(!kom('test/t.js', "const { test: t, mock } = require('node:test');\n"), 'CJS: test adı ilə');
  de(!kom('test/t2.js', "const {\n  describe,\n} = require('node:test');\n"), 'CJS: describe, çox sətir');
  de(!kom('test/t3.js', "const nt = require('node:test');\nnt('a', () => {});\n"), 'CJS: bütöv modul');
  de(!kom('test/t4.js', "require('node:test').it('a', () => {});\n"), 'CJS: .it');
  de(kom('pkg/testing.py', 'class CliRunner:\n    def invoke(self):\n        pass\n'), 'py köməkçi');
  de(!kom('t/test_a.py', 'def test_a():\n    pass\n') && !kom('t/test_b.py', 'class TestB:\n    pass\n') && !kom('t/test_c.py', 'class A(unittest.TestCase):\n    pass\n') && !kom('t/test_d.py', 'class A:\n    async def test_x(self):\n        pass\n'), 'py sınaq formaları');

  de([...izliSinaq([{ fayl: 'test/h.js', is: 'test/h.js', h: ['x'] }, { fayl: 'test/h2.js', is: 'yükləmə: test/h2.js', h: ['x'] }, { fayl: 'test/a.js', is: 'test/a.js › ad', h: ['x'] }])].join() === 'test/a.js', 'iz sübutu yalnız adlı sınaq işidir');

  // sarğı ilə elan olunan sınaqlar (sarğı sınaq qovluğundan kənarda və içində)
  for (const [ad, yer, yol] of [['a', 'support/run.js', '../support/run'], ['b', 'test/helpers/run.js', './helpers/run']]) {
    const p = qur(ad, { 'package.json': pkg, 'src/add.js': 'exports.add = function add(a, b) {\n  return a + b;\n};\n', 'src/mul.js': 'exports.mul = function mul(a, b) {\n  return a * b;\n};\n', 'src/bos.js': 'exports.bos = function bos() {\n  return 1;\n};\n',
      [yer]: sargi, 'test/add.js': hal('add', yol), 'test/mul.js': hal('mul', yol) });
    let r = tor(p, 'check', '--all'); de(r.kod === 0, ad + ': tam qəbul', r.s);
    yaz(p, 'src/add.js', 'exports.add = function add(a, b) {\n  return a + b + 1;\n};\n'); r = tor(p, 'check');
    de(r.kod === 1 && r.s.includes('add işi') && !r.s.includes('yoxlayan sınaq yoxdur'), ad + ': sarğılı sınaq qırığı tutur', r.s);
  }
  // heç bir sınağın örtmədiyi dəyişiklik; köməkçi izsizdir, işləyir və nəticəsiz qalır
  const c = qur('c', { 'package.json': pkg, 'src/add.js': 'exports.add = function add(a, b) {\n  return a + b;\n};\n', 'src/bos.js': 'exports.bos = function bos() {\n  return 1;\n};\n', 'test/fix.js': 'exports.n = 1;\n',
    'test/add.test.js': "const test = require('node:test'), assert = require('assert'); const { add } = require('../src/add');\ntest('a', () => assert.equal(add(1, 2), 3));\n" });
  tor(c, 'trace'); yaz(c, 'src/bos.js', 'exports.bos = function bos() {\n  return 2;\n};\n'); let r = tor(c, 'check');
  de(r.kod === 3 && r.s.includes('yoxlayan sınaq yoxdur'), 'örtülməyən dəyişiklik deyilir', r.s);
  // yüklənəndə yıxılan sınaq faylı (sınaq elan etməsə də) qəbulu saxlayır
  yaz(c, 'test/fix.js', "throw new Error('yox');\n"); r = tor(c, 'check', '--all'); de(r.kod === 1, 'yüklənməyən fayl qəbul edilmir', r.s);
  // əvvəl sınaq işlədən (izi olan) fayl susubsa, köməkçi sayılmır
  const d = qur('d', { 'package.json': pkg, 'support/run.js': sargi, 'src/add.js': 'exports.add = function add(a, b) {\n  return a + b;\n};\n', 'src/mul.js': 'exports.mul = function mul(a, b) {\n  return a * b;\n};\n', 'test/add.js': hal('add', '../support/run'), 'test/mul.js': hal('mul', '../support/run') });
  tor(d, 'trace'); yaz(d, 'test/mul.js', 'exports.n = 1;\n'); r = tor(d, 'check', '--all'); de(r.kod === 3 && r.s.includes('test/mul.js'), 'izi olan susan fayl deyilir', r.s);
  tor(d, 'trace'); r = tor(d, 'check', '--all'); de(!r.s.includes('heç bir sınaq nəticəsi gəlmədi'), 'təzə iz köhnə izi silir', r.s);

  {
    const core = 'def add(a, b):\n    return a + b\n', testing = 'class CliRunner:\n    def invoke(self, f, *a):\n        return f(*a)\n';
    if (spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['-c', 'import pytest']).status === 0) {
      const F = { 'pkg/__init__.py': '', 'tests/__init__.py': '', 'conftest.py': '', 'pkg/core.py': core, 'pkg/testing.py': testing, 'tests/test_core.py': 'from pkg.core import add\nfrom pkg.testing import CliRunner\n\ndef test_add():\n    assert CliRunner().invoke(add, 1, 2) == 3\n' };
      const p = qur('p', F); r = tor(p, 'check', '--all'); de(r.kod === 0, 'pytest: testing.py qəbula mane olmur', r.s);
      yaz(p, 'pkg/testing.py', 'import yoxdur_bele_modul\n' + testing); r = tor(p, 'check', '--all'); de(r.kod !== 0, 'pytest: açılmayan köməkçi qəbul edilmir', r.s);
      yaz(p, 'pkg/testing.py', testing); yaz(p, 'tests/test_bad.py', 'import yoxdur_bele_modul\n'); r = tor(p, 'check', '--all'); de(r.kod !== 0, 'pytest: açılmayan sınaq qəbul edilmir', r.s);
    } else console.log('  pytest yoxdur, yoxlanmadı');
    // unittest: yalnız köməkçidən ibarət qovluq + support-da qurulan sınaq sinfi
    const u = qur('u', { 'pkg/__init__.py': '', 'pkg/core.py': core, 'tools/testing.py': testing, 'support/__init__.py': '', 'support/make.py': 'import unittest\ndef make(f):\n    class T(unittest.TestCase):\n        def test_v(self):\n            self.assertEqual(f(1, 2), 3)\n    return T\n',
      'tests/__init__.py': '', 'tests/test_core.py': 'from pkg.core import add\nfrom support.make import make\n\nTestAdd = make(add)\n' });
    r = tor(u, 'check', '--all'); de(r.kod === 0, 'unittest: qəbul', r.s);
    yaz(u, 'pkg/core.py', 'def add(a, b):\n    return a + b + 1\n'); r = tor(u, 'check'); de(r.kod === 1, 'unittest: qırıq tutulur', r.s);
  }
  // testsiz / yüklənəndə çökən faylın öz sətri növbəti faylın adına yazılmır (sinaq.mjs sətri özündən sonrakı ilk «giris» nişanına yazır)
  { const p = qur('sira', { 'a.test.mjs': "import 'node:test';\n", 'b.test.mjs': "import t from 'node:test';\nt('b', () => {});\n", 'c.test.mjs': "throw new Error('yuklenmedi');\n", 'd.test.mjs': "import t from 'node:test';\nt('d', () => {});\n" });
    const r = spawnSync(process.execPath, ['--test', '--test-concurrency=1', '--test-reporter=' + new URL('../../lib/muxbir-giris.mjs', import.meta.url).href, '--test-reporter-destination=stdout', 'a.test.mjs', 'b.test.mjs', 'c.test.mjs', 'd.test.mjs'], { cwd: p, env, encoding: 'utf8', timeout: 90_000 });
    const L = r.stdout.split('\n').filter(Boolean).map(x => JSON.parse(x)), sahib = L.flatMap((x, i) => x.ad === undefined ? [] : [[path.basename(x.ad), path.basename(L.slice(i).find(y => y.giris)?.giris ?? '')]]);
    de(JSON.stringify(sahib) === JSON.stringify([['a.test.mjs', 'a.test.mjs'], ['b', 'b.test.mjs'], ['c.test.mjs', 'c.test.mjs'], ['d', 'd.test.mjs']]), 'hər sətir öz faylının nişanı ilə', JSON.stringify(sahib) + r.stderr); }
} finally { fs.rmSync(T, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exit(sehv ? 1 : 0);
