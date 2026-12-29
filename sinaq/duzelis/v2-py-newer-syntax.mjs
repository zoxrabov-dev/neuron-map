// py-newer-syntax: işləyən Python-dan yeni yazılış «pozuq» deyil, «surum»-dur; adi yazı səhvi pozuq qalır
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')); process.env.TOR_EV = path.join(D, 'ev'); process.env.TOR_DIL = 'az';
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const LIB = fileURLToPath(new URL('../../lib', import.meta.url));
try {
  // istənilən quraşdırılmış Python-da eyni nəticə: versiya və xəta verilir, yalnız təsnifat sınanır
  const KOD = `import sys, json, types
sys.path.insert(0, sys.argv[1]); sys.dont_write_bytecode = True
import oxu_py
C = json.load(sys.stdin); R = []
for v, m, l, msg, yol in C:
    oxu_py.sys = types.SimpleNamespace(version_info=(3, v, 0))
    R.append(oxu_py.yeni_yazilis(SyntaxError(msg, ('x', l, 1, '')), m, yol))
print(json.dumps(R))`;
  const s = 'invalid syntax', H = [
    [9, 'match x:\n    case 1:\n        pass\n', 1, s, true], [10, 'match x:\n', 1, s, false], [9, 'with (\n    open(a) as f,\n):\n    pass\n', 1, s, true],
    [10, 'try:\n    pass\nexcept* E:\n    pass\n', 3, s, true], [11, 'type A = int\n', 1, s, true], [11, 'def f[T](a):\n    pass\n', 1, "expected '('", true], [11, 'class C[T]:\n    pass\n', 1, s, true],
    [11, 'y = f"{x["a"]}"\n', 1, "f-string: unmatched '['", true], [11, "y = f'{\"\\n\".join(a)}'\n", 1, 'f-string expression part cannot include a backslash', true], [11, 'y = f"{f"{x}"}"\n', 1, "f-string: expecting '}'", true],
    [13, 'except ValueError, KeyError:\n', 1, s, true], [13, 'x = t"a{b}"\n', 1, s, true], [14, 'def f[T](a):\n    pass\n', 1, s, false],
    [11, 'y = f"{x"\n', 1, "f-string: expecting '}'", false], [11, 'y = f"{x)}"\n', 1, "f-string: unmatched ')'", false], [11, 'def f(a[):\n', 1, s, false], [11, 'y = foo(\n', 1, "'(' was never closed", false], [13, 'except Exception, e:\n', 1, s, false], [13, "x = foo('t' 'a'))\n", 1, "unmatched ')'", false],
  ];
  const py = process.env.TOR_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  const r = spawnSync(py, ['-I', '-X', 'utf8', '-c', KOD, LIB], { input: JSON.stringify(H.map(([v, m, l, msg]) => [v, m, l, msg, 'yoxdur.py'])), encoding: 'utf8', timeout: 40000, windowsHide: true });
  const R = r.status === 0 ? JSON.parse(r.stdout) : [];
  H.forEach(([v, m, , , goz], i) => de(R[i] === goz, `3.${v}: ${JSON.stringify(m.split('\n')[0])} → ${goz ? 'surum' : 'pozuq'}`, R[i] ?? r.stderr));
  // elan olunmuş ən kiçik versiya (iş qovluğu — layihə kökü)
  fs.mkdirSync(path.join(D, 'k/alt'), { recursive: true }); fs.writeFileSync(path.join(D, 'k/pyproject.toml'), '[project]\nrequires-python = ">=3.13"\n'); fs.writeFileSync(path.join(D, 'k/alt/a.py'), 'y =\n');
  const V = [[11, s, true], [13, s, false], [11, "'(' was never closed", false]];
  const r2 = spawnSync(py, ['-I', '-X', 'utf8', '-c', KOD, LIB], { cwd: path.join(D, 'k'), input: JSON.stringify(V.map(([v, msg]) => [v, 'y =\n', 1, msg, 'alt/a.py'])), encoding: 'utf8', timeout: 40000, windowsHide: true });
  de(r2.stdout.trim() === JSON.stringify(V.map(x => x[2])).replaceAll(',', ', '), 'requires-python işləyəndən böyükdürsə «surum», yazı səhvi isə pozuq', r2.stdout + r2.stderr);
  // oxuyucunun çıxışı: nişan və mesaj
  const { oxuPy } = await import('../../lib/oxu-py.mjs');
  const o = oxuPy([{ yol: 'a.py', metn: 'x = t"a"\n' }, { yol: 'b.py', metn: 'y = foo(\n' }], { python: py });
  if (o[0]?.pozuq) de(o[0].pozuq[2] === 'surum' && /^bu Python \(3\.\d+\) faylı aça bilmir: /.test(o[0].pozuq[1]), 'nişan «surum», mesajda işləyən versiya', JSON.stringify(o[0].pozuq));
  de(o[1]?.pozuq?.length === 2, 'yazı səhvi: nişansız pozuq', JSON.stringify(o[1]?.pozuq));
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
