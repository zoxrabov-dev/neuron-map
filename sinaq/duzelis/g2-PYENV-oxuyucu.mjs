// g2-PYENV (oxuyucu): Python 3.8 / 3.9-da işləyir, oxunmayan fayl adı ilə deyilir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const TOR = fileURLToPath(new URL('../../tor.mjs', import.meta.url)), W = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), env = { ...process.env, TOR_EV: path.join(W, 'ev'), TOR_DIL: 'az' };
let ok = 0, sehv = 0, no = 0; const de = (duz, ad, ek = '') => { duz ? ok++ : sehv++; console.log((duz ? 'düz   ' : 'SƏHV  ') + ad + (duz ? '' : ' — ' + String(ek).slice(0, 300))); };
const yaz = (F, d = path.join(W, 'p' + ++no)) => { for (const [f, m] of Object.entries(F)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), m); } return d; };
const tor = (d, a, vaxt = 30000, e = {}) => spawnSync(process.execPath, ['--max-old-space-size=1024', TOR, ...a], { cwd: d, env: { ...env, ...e }, encoding: 'utf8', timeout: vaxt, killSignal: 'SIGKILL' });
const son = r => `kod ${r.status} ${r.signal ?? ''} ${(r.stderr || r.stdout || '').split('\n').find(x => /Error|FATAL|heap/.test(x)) ?? ''}`;
const qos = (ad, F) => { const d = yaz(F), r = tor(d, ['connect']); de(r.status === 0, ad, son(r)); return d; };
try {
  const PY = fileURLToPath(new URL('../../lib/oxu_py.py', import.meta.url)), python = ['python3', 'python'].find(p => spawnSync(p, ['-c', '']).status === 0);
  if (python) { // 3.10-dan əvvəlki ast: match düyünləri yoxdur
    const q = yaz({ 'kohne.py': "import ast, runpy, sys\nfor n in ('Match', 'match_case', 'MatchValue', 'MatchSingleton', 'MatchSequence', 'MatchMapping', 'MatchClass', 'MatchStar', 'MatchAs', 'MatchOr', 'TryStar'):\n    if hasattr(ast, n):\n        delattr(ast, n)\nrunpy.run_path(sys.argv[1], run_name='__main__')\n" });
    const r = spawnSync(python, [path.join(q, 'kohne.py'), PY], { input: JSON.stringify([{ yol: 'c.py', metn: 'x = 1\ndef f(d):\n    return d[x]\n' }]), encoding: 'utf8', timeout: 30000 }); de(r.stdout.includes('"dil"'), 'match düyünləri olmayan ast ilə oxuyur', r.stderr || r.stdout); }
  const d = yaz({ 'b.py': 'def g():\n    pass\n' }); let r = tor(d, ['connect'], 30000, { TOR_PYTHON: path.join(W, 'yoxdur') }); de(r.status === 0 && /Python 3\.8\+ tapılmadı.*«b\.py»/.test(r.stderr), 'Python yoxdursa fayl adı deyilir', r.stderr);
  if (process.platform !== 'win32' && python) { const bad = path.join(W, 'xarab'); fs.writeFileSync(bad, `#!/bin/sh\nfor a; do :; done\ncase "$a" in *oxu_py.py) exit 1;; esac\nexec ${python} "$@"\n`, { mode: 0o755 });
    fs.rmSync(path.join(d, '.tor'), { recursive: true, force: true }); r = tor(d, ['connect', '--lang=en'], 30000, { TOR_PYTHON: bad }); de(r.status === 0 && /Python reader failed on 1 file.*"b\.py"/.test(r.stderr), 'oxuya bilmədiyi fayl adı ilə deyilir (en)', r.stderr); }
} finally { fs.rmSync(W, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
