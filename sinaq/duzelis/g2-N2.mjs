// g2-N2: köçürülmüş layihənin köhnə pytest keşi izi aldatmır; yazma və yoxlama layihədə __pycache__ / .pytest_cache qoymur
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
  const { yolYaz } = await import('../../lib/yol.mjs'); const kohne = path.join(D, 'kohne'); fs.mkdirSync(kohne);
  fs.writeFileSync(path.join(kohne, 'conftest.py'), ''); fs.writeFileSync(path.join(kohne, 'h.py'), 'def f(n):\n    return n\n'); fs.writeFileSync(path.join(kohne, 'test_i.py'), 'from h import f\n\n\ndef test_one():\n    assert f(1) == 1\n');
  spawnSync(PY, ['-m', 'pytest', '-q'], { cwd: kohne, env, timeout: 30000 }); fs.rmSync(P, { recursive: true }); fs.renameSync(kohne, P);
  for (const k of ['PYTHONDONTWRITEBYTECODE', 'PYTHONPYCACHEPREFIX', 'PYTEST_ADDOPTS']) delete process.env[k];
  const y = await yolYaz({ kok: P, vaxt: 30000 }), i = y.yollar.find(x => /test_one/.test(x.is)); de(i?.h.length >= 2, 'sınaq funksiyası və h.f izdədir', JSON.stringify(y.yollar) + y.xeta);
  for (const x of ['__pycache__', '.pytest_cache']) fs.rmSync(path.join(P, x), { recursive: true, force: true });
  await yolYaz({ kok: P, vaxt: 30000 }); tor('qos', '.', '--tam'); tor('yoxla', '--hamisi'); de(!tullanti().length, 'layihədə keş qovluğu qalmır', tullanti().join());
  }
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
