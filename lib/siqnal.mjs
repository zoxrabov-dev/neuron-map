// Siqnal: dəyişən hüceyrədən sinirlərlə yayılır və üç cür ölçülür.
//  gəziş — siqnal sinirlər arasında BÖLÜNÜR (min yerə bağlı hüceyrə hər birinə az verir), bir hissəsi hər addımda mənbəyə qayıdır: «bu yer dəyişənə nə qədər yaxındır»
//  tək   — ən güclü bir yol; izah («onu çağırır → ortaq ad …») bu yolla göstərilir
//  ortaq yol — çoxsaylı yolların asılılığı bilinmir, dəlil kimi maksimum güc götürülür.
// Dərs: ehtimalı hər addımda yenidən toplamaq böyük layihədə hər yeri «100 %» edirdi (27 min hüceyrədə pozulan yer ilk 100-də 32-dən 1; indiki üsulla 19).

// yığcam qraf: sətir açarları nömrə olur, sinirlər sıx massivlərdə
export const FL = { ic: 1, sinaq: 2, data: 4, sened: 8, ad: 16, is: 32, hal: 64 };
export function yig(S, halmi = () => false) { if (S.q_) return S.q_; const K = [...S.N.keys()], I = new Map(K.map((k, i) => [k, i])), n = K.length, F = [], FI = new Map(), t = S.tarixce, nd = { say: new Float32Array(n), fl: new Uint8Array(n), f: new Int32Array(n).fill(-1), dey: new Float32Array(n), fdey: new Float32Array(n) };
  K.forEach((k, i) => { const x = S.N.get(k); nd.say[i] = x.say ?? 1; if (x.f) { if (!FI.has(x.f)) { FI.set(x.f, F.length); F.push(x.f); } nd.f[i] = FI.get(x.f); } nd.fl[i] = (x.i ? 1 : 0) | (x.sinaq ? 2 : 0) | (x.data ? 4 : 0) | (x.sened ? 8 : 0) | (x.nov === 'ad' ? 16 : 0) | (/^(fn|metod|cagri)$/.test(x.nov) ? 32 : 0) | (halmi(x) ? 64 : 0); nd.dey[i] = t?.hal?.[k]?.[0] ?? 0; nd.fdey[i] = t?.fayl?.[x.f]?.[0] ?? 0; });
  const off = new Uint32Array(n + 1); let m = 0; K.forEach((k, i) => { off[i] = m; m += S.G.get(k)?.size ?? 0; }); off[n] = m; const to = new Uint32Array(m), w = new Float32Array(m); let e = 0; for (const k of K) for (const [b, x] of S.G.get(k) ?? []) { to[e] = I.get(b); w[e++] = x.w; } return S.q_ = { K, I, F, FI, nd, off, to, w }; }
// dəyişən yerlər: [[nömrə, güc, çıxan sinirlərin gücü]] — onlardan siqnal tam çıxır (sinif → metod da), toxunulan ad güclüdür (cek)
export const kenar = (S, Q, bas, cek = null) => { const R = []; for (const [k, g] of bas) { const i = Q.I.get(k); if (i === undefined) continue; const E = []; for (const [, x] of S.G.get(k) ?? []) E.push(cek ? cek(k, x) : x.wb); R.push([i, g, Float32Array.from(E)]); } return R; };

// Çəki əlaqənin gücüdür. Çıxmayan hissə yenidən mənbələrə qayıdır.
// P cəmi hər addımda 1 qalır. sf=0.5 zəif qonşulara nisbətən çox pay verir.
export function gezis(Q, bas, { a = 0.25, it = 8, sf = 1, iz = null, tol = null } = {}) {
  if (tol !== null && (!Number.isFinite(tol) || tol <= 0)) throw new RangeError("tol");
  if (!(a > 0 && a <= 1 && sf > 0 && Number.isFinite(sf) && Number.isSafeInteger(it) && it >= 0))
    throw new RangeError('Gəzişin parametrləri düzgün deyil');
  const n = Q.K.length, bw = new Map(), p0 = new Map();
  let P = new Float64Array(n), Y = new Float64Array(n), A = [], cem = 0, qaliq = 0;
  const gor = new Uint8Array(n), ceki = z => sf === 1 ? z : sf === 0.5 ? Math.sqrt(z) : z ** sf;
  for (const [k, g, W] of bas) {
    if (!Number.isFinite(g) || g < 0 || !Number.isInteger(k) || k < 0 || k >= n) throw new RangeError('Səhv mənbə');
    if (g > (p0.get(k) ?? 0)) { p0.set(k, g); bw.set(k, W); }
  }
  for (const g of p0.values()) cem += g;
  if (!Number.isFinite(cem)) throw new RangeError("Mənbə cəmi");
  if (!cem) return { P, A, qaliq };
  for (const [k, g] of p0) { P[k] = g / cem; A.push(k); }
  let steps=0;
  for (let i = 0; i < it; i++) {
    let kecen = 0;
    const B = [], qoy = (k, g) => {
      if (!(g > 0)) return;
      if (!gor[k]) { gor[k] = 1; B.push(k); }
      Y[k] += g;
    };
    for (const k of A) {
      const o = Q.off[k], son = Q.off[k + 1], W = bw.get(k);
      let sum = 0;
      for (let j = o; j < son; j++) {
        const v = W ? W[j - o] : Q.w[j];
        if (!Number.isFinite(v) || v < 0) throw new RangeError('Əlaqə gücü yanlışdır');
        sum += ceki(v);
      }
      if (!Number.isFinite(sum)) throw new RangeError("Çəki cəmi");
      if (!sum) continue;
      const vahid = P[k] / Math.max(1, sum);
      for (let j = o; j < son; j++) {
        const x = vahid * ceki(W ? W[j - o] : Q.w[j]);
        qoy(Q.to[j], (1-a) * x);
        kecen += x;
      }
    }
    const qayit = a + (1-a) * Math.max(0, 1-kecen);
    for (const k of p0.keys()) qoy(k, qayit * p0.get(k) / cem);
    qaliq = 0;
    for (const k of A) { if (!gor[k]) qaliq += P[k]; }
    for (const k of B) { qaliq += Math.abs(Y[k] - P[k]); gor[k] = 0; }
    for (const k of A) P[k] = 0;
    [P, Y] = [Y, P]; A = B;
    if (iz) iz({ addim: i + 1, cem: A.reduce((s,k) => s + P[k], 0), qaliq, qayit });
    steps++;
    // Sabit mənbə və sabit keçid matrisi üçün qalıqdan sonrakı L1 xətası.
    if (tol !== null && (1-a)*qaliq/a <= tol) break;
  }
  const bound=steps ? (1-a)*qaliq/a : 2;
  return tol === null ? {P,A,qaliq} : {P,A,qaliq,steps,bound,converged:bound<=tol};
}

