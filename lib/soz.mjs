// Sözlə axtarış: «sifarişin ləğvi» → hansı hüceyrələr. Adlar, şərhlər və mətnlər üzrə; Azərbaycanca, rusca, ingiliscə (latına çevrilib kökə görə tutuşdurulur).
const RU = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts', ч: 'c', ш: 's', щ: 's', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya' }, AZ = { ə: 'e', ı: 'i', ö: 'o', ü: 'u', ş: 's', ç: 'c', ğ: 'g', i̇: 'i' };
export const sade = s => s.toLowerCase().replace(/i̇/g, 'i').replace(/[а-яёəıöüşçğ]/g, c => RU[c] ?? AZ[c] ?? c).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const sozler = s => sade(s.replace(/([a-z\d])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')).split(/[^a-z\d]+/).filter(x => x.length > 1);
const BOS = new Set('bir bu ve ile ucun olan kimi the and for with from this that what how to of in on is it a an i na po dlya cto kak ne da net'.split(' '));
const kok = w => (w.length > 5 ? w.slice(0, Math.max(5, Math.ceil(w.length * 0.7))) : w);
export function axtar(S, sorgu, n = 12) { const Q = [...new Set(sozler(sorgu).filter(w => !BOS.has(w)))]; if (!Q.length) return []; const D = [], df = new Map(), F = S.F;
  for (const [f, x] of F) x.o.h.forEach((h, i) => { const m = new Map(), qat = (s, g) => { for (const w of sozler(s)) m.set(w, Math.max(m.get(w) ?? 0, g)); }; qat(h.ad, i ? 3 : 2); if (!i) qat(f, 2); if (h.qeyd) qat(h.qeyd, 1.6); D.push([x.keys[i], m]); });
  const yer = new Map(D.map((d, i) => [d[0], i])); for (const [f, x] of F) for (const r of x.o.r) if (r[1] === 's') { const m = D[yer.get(x.keys[r[0]])][1]; for (const w of sozler(r[2])) if (!m.has(w)) m.set(w, 1); }
  const uygun = (w, m) => { let b = 0; const k = kok(w); for (const [x, g] of m) { if (x === w) b = Math.max(b, g); else if (w.length > 3 && x.length > 3 && (x.startsWith(k) || w.startsWith(kok(x)))) b = Math.max(b, g * 0.7); } return b; };
  const H = D.map(([k, m]) => [k, Q.map(w => uygun(w, m))]); Q.forEach((w, i) => df.set(w, H.filter(h => h[1][i]).length));
  return H.map(([k, b]) => ({ k, tut: b.filter(Boolean).length / Q.length, bal: b.reduce((s, g, i) => s + (g ? g * Math.log(1 + D.length / (1 + df.get(Q[i]))) : 0), 0) * (0.5 + b.filter(Boolean).length / Q.length) })).filter(x => x.bal > 0).sort((a, b) => b.bal - a.bal).slice(0, n); }
