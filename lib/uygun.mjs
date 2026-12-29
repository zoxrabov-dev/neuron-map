// Tor özünü layihəyə uyğunlaşdırır və özünü yoxlayır. Sual-cavab layihənin öz git keçmişindən gəlir:
// «bu yazıda A dəyişib — tor onunla birlikdə dəyişən B-ni deyərdimi?» Heç bir sınaq işləmir, layihənin faylı dəyişmir.
//  öyrənmə  — köhnə yazılardan; imtahan — ən yeni dörddə birindən (öyrənməyə düşmür). İmtahanda hazır çəkilərdən yaxşı deyilsə, işlədilmir.
//  təkrar   — layihə böyüyəndə və ya yeni yazılar yığılanda (vaxtidir), özü.
import { yig, kenar } from './siqnal.mjs'; import { elametler, proqnoz, isSinaq, ARTAN, HEDD } from './beyin.mjs'; import { temizQ, cekTemiz, indeks, vektor, kodmu } from './uygun-bax.mjs'; export { temizQ, indeks, vektor }; import { NEYRON, isle, oyret } from './neyron.mjs'; import { gecmis } from './gecmis.mjs';
export const VERSIYA = 3, KEC = ['isti yer', 'birgə yer', 'birgə fayl', 'birgə iz', 'birgə sıra', 'fayl sırası'], ILK = [10, 20, 50, 100, 200, 400];
const soz = n => n.nov !== 'ad' && n.i && !n.sinaq && !n.sened && !n.data;
// imtahan və öyrənmə üçün nümunələr: hər yazıdan bir başlanğıc, onunla birgə dəyişənlər hədəfdir; yalnız o yazıdan ƏVVƏLKİ keçmiş görünür
// (faylın neçə dəfə dəyişdiyi də: ümumi saydan o yazı və sonrakılar çıxılır)
export function numuneler(S, Q, H, { say, son, C }) { const R = [], kod = i => soz(S.N.get(Q.K[i])), fdey = Float32Array.from(Q.nd.fdey), fs = Float32Array.from(Q.F, () => 0), Q2 = { ...Q, nd: { ...Q.nd, fdey } }; let z = 0;
  for (let a = 0; a < H.length && R.length < say && Date.now() < son; a++) { const U = H[a].u.filter(kod); if (U.length < 2 || U.length > 14) continue; for (; z <= H[a].c; z++) if (C[z].F.length <= 25) for (const f of C[z].F) if (Q.FI.has(f)) fs[Q.FI.get(f)]++; for (let i = 0; i < fdey.length; i++) if (Q.nd.f[i] >= 0) fdey[i] = Math.max(0, Q.nd.fdey[i] - fs[Q.nd.f[i]]);
    const b = U[a % U.length], T = new Set(U.filter(i => i !== b)), V = vektor(elametler, Q2, kenar(S, Q, [[Q.K[b], 1]], cekTemiz(null)), H.slice(a + 1)); R.push({ a, b, T, V }); } return R; }
