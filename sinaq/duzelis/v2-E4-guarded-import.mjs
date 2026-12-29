// E4: «try» altında olan idxal (try: from .x import y / except ImportError: …; try { require('./x') } catch {}) pozulanda proqram ehtiyat yolla gedir:
// bu, dəqiq qırıq (✖, 2 kodu) yox, «!» xəbərdarlığıdır. Qorunmayan idxal əvvəlki kimi dəqiq qırıqdır
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const PAKET = fileURLToPath(new URL('../../', import.meta.url)), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-'));
const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; for (const k of ['NODE_TEST_CONTEXT', 'NODE_OPTIONS', 'TOR_ACIQ']) delete env[k];
let ok = 0, sehv = 0, no = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
// hal: əsas fayllar → dəyişiklik → «bax» nəticəsi
const hal = (ad, esas, deyis, gozle) => { const P = path.join(D, 'p' + (++no)); fs.mkdirSync(P);
  const yaz = (f, m) => { const p = path.join(P, f); if (m === null) return fs.rmSync(p, { force: true }); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
  const is = (...arg) => spawnSync(process.execPath, [path.join(PAKET, 'tor.mjs'), ...arg], { cwd: P, encoding: 'utf8', timeout: 120000, windowsHide: true, env });
  const git = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: P, encoding: 'utf8' });
  for (const [f, m] of Object.entries(esas)) yaz(f, m); git('init', '-q', '.'); git('add', '-A'); git('commit', '-qm', 'ilk');
  if (is('qos', '.').status !== 0) return de(false, ad + ': qoşulmadı');
  for (const [f, m] of Object.entries(deyis)) yaz(f, m); const m = is('bax'), c = (m.stdout ?? '') + (m.stderr ?? '');
  if (gozle === 'dil') { const en = is('diff', '--lang=en').stdout, ru = is('diff', '--lang=ru').stdout; de(/the import is inside "try"/.test(en) && !/idxal|altındadır/.test(en), ad + ': ingiliscə', en); return de(/импорт находится внутри «try»/.test(ru) && !/idxal|altındadır/.test(ru), ad + ': rusca', ru); }
  const deqiq = /^\s+✖ /m.test(c), xeber = /^\s+! /m.test(c), qoruq = /idxal «try» altındadır/.test(c);
  if (gozle === 'xeberdarliq') de(m.status === 0 && !deqiq && xeber && qoruq, ad + ': «!» (dəqiq qırıq deyil), səbəbi deyilir', c);
  else de(m.status === 2 && deqiq && !qoruq, ad + ': dəqiq qırıq (✖, 2 kodu)', c); };
