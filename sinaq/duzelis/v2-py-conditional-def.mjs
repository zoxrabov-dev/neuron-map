// py-conditional-def: alternativ yollarda (if/else, try/except, @overload) bir neçə dəfə təyin olunan adın tək imzası yoxdur — dəqiq «parametr» hökmü verilmir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')); process.env.TOR_EV = path.join(D, 'ev'); process.env.TOR_DIL = 'az';
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
const { qur } = await import('../../lib/sebeke.mjs'), { oxuHamisi } = await import('../../lib/layihe.mjs'), { qiriqlar } = await import('../../lib/qiriq.mjs'), { adlar } = await import('../../lib/gez.mjs');
let say = 0; const sebeke = F => { const kok = path.join(D, 'p' + say++); for (const [f, m] of Object.entries(F)) { fs.mkdirSync(path.dirname(path.join(kok, f)), { recursive: true }); fs.writeFileSync(path.join(kok, f), m); } return qur(oxuHamisi(Object.keys(F).map(yol => ({ yol, metn: F[yol] }))), { fayllar: Object.keys(F), ...adlar(kok, Object.keys(F)) }); };
// dəqiq (✖) hökmlər: köhnə → yeni
const hokm = (F, deyisen) => { const Y = { ...F, ...deyisen }; return qiriqlar(sebeke(F), sebeke(Y), Object.keys(deyisen)).filter(q => q.agir === 3).map(q => q.nov + ': ' + q.metn).join(' | '); };
try {
  const F = { 'lib.py': 'def f(a):\n    return a\n', 'main.py': 'from lib import f\nf(1)\n' }, ch = m => hokm(F, { 'lib.py': m });
  const iki = (bas, x, ara, y) => `${bas}    def f(${x}):\n        return a\n${ara}    def f(${y}):\n        return a\n`;
  for (const [ad, m] of [
    ['try / except ImportError', iki('try:\n    import yoxdur\n', 'a, b', 'except ImportError:\n', 'a')],
    ['versiya şərti', iki('import sys\nif sys.version_info < (3, 0):\n', 'a, b', 'else:\n', 'a')],
    ['şərti üstündən yazma', 'def f(a):\n    return a\nimport sys\nif sys.platform == "x":\n    def f(a, b):\n        return a\n'],
    ['match budaqları', 'import sys\nmatch sys.platform:\n    case "x":\n        def f(a, b):\n            return a\n    case _:\n        def f(a):\n            return a\n'],
    ['idxal və ehtiyat tərif', 'try:\n    from _surət import f\nexcept ImportError:\n    def f(a, b):\n        return a\n'],
    ['mənimsətmə alternativi', 'import os\nif os.name:\n    def f(a, b):\n        return a\nelse:\n    f = os.getenv\n'],
    ['@overload və gövdə', 'from typing import overload\n@overload\ndef f(a: int) -> int: ...\n@overload\ndef f(a: str, b: int) -> str: ...\ndef f(a, b=0):\n    return a\n'],
  ]) { const q = ch(m); de(!q, ad + ': dəqiq hökm yoxdur', q); }
  for (const [ad, m] of [
    ['şərtsiz tərifdə məcburi parametr artır', 'def f(a, b):\n    return a\n'],
    ['hər iki budaqda artır', iki('try:\n    import yoxdur\n', 'a, b', 'except ImportError:\n', 'a, b')],
    ['@overload gövdəsində artır', 'from typing import overload\n@overload\ndef f(a: int) -> int: ...\ndef f(a, b):\n    return a\n'],
  ]) { const q = ch(m); de(/^parametr: /.test(q), 'əks hal — ' + ad + ': xəbər qalır', q); }
  const C = { 'lib.py': 'class C:\n    def run(self, a):\n        return a\n', 'main.py': 'from lib import C\nC().run(1)\n' };
  let q = hokm(C, { 'lib.py': 'import os\nif os.name:\n    class C:\n        def run(self, a):\n            return a\nelse:\n    class C:\n        def run(self, a, b):\n            return a\n' }); de(!q, 'alternativ siniflərin metodu: dəqiq hökm yoxdur', q);
  q = hokm(C, { 'lib.py': 'class C:\n    def run(self, a, b):\n        return a\n' }); de(/^parametr: /.test(q), 'əks hal — metodda artır: xəbər qalır', q);
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
