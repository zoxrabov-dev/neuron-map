// g2-PYENV (interpretator seçimi): yoxlama da iz kimi TOR_PYTHON, sonra layihənin .venv-ini işlədir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const TOR = fileURLToPath(new URL('../../tor.mjs', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), PY = process.platform === 'win32' ? 'python' : 'python3';
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['TOR_PYTHON', 'VIRTUAL_ENV', 'PYTEST_ADDOPTS', 'PYTHONDONTWRITEBYTECODE', 'PYTHONPYCACHEPREFIX', 'NODE_TEST_CONTEXT']) delete env[k];
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
const P = path.join(D, 'p'), yaz = (f, m) => { const p = path.join(P, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
const tor = (...a) => { const r = spawnSync(process.execPath, [TOR, ...a], { cwd: P, env, encoding: 'utf8', timeout: 60000, windowsHide: true }); return { kod: r.status, m: r.stdout + r.stderr }; };
const tullanti = (d = P) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => !e.isDirectory() || ['.venv', '.tor'].includes(e.name) ? [] : ['__pycache__', '.pytest_cache'].includes(e.name) ? [e.name] : tullanti(path.join(d, e.name)));
try {
  fs.mkdirSync(P);
  {
  const v = spawnSync(PY, ['-m', 'venv', '--without-pip', path.join(P, '.venv')], { timeout: 40000 });
  if (v.status !== 0) console.log('  venv yaranmadı, yoxlanmadı'); else {
    const sp = spawnSync(path.join(P, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python'), ['-c', 'import sysconfig;print(sysconfig.get_path("purelib"))'], { encoding: 'utf8' }).stdout.trim();
    fs.writeFileSync(path.join(sp, 'vdep.py'), 'K = 1\n');
    yaz('calc.py', 'from vdep import K\n\n\ndef add(a, b):\n    return (a + b) * K\n'); yaz('tests/__init__.py', ''); yaz('tests/test_calc.py', 'import unittest\nfrom calc import add\n\n\nclass T(unittest.TestCase):\n    def test_add(self):\n        self.assertEqual(add(1, 2), 3)\n');
    tor('qos', '.', '--tam'); let r = tor('yoxla', '--hamisi'); de(r.kod === 0, 'yoxlama .venv-dəki asılılığı görür', r.m);
    env.TOR_PYTHON = path.join(D, 'yoxdur-python'); r = tor('yoxla', '--hamisi'); de(r.kod !== 0, 'TOR_PYTHON .venv-dən üstündür', r.m); delete env.TOR_PYTHON;
  }
  }
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
