// F1 (Python): lüğətdən başqa şey də qaytaran funksiyanın nəticə şəkli açıqdır — açar «qaytarılmır» deyilmir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')); process.env.TOR_EV = path.join(D, 'ev'); process.env.TOR_DIL = 'az';
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
const { qur } = await import('../../lib/sebeke.mjs'), { oxuHamisi } = await import('../../lib/layihe.mjs'), { qiriqlar } = await import('../../lib/qiriq.mjs'), { adlar } = await import('../../lib/gez.mjs');
let say = 0; const sebeke = F => { const kok = path.join(D, 'p' + say++); for (const [f, m] of Object.entries(F)) { fs.mkdirSync(path.dirname(path.join(kok, f)), { recursive: true }); fs.writeFileSync(path.join(kok, f), m); } return qur(oxuHamisi(Object.keys(F).map(yol => ({ yol, metn: F[yol] }))), { fayllar: Object.keys(F), ...adlar(kok, Object.keys(F)) }); };
// dəqiq (✖) hökmlər: köhnə → yeni
const hokm = (F, deyisen) => { const Y = { ...F, ...deyisen }; return qiriqlar(sebeke(F), sebeke(Y), Object.keys(deyisen)).filter(q => q.agir === 3).map(q => q.nov + ': ' + q.metn).join(' | '); };
try {
  const bas = 'def parse(s):\n    if not s:\n        return {"ok": False, "error": "e"}\n';
  const F = { 'p.py': bas + '    return {"ok": True, "value": s, "rest": ""}\n', 'u.py': 'from p import parse\ndef run(s):\n    r = parse(s)\n    return r["value"] + r["rest"]\n' }, ch = m => hokm(F, { 'p.py': bas + m });
  for (const [ad, m] of [['dəyişən', '    out = {"ok": True}\n    out.update(value=s, rest="")\n    return out\n'], ['çağırış', '    return good(s)\n'], ['dict(…)', '    return dict(ok=True, **mk(s))\n'], ['{**başqa}', '    return {**mk(s), "ok": True}\n'],
    ['sıra ifadəsi', '    return {k: s for k in ("value", "rest")}\n'], ['dəyişən açar', '    return {KEY: s, "ok": True}\n'], ['şərti ifadə', '    return good(s) if s else None\n']]) { const q = ch(m); de(!q, ad + ': dəqiq hökm yoxdur', q); }
  for (const [ad, m] of [['yalnız lüğət', '    return {"ok": True, "value": s}\n'], ['lüğət və None', '    if s == 1:\n        return None\n    return {"ok": True, "value": s}\n']]) { const q = ch(m); de(/«rest» qaytarmır/.test(q), 'əks hal — ' + ad + ': düşən açar xəbər verilir', q); }
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