try {
  const PY = "def make_sentinel():\n    return object()\n\ndef other():\n    return 1\n", PY2 = "def other():\n    return 1\n", INIT = '';
  hal('py: try/except ImportError, ad silinib', { 'pkg/__init__.py': INIT, 'pkg/typeutils.py': PY, 'pkg/cache.py': "try:\n    from .typeutils import make_sentinel\n    MISSING = make_sentinel()\nexcept ImportError:\n    MISSING = object()\n" }, { 'pkg/typeutils.py': PY2 }, 'xeberdarliq');
  hal('py: try/except ImportError, fayl silinib', { 'pkg/__init__.py': INIT, 'pkg/typeutils.py': PY, 'pkg/cache.py': "try:\n    from .typeutils import make_sentinel\nexcept ImportError:\n    make_sentinel = None\n" }, { 'pkg/typeutils.py': null }, 'xeberdarliq');
  hal('py: except ModuleNotFoundError', { 'pkg/__init__.py': INIT, 'pkg/typeutils.py': PY, 'pkg/cache.py': "try:\n    from .typeutils import make_sentinel\nexcept ModuleNotFoundError:\n    make_sentinel = None\n" }, { 'pkg/typeutils.py': null }, 'xeberdarliq');
  hal('py: boş except', { 'pkg/__init__.py': INIT, 'pkg/typeutils.py': PY, 'pkg/cache.py': "try:\n    from .typeutils import make_sentinel\nexcept Exception:\n    make_sentinel = None\n" }, { 'pkg/typeutils.py': PY2 }, 'xeberdarliq');
  hal('py: qorunmayan idxal', { 'pkg/__init__.py': INIT, 'pkg/typeutils.py': PY, 'pkg/cache.py': "from .typeutils import make_sentinel\nMISSING = make_sentinel()\n" }, { 'pkg/typeutils.py': PY2 }, 'deqiq');
  hal('py: except ValueError idxalı qorumur', { 'pkg/__init__.py': INIT, 'pkg/typeutils.py': PY, 'pkg/cache.py': "try:\n    from .typeutils import make_sentinel\nexcept ValueError:\n    make_sentinel = None\n" }, { 'pkg/typeutils.py': PY2 }, 'deqiq');
  hal('py: eyni ad həm qorunan, həm qorunmayan idxalda', { 'pkg/__init__.py': INIT, 'pkg/typeutils.py': PY, 'pkg/cache.py': "from .typeutils import make_sentinel\ntry:\n    from .typeutils import make_sentinel\nexcept ImportError:\n    pass\n" }, { 'pkg/typeutils.py': PY2 }, 'deqiq');
  hal('py: try içindəki funksiyanın idxalı qorunmur', { 'pkg/__init__.py': INIT, 'pkg/typeutils.py': PY, 'pkg/cache.py': "try:\n    def f():\n        from .typeutils import make_sentinel\n        return make_sentinel()\nexcept ImportError:\n    f = None\n" }, { 'pkg/typeutils.py': PY2 }, 'deqiq');
  hal('py: except ImportError: raise — ehtiyat yol yoxdur', { 'pkg/__init__.py': INIT, 'pkg/typeutils.py': PY, 'pkg/cache.py': "try:\n    from .typeutils import make_sentinel\nexcept ImportError:\n    raise RuntimeError('typeutils lazımdır')\n" }, { 'pkg/typeutils.py': PY2 }, 'deqiq');
  hal('py: with suppress(ImportError)', { 'pkg/__init__.py': INIT, 'pkg/typeutils.py': PY, 'pkg/cache.py': "from contextlib import suppress\nmake_sentinel = None\nwith suppress(ImportError):\n    from .typeutils import make_sentinel\n" }, { 'pkg/typeutils.py': PY2 }, 'xeberdarliq');
  hal('py: with suppress(ValueError) qorumur', { 'pkg/__init__.py': INIT, 'pkg/typeutils.py': PY, 'pkg/cache.py': "from contextlib import suppress\nwith suppress(ValueError):\n    from .typeutils import make_sentinel\n" }, { 'pkg/typeutils.py': PY2 }, 'deqiq');
  hal('səbəbin tərcüməsi', { 'pkg/__init__.py': INIT, 'pkg/typeutils.py': PY, 'pkg/cache.py': "try:\n    from .typeutils import make_sentinel\nexcept ImportError:\n    make_sentinel = None\n" }, { 'pkg/typeutils.py': PY2 }, 'dil');
  const JS = "exports.fast = () => 1;\nexports.other = () => 2;\n", JS2 = "exports.other = () => 2;\n";
  hal('js: try { require } catch, fayl silinib', { 'lib/fast.js': JS, 'lib/a.js': "let fast = null;\ntry { fast = require('./fast'); } catch { fast = null; }\nexports.f = () => (fast ? fast.other() : 0);\n" }, { 'lib/fast.js': null }, 'xeberdarliq');
  hal('js: try { require().ad } catch, ad silinib', { 'lib/fast.js': JS, 'lib/a.js': "let fast;\ntry { fast = require('./fast').fast; } catch (e) { fast = () => 0; }\nexports.f = () => fast();\n" }, { 'lib/fast.js': JS2 }, 'xeberdarliq');
  hal('js: qorunmayan require, fayl silinib', { 'lib/fast.js': JS, 'lib/a.js': "const fast = require('./fast');\nexports.f = () => fast.other();\n" }, { 'lib/fast.js': null }, 'deqiq');
  hal('js: catch { throw } — ehtiyat yol yoxdur', { 'lib/fast.js': JS, 'lib/a.js': "let fast;\ntry { fast = require('./fast'); } catch (e) { throw new Error('fast lazımdır'); }\nexports.f = () => fast.other();\n" }, { 'lib/fast.js': null }, 'deqiq');
  hal('js: catch { if (…) throw e } şərtlidir', { 'lib/fast.js': JS, 'lib/a.js': "let fast = null;\ntry { fast = require('./fast'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e }\nexports.f = () => (fast ? fast.other() : 0);\n" }, { 'lib/fast.js': null }, 'xeberdarliq');
  hal('js: try/finally (catch yoxdur) qorumur', { 'lib/fast.js': JS, 'lib/a.js': "let fast;\ntry { fast = require('./fast'); } finally { exports.ok = 1; }\nexports.f = () => fast.other();\n" }, { 'lib/fast.js': null }, 'deqiq');
} catch (e) { de(false, 'sınaq özü çökdü', e?.stack ?? e); } finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exit(sehv ? 1 : 0);
