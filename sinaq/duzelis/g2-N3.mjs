// g2-N3: pytest altında düşən subTest nə yoxlamada, nə izdə «keçdi» olmur
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const TOR = fileURLToPath(new URL('../../tor.mjs', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), PY = process.platform === 'win32' ? 'python' : 'python3';
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['TOR_PYTHON', 'VIRTUAL_ENV', 'PYTEST_ADDOPTS', 'PYTHONDONTWRITEBYTECODE', 'PYTHONPYCACHEPREFIX', 'NODE_TEST_CONTEXT']) delete env[k];
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
const P = path.join(D, 'p'), yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
const tor = (...a) => { const r = spawnSync(process.execPath, [TOR, ...a], { cwd: P, env, encoding: 'utf8', timeout: 60000, windowsHide: true }); return { kod: r.status, m: r.stdout + r.stderr }; };
const tullanti = (d = P) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => !e.isDirectory() || ['.venv', '.tor'].includes(e.name) ? [] : ['__pycache__', '.pytest_cache'].includes(e.name) ? [e.name] : tullanti(path.join(d, e.name)));
try {
  fs.mkdirSync(P);
  if (spawnSync(PY, ['-c', 'import pytest']).status !== 0) console.log('  pytest yoxdur, yoxlanmadı'); else {
  yaz('conftest.py', ''); yaz('h.py', 'def ok(n):\n    return n > 0\n');
  yaz('test_i.py', 'import unittest\nfrom h import ok\n\n\nclass TestX(unittest.TestCase):\n    def test_sub(self):\n        for n in (1, 2):\n            with self.subTest(n=n):\n                self.assertTrue(ok(n))\n');
  tor('qos', '.', '--tam'); let r = tor('yoxla', '--hamisi'); de(r.kod === 0, 'əvvəl hamısı keçir', r.m);
  yaz('h.py', 'def ok(n):\n    return n == 1\n'); r = tor('yoxla'); de(r.kod === 1 && /✖.*test_sub/.test(r.m), 'yoxlama düşən subTest-i adı ilə deyir', r.m);
  const { yolYaz } = await import('../../lib/yol.mjs'); process.env.TOR_EV = env.TOR_EV; delete process.env.PYTHONDONTWRITEBYTECODE; const y = await yolYaz({ kok: P, vaxt: 30000 }); const i = y.yollar.find(x => /test_sub/.test(x.is)); de(i && i.kecdi === false && !i.atlanib, 'iz düşən subTest-i «keçdi» saymır', JSON.stringify(y.yollar) + y.xeta);
  }
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