const telim = R => { const X = [], Y = [], g = []; for (const r of R) { const s = 1 / Math.sqrt(1 + r.T.size), L = [...r.V].sort((a, b) => b[1][3] - a[1][3]); L.forEach(([i, v], z) => { const y = r.T.has(i); if (!y && z >= 150 && z % 40) return; X.push(v); Y.push(y ? 1 : 0); g.push(y || z < 150 ? s : 40 * s); }); } return { X, Y, g }; };
export const BAS = S => [...(S?.neyron?.yer ?? NEYRON.yer), 0, 0, 0, 0, 0, 0]; const ART = () => [...ARTAN.yer, 1, 1, 1, 1, 1, 1];
export const ogren = (R, bas = BAS(), son = Infinity) => { const { X, Y, g } = telim(R); return Y.filter(Boolean).length >= 30 ? oyret(X, Y, { g, l2: 60, evvel: bas, artan: ART(), dovr: 12, son }) : null; };
// → hər hədəf neçəncidir (tapılmayan — Infinity)
// vaxt bitəndə döngələr bununla kəsilir
const VAXT = Symbol('vaxt');
// Həqiqi proqnozda süzülmüş, birləşdirilmiş və kəsilmiş siyahını ölç.
// Vektor təlimində eyni bala sabit açar ardıcıllığı tətbiq olunur.
export const siralar = (R,W,son=Infinity) => R.flatMap(r => {
  if (Date.now() > son) throw VAXT;
  const sira = new Map();
  if (r.goster) {
    const keys = r.goster(W);
    keys.forEach((i,j) => { if (i !== undefined && !sira.has(i)) sira.set(i,j); });
  } else {
    const p = r.p?.(W) ?? new Map([...r.V].map(([i,v]) => [i,isle(W,v)]));
    const keys = [...p].filter(([,x])=>Number.isFinite(x) && x >= HEDD.yer)
      .sort(([i,x],[j,y])=>y-x || (i<j ? -1 : i>j ? 1 : 0));
    keys.forEach(([i],j) => sira.set(i,j));
  }
  return [...r.T].map(i=>({b:r.b,s:sira.get(i) ?? Infinity}));
});
const orta = L => L.reduce((s, x) => s + Math.log2(1 + Math.min(x.s, 20_000)), 0) / (L.length || 1), pay = (L, m) => L.filter(x => x.s < m).length / (L.length || 1), hisse = (S, k) => { const f = S.N.get(k).f, i = f.indexOf('/'); return i < 0 ? f : f.split('/').slice(0, 2).join('/').replace(/\/[^/]*\.[^/]*$/, ''); };
export const olcu = S => { let h = 0; for (const n of S.N.values()) if (soz(n)) h++; return { fayl: S.F.size, hisse: h }; };
// saxlanan model bütövdürmü (fayl əl ilə və ya yad layihə ilə gələ bilər)
const eded = x => Number.isFinite(x), menfi = x => eded(x) && x >= 0;
export const modelDuz = M => !!M && M.ver === VERSIYA && typeof M.isleyir === 'boolean' && eded(M.olcu?.hisse) && (!M.isleyir || (Array.isArray(M.yer) && M.yer.length === BAS().length && M.yer.every(eded) && Number.isInteger(M.cox) && M.cox >= HEDD.cox && M.cox <= 400)) && (M.yerler === undefined || (Array.isArray(M.yerler) && M.yerler.every(y => Array.isArray(y) && typeof y[0] === 'string' && menfi(y[1])))) && (M.imtahan === undefined || [M.imtahan?.evvel, M.imtahan?.sonra].every(L => Array.isArray(L) && L.every(menfi)));
export const gecmisDuz = C => (Array.isArray(C) ? C.filter(c => c && typeof c.son === 'string' && [c.F, c.U].every(L => Array.isArray(L) && L.every(x => typeof x === 'string'))) : []);
// layihə xeyli böyüyüb və ya yeni yazılar yığılıb? yeni — son yoxlamadan bəri yazıların sayı
export function vaxtidir(S, M, yeni = 0, sure = Infinity) { if (!M) return 'ilk dəfə'; if (M.yarimciq && sure > (M.sure ?? 0)) /* yarımçıq qalan yalnız daha çox vaxtla təkrarlanır */ return 'əvvəlki dəfə vaxt çatmamışdı'; const o = olcu(S); if (Math.abs(o.hisse - M.olcu.hisse) > 0.15 * M.olcu.hisse + 20) return `layihənin ölçüsü dəyişib (${M.olcu.hisse} → ${o.hisse} hissə)`; return yeni >= Math.max(15, 0.1 * Math.min(300, M.tarix ?? 0)) ? `${yeni} yeni yazı var` : null; }
// imtahan həqiqi proqnozla gedir (sınaqların yolu yazılıbsa, o da hesabdadır). S0 — tarixçəsi imtahan yazılarından əvvəl kəsilmiş şəbəkə, H0 — həmin vaxta qədərki yazılar: köhnə hal da, yeni hal da eyni keçmişi görür
const gorunen = (S0, H0, cox) => r => ({...r, goster(yer) {
  const Q = yig(S0,isSinaq);
  const S = Object.create(S0);
  S.hedd = {...S0.hedd,cox};
  S.ozu = H0 ? {M:{isleyir:true,yer},H:H0} : null;
  return proqnoz(S,[[Q.K[r.b],1]]).yerler.map(o=>Q.I.get(o.k));
}});
const evvelki = S0 => gorunen(S0,null,HEDD.cox);
// öyrəndiyi ən yeni (heç nəyə görə seçilməyən) yazılarda da yaxşı olmalıdır: ilk 50 və ilk 100 azalmır, orta yer pisləşmir, bunlardan biri isə artır
// (ilk 50 onsuz da tamdırsa — orta yer yaxşılaşır). → null (keçdi) | səbəb
export const AZ_HEDEF = 10;
export function redSebebi(y, e) { if (e.length < AZ_HEDEF) return 'yoxlama üçün birgə dəyişən yer azdır'; const artir = [50, 100].some(m => pay(y, m) > pay(e, m)) || (pay(e, 50) === 1 && orta(y) < orta(e)); return [50, 100].every(m => pay(y, m) >= pay(e, m)) && orta(y) <= orta(e) && artir ? null : 'ən yeni yazılarda hazır çəkilərdən yaxşı çıxmadı'; }
// kes(commit) → tarixçəsi həmin yazıdan əvvəl bitən şəbəkə. → { M, C } ; M.isleyir — imtahandan keçib, proqnozda işlədilir
export function uygunlas(kok, S, { kes, kohne = null, tarix = null, sure = 60_000, say = 110 } = {}) { const t0 = Date.now(), C = gecmis(kok, { n: 300, kohne, sure: Math.ceil(sure * 0.6) }), M = { ver: VERSIYA, vaxt: new Date().toISOString(), son: tarix?.son ?? C[0]?.son ?? null, tarix: tarix?.n ?? C.length, olcu: olcu(S), isleyir: false, sure }, son = t0 + sure, bitir = () => { M.ms = Date.now() - t0; return { M, C }; }, yoxla = () => { if (Date.now() > son) throw VAXT; };
  const kesildi = Date.now() - t0 >= sure * 0.6 && (!C.length || C.some(c => c.yarim)); // git keçmişi vaxtında oxunub qurtarmayıb
  // nümunəyə qalan vaxtın 40 %-i: qalanı imtahan üçündür
  yig(S, isSinaq); const Q = temizQ(S), bas = BAS(S), H = indeks(Q, C), bu = Date.now(), nson = bu + Math.max(0, son - bu) * 0.4, R = numuneler(S, Q, H, { say, son: nson, C }), yarim = kesildi || (R.length < say && Date.now() >= nson); M.numune = R.length; if (yarim) M.yarimciq = true; if (R.length < 24) { M.sebeb = yarim ? 'vaxt çatmadı' : 'git keçmişi azdır'; M.yarimciq = yarim; return bitir(); }
  // Ən yeni yazılar nəticə üçündür. Ondan əvvəlki blok model və hədd seçir.
  const n = Math.max(8, Math.floor(R.length/4)), I = R.slice(0,n), A = R.slice(n);
  const cut = Math.max(4, Math.floor(n/2)), test = I.slice(0,cut), cal = I.slice(cut);
  try {
  yoxla(); const W = ogren(A,bas,son); yoxla(); const kesik = I.at(-1).a+1, S0 = kes(C[H[kesik-1].c].son);
  const old = evvelki(S0), learned = cox => gorunen(S0,H.slice(kesik),cox);
  const a0 = siralar(cal.map(old),undefined,son), a1 = W ? siralar(cal.map(learned(HEDD.cox)),W,son) : null;
  if (a1 && orta(a1) < orta(a0)-0.02) { M.isleyir=true; M.yer=W; }
  else M.sebeb = a1 ? 'öyrəndiyi əvvəlkindən yaxşı çıxmadı' : 'öyrənmək üçün nümunə azdır';
  M.cox=HEDD.cox;
  if (M.isleyir && pay(a1,HEDD.cox)<0.9*pay(siralar(cal.map(learned(200)),W,son),200)) M.cox=200;
  const e = siralar(test.map(old),undefined,son), y = W ? siralar(test.map(learned(M.cox)),W,son) : null;
  const f = L => ILK.map(m=>+pay(L,m).toFixed(3));
  M.imtahan={say:test.length,secim:cal.length,telim:A.length,yer:e.length,evvel:f(e),sonra:f(y??e),usul:'cari-qraf-gorunen'};
  const red = M.isleyir ? redSebebi(y, e) : null; if (red) { M.isleyir = false; delete M.yer; M.cox = HEDD.cox; M.sebeb = red; }
  // zəif yerlər: hər nümunə onu görməyən çəkilərlə yoxlanır (imtahandakılar — W, qalanları — o biri yarıdan öyrənən)
  const L = [...(M.isleyir ? a1 : a0)]; if (M.isleyir) for (const t of [0, 1]) { const Wt = ogren(A.filter((_, i) => i % 2 !== t), bas, son) ?? bas; yoxla(); L.push(...siralar(A.filter((_, i) => i % 2 === t), Wt, son)); } else L.push(...siralar(A.map(evvelki(S0)), undefined, son));
  const Z = new Map(); for (const x of L) { const k = hisse(S, Q.K[x.b]), z = Z.get(k) ?? Z.set(k, [0, 0]).get(k); z[1]++; if (x.s < M.cox) z[0]++; } M.yerler = [...Z].filter(([, z]) => z[1] >= 5).map(([k, z]) => [k, +(z[0] / z[1]).toFixed(2), z[1]]).sort((a, b) => a[1] - b[1]);
  } catch (x) { if (x !== VAXT) throw x; M.yarimciq = true; if (!M.imtahan) { M.isleyir = false; delete M.yer; M.sebeb = 'vaxt çatmadı'; } }
  return bitir(); }
export const zeifdir = (S, B) => { const M = S.ozu?.M; if (!M?.yerler) return null; for (const k of B) { if (!S.N.get(k)?.f) continue; const h = hisse(S, k), z = M.yerler.find(y => y[0] === h); if (z && z[1] < 0.5) return z; } return null; };
