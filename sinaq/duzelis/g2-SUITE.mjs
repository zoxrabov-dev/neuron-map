// g2-SUITE / g9-N4: iz və yoxlama «pytest, yoxsa unittest» sualına eyni cavabı verir; unittest metodunun içəri çəkilmiş «def test_»-i pytest əlaməti deyil
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const TOR = fileURLToPath(new URL('../../tor.mjs', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), PY = process.platform === 'win32' ? 'python' : 'python3';
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['TOR_PYTHON', 'VIRTUAL_ENV', 'PYTEST_ADDOPTS', 'PYTHONDONTWRITEBYTECODE', 'PYTHONPYCACHEPREFIX', 'NODE_TEST_CONTEXT']) delete env[k];
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
const P = path.join(D, 'p'), yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
const tor = (...a) => { const r = spawnSync(process.execPath, [TOR, ...a], { cwd: P, env, encoding: 'utf8', timeout: 60000, windowsHide: true }); return { kod: r.status, m: r.stdout + r.stderr }; };
const tullanti = (d = P) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => !e.isDirectory() || ['.venv', '.tor'].includes(e.name) ? [] : ['__pycache__', '.pytest_cache'].includes(e.name) ? [e.name] : tullanti(path.join(d, e.name)));
try {
  fs.mkdirSync(P);
  // Hər iki seçicini pytest-in quraşdırılmasından asılı olmayaraq yoxla.
  const { tap } = await import('../../lib/yol.mjs'), { sinaqTap } = await import('../../lib/sinaq.mjs'), { gez } = await import('../../lib/gez.mjs');
  const iki = () => [tap(P)[0]?.nov, sinaqTap(P, gez(P).fayllar.map(f => f.yol)).py?.nov].join();
  yaz('app/__init__.py', ''); yaz('app/h.py', 'def f(n):\n    return n == 1\n'); yaz('tests/__init__.py', '');
  yaz('tests/test_a.py', 'import unittest\nfrom app import h\n\n\nclass TestA(unittest.TestCase):\n    def test_bos(self):\n        for n in (1, 2):\n            with self.subTest(n=n):\n                self.assertTrue(h.f(n))\n');
  de(iki() === 'unittest,unittest', 'unittest layihəsi: iz və yoxlama unittest seçir', iki());
  tor('qos', '.'); const r = tor('yaz'); de(/sınaq indi düşür/.test(r.m), 'iz düşən subTest-i sayır', r.m);
  yaz('tests/test_a.py', 'class TestA(object):\n    def test_a(self):\n        assert True\n'); de(iki() === 'pytest,pytest', 'əsassız Test sinfi: ikisi də pytest', iki());
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
