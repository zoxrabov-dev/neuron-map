// Python fayllarını oxuyur: hamısı bir Python prosesində (oxu_py.py), sinxron. Python yoxdursa və ya fayl oxunmasa — null.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { proqram } from './yerli.mjs';
import { cev } from './dil.mjs';

const SKRIPT = fileURLToPath(new URL('./oxu_py.py', import.meta.url)), YOXLA = 'import sys;sys.exit(0 if sys.version_info>=(3,8) else 3)';
const yadda = new Map();
// '-I': layihənin qovluğundan və mühitindən heç nə yüklənmir; '-S': əlavə paketlər açılmır
const ise = (ad, args, input) => { const py = proqram(ad); return !py ? { status: null } : spawnSync(py, ['-I', '-S', '-X', 'utf8', ...args], { input, maxBuffer: 2 ** 30, windowsHide: true }); };
const tap = py => { if (!yadda.has(py)) yadda.set(py, (py === 'python' ? ['python', 'python3', 'py'] : [py]).find(p => ise(p, ['-c', YOXLA]).status === 0) ?? null); return yadda.get(py); };

// Yalnız sintaksis imkanını ölçür. Mətn import və ya icra edilmir.
// Proses xətası "bu versiya dəstəkləmir" kimi gizlənməməlidir.
export function pySintaksis(metn, python = process.env.TOR_PYTHON || 'python') {
  const py = tap(python);
  if (!py) throw Error('Python oxuyucusu tapılmadı');
  const s = ise(py, ['-c', 'import ast,sys\ntry: ast.parse(sys.stdin.read())\nexcept SyntaxError: print(sys.version_info.minor)'], metn);
  if (s.status !== 0) throw Error('Python sintaksis sınağı başlamadı');
  const cavab = s.stdout.toString('utf8').trim();
  if (cavab && !/^\d+$/.test(cavab)) throw Error('Python sintaksis sınağından gözlənilməz cavab');
  return cavab ? Number(cavab) : null;
}

// oxunmayan fayl səssiz itmir: adı ilə bir dəfə deyilir (stderr — JSON çıxışı pozulmur)
const deyilen = new Set();
function xeberdar(yollar, pyVar) {
  const L = yollar.filter(y => !deyilen.has(y)); if (!L.length) return; for (const y of L) deyilen.add(y);
  const ad = L.slice(0, 4).map(y => `«${y}»`).join(', ') + (L.length > 4 ? ' …' : '');
  process.stderr.write(cev(pyVar ? `DİQQƏT: ${L.length} faylı Python oxuyucusu oxuya bilmədi, sadə üsulla oxundu: ${ad}` : `DİQQƏT: Python 3.8+ tapılmadı, ${L.length} Python faylı sadə üsulla oxundu: ${ad}`) + '\n');
}

export function oxuPy(fayllar, { python = process.env.TOR_PYTHON || 'python' } = {}) {
  if (!fayllar.length) return []; const py = tap(python); if (!py) { xeberdar(fayllar.map(f => f.yol), false); return fayllar.map(() => null); }
  const oxu = F => { const r = ise(py, [SKRIPT], JSON.stringify(F.map(({ yol, metn }) => ({ yol, metn })))); if (r.status === 0) try { const o = JSON.parse(r.stdout.toString('utf8')); if (Array.isArray(o) && o.length === F.length) return o; } catch { /* aşağıda bölünür */ }
    if (F.length === 1) return [null]; const k = F.length >> 1; return [...oxu(F.slice(0, k)), ...oxu(F.slice(k))]; }; // proses çöküb: səbəb olan fayl tək qalana qədər yarı bölünür
  const R = oxu(fayllar); xeberdar(fayllar.filter((f, i) => !R[i]).map(f => f.yol), true); return R;
}