// ən güclü tək yol (Dijkstra) → { tek, der (addım sayı), ata, sin (gələn sinir), sira }
export function enGuc(Q, bas, { hedd = 0.0005, enCox = Infinity /* sabit hədd olmaz: böyük layihədə siqnal pozulan yerə çatmamış kəsilirdi */ } = {}) { const n = Q.K.length, tek = new Float64Array(n), der = new Uint8Array(n), bit = new Uint8Array(n), ata = new Int32Array(n).fill(-1), sin = new Int32Array(n).fill(-1), H = [], sira = [], bw = new Map(bas.map(b => [b[0], b[2]]));
  const ust = (x,y) => x[0] > y[0] || (x[0] === y[0] && Q.K[x[1]] < Q.K[y[1]]);
  const at = (k, p) => { let i = H.length; H.push([p, k]); while (i) { const j = (i - 1) >> 1; if (!ust(H[i],H[j])) break; [H[i], H[j]] = [H[j], H[i]]; i = j; } }, al = () => { const t = H[0], s = H.pop(); if (H.length) { H[0] = s; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < H.length && ust(H[l],H[m])) m = l; if (r < H.length && ust(H[r],H[m])) m = r; if (m === i) break; [H[i], H[m]] = [H[m], H[i]]; i = m; } } return t; };
  for (const [k, g] of bas) if (g > tek[k]) { tek[k] = g; at(k, g); }
  while (H.length && sira.length < enCox) { const [p, k] = al(); if (bit[k] || tek[k] > p) continue; bit[k] = 1; sira.push(k); const o = Q.off[k], W = bw.get(k); for (let j = o; j < Q.off[k + 1]; j++) { const b = Q.to[j]; if (bit[b]) continue; const g = p * (W ? W[j - o] : Q.w[j]); if (g >= hedd && g > tek[b]) { tek[b] = g; der[b] = Math.min(255, der[k] + 1); ata[b] = k; sin[b] = j; at(b, g); } } }
  return { tek, der, ata, sin, sira, bit, bw }; }
// Köhnə API adı saxlanıb. Üst-üstə düşən yollar müstəqil sübut sayılmır.
export function ucYol(Q, R) { return k => Math.min(1, R.tek[k]); }

// köhnə çağırış forması: hər yetişən hüceyrə → { k, p, d, n, yol }
export function yay(S, bas, { hedd = 0.004, cek = null } = {}) { const Q = yig(S), B = kenar(S, Q, bas, cek), R = enGuc(Q, B, { hedd }), u = ucYol(Q, R), bs = new Set(B.map(b => b[0])); return R.sira.filter(i => !bs.has(i)).map(i => ({ k: Q.K[i], p: u(i), tek: R.tek[i], d: R.der[i], n: S.N.get(Q.K[i]) })).sort((a, b) => b.p - a.p).map(x => Object.defineProperty(x, 'yol', { get: () => yolu(S, Q, R, Q.I.get(x.k)) })); }
// izah: dəyişən yerdən bura gələn zəncir → [[haradan, hara, sinirin növü, səbəb, güc]]
export function yolu(S, Q, R, i) { const y = []; let x = i; while (R.ata[x] >= 0) { const a = R.ata[x], e = S.G.get(Q.K[a]).get(Q.K[x]); let g = e.n[0]; for (const z of e.n) if (z[1] > g[1]) g = z; y.unshift([Q.K[a], Q.K[x], g[0], g[2], R.bw.get(a)?.[R.sin[x] - Q.off[a]] ?? e.w]); x = a; } return y; }
