// İmtahan və proqnoz eyni qəbul qaydasından keçir. Balın ölçüsü məcburiyyəti əvəz etmir.
export const MODEL_VER = '1.1-axin-1';
export function secim(p, limit, mecburi = false) {
  if (!Number.isFinite(p) || p < 0 || p > 1 || !Number.isFinite(limit) || limit < 0)
    throw new RangeError('Etibarsız bal və ya hədd');
  return Boolean(mecburi) || p >= limit; // limit > 1: yalnız məcburi səbəbi olan qalır (v1.0.0-da da belə idi)
}
export const ortaqHedd = (m, ehtiyat) => m == null ? ehtiyat : +Math.max(0.002, m).toFixed(4);
export function ustun(a, b) {
  return b.p - a.p || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0);
}
// Eyni dəlili iki dəfə toplama. Köhnə və yeni tərəfdə güclü bal və məcburi səbəb ayrı saxlanır.
export function birles(A, B) {
  const m = new Map();
  for (const o of [...A, ...B]) {
    const e = m.get(o.k);
    if (!e) { m.set(o.k, o); continue; }
    const u = e.p >= o.p ? e : o;
    const sebeb = e.mecburi ? e : o.mecburi ? o : null;
    m.set(o.k, sebeb ? { ...u, mecburi: true, sebeb: sebeb.sebeb } : u);
  }
  return [...m.values()].sort(ustun);
}

export function ortaqSira(L, guc) {
  const a = [...L].sort((i, j) => guc(j) - guc(i)), r = new Map();
  for (let i = 0, son; i < a.length; i = son) {
    const x = guc(a[i]);
    son = i + 1;
    while (son < a.length && Math.abs(x - guc(a[son])) <= 1e-12 * Math.abs(x)) son++;
    const bal = -Math.log((i + 1 + son) / 2);
    for (let j = i; j < son; j++) r.set(a[j], bal);
  }
  return r;
}
