// `goster`: şəbəkənin canlı səhifəsi (.tor/goster.html) — özünə yetən bir fayl: kənar ünvan, şrift, kitabxana yoxdur.
// Siqnalı səhifənin özü hesablayır, amma ikinci nüsxə yazılmayıb: paketin öz modulları (siqnal, beyin, cap) səhifəyə olduğu kimi qoyulur, cavab hər dəfə «tor sual» ilə tutuşdurulur.
import { dilSec, cev, ceviren } from './dil.mjs'; import { CUMLE, SOZ } from './dil-sozluk.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { gzipSync, gunzipSync } from 'node:zlib';
import { yukle, oxuJson } from './layihe.mjs'; import { hedefTap, hedefAl, proqnoz, isSinaq, yukIs } from './beyin.mjs'; import { NEYRON } from './neyron.mjs'; import { indeks, temizQ } from './uygun-bax.mjs'; import { yig } from './siqnal.mjs'; import { sualYaz } from './cap.mjs'; import { mertebe } from './xerite.mjs'; import { sinaqFayli, sinaqAcar } from './sebeke.mjs'; import { setirAdlari, niyyetAdlari } from './ferq.mjs';

export default async function ({ kok, soz, bay, yaz, bit }) {
  const P = yukle(kok, { yazma: true }); let ilk = null; if (soz.length) { const s = soz.join(' '), H = hedefAl(P.S, s); if (!H || H.yoxdur) return bit(`Belə yer tapmadım: ${s}${H ? ` (${H.yoxdur})` : ''}`); ilk = { ad: H.sozle?.length === 1 ? H.sozle[0] : H.ad, bas: H.bas, tox: toxunan(P.S, H, s, bay.ne) }; } // «tor goster <yer | söz> [--ne="nəyi dəyişirəm"]» — səhifə o siqnalla açılır
  const r = sehifeQur(P, { ilk }), f = path.join(kok, '.tor', 'goster.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.yeni', r.html); fs.renameSync(f + '.yeni', f);
  yaz(`TOR · şəbəkənin səhifəsi: ${f} (${(Buffer.byteLength(r.html) / 1e6).toFixed(1).replace('.', ',')} MB)\n  ${r.say.fayl} fayl, ${r.say.funksiya} funksiya, ${r.say.is} iş. Bir fayldır, telefonda da, kompüterdə də internetsiz açılır.\n  ${r.yoxlama.metn}${r.kesilen.length ? `\n  Səhifəyə sığmayan: ${r.kesilen.join('; ')}.` : ''}`);
}
// «tor sual»dakı kimi: sətir aralığında («fayl:12-40») və niyyətdə (--ne) adı çəkilən sinirlər güclənir → [[hüceyrə, [adlar]]]
function toxunan(S, H, s, ne) { const T = new Map(), m = s.match(/:(\d+)(?:-(\d+))?$/); if (m) for (const [k] of H.bas) T.set(k, setirAdlari(S, k, +m[1], +(m[2] ?? m[1]))); if (typeof ne === 'string') for (const [k] of H.bas) { const A = niyyetAdlari(S, k, ne); if (A.size) T.set(k, new Set([...(T.get(k) ?? []), ...A])); } return T.size ? [...T].map(([k, A]) => [k, [...A]]) : null; }
// az deyilsə: səhifəyə kiçik tərcüməçi qoşulur, ekrana düşən hər torun öz sözünü çevirir; fayl və funksiya adlarına toxunmur
const dilli = h => { const d = dilSec(), n = d === 'en' ? 1 : d === 'ru' ? 2 : 0; if (!n) return h; const q = L => JSON.stringify(L.map(x => [x[0], x[n], x[n]])).replace(/</g, '\\u003c'), k = `<script>(() => { const SZ = ${q(SOZ)}, T = new Map(SZ.map(x => [x[0], x[1]])), C = (${ceviren})(${q(CUMLE)}, SZ), c = s => C(s, '${d}'), AT = ['aria-label', 'placeholder', 'title'], bax = new WeakSet();
  const ad = e => e.closest('h1, #ad') || (e.closest('b') && !e.closest('.m h2')) || e.closest('#p h2, #tap b'), mn = t => { const e = t.parentElement; if (!e || /^(SCRIPT|STYLE)$/.test(e.tagName) || ad(e)) return; const v = t.data, b = v.trim(); if (!b) return; const y = e.closest('.serh') ? (T.has(b) ? v.replace(b, T.get(b)) : v) : c(v); if (y !== v) t.data = y; };
  const el = e => { if (e.nodeType === 3) return mn(e); if (e.nodeType !== 1) return; for (const x of [e, ...e.querySelectorAll('[aria-label], [placeholder], [title]')]) for (const a of AT) { const v = x.getAttribute(a), y = v && !x.classList.contains('f') ? c(v) : v; if (y !== v) x.setAttribute(a, y); } const w = document.createTreeWalker(e, 4), L = []; while (w.nextNode()) L.push(w.currentNode); L.forEach(mn); };
  new MutationObserver(R => { for (const r of R) for (const e of r.type === 'characterData' ? [r.target] : r.addedNodes) el(e); }).observe(document.body, { childList: true, subtree: true, characterData: true }); el(document.body); })();</script>`;
  return h.replace('<html lang="az">', `<html lang="${d}">`).replace('əlaqə şəbəkəsi</title>', cev('əlaqə şəbəkəsi') + '</title>').replace('content:"adları göster"', `content:"${cev('adları göster')}"`).replace('content:"yığ"', `content:"${cev('yığ')}"`).replace('<script id="yuk"', () => k + '\n<script id="yuk"'); };
export function gosterHtml(P, { baslıq, ...secim } = {}) { return sehifeQur(P, { baslıq, ...secim }).html; }

// ---- 1. Mühərrik: paketin öz modulları idxalları ilə birlikdə bir mətnə yığılır ----
const LAZIM = { './siqnal.mjs': [], './soz.mjs': ['sade'], './beyin.mjs': ['proqnoz', 'hedefTap', 'altlar', 'isSinaq', 'yukIs', 'gucAd', 'GIZLI', 'HEDD'], './cap.mjs': ['niye', 'BAG', 'GIZ'] };
export function muherrikYaz() {
  const D = new Map(), sira = [], al = ad => { if (D.has(ad)) return D.get(ad); const m = { no: 'M' + D.size, ver: new Set(LAZIM[ad]), bas: [] }; D.set(ad, m);
    // idxal → qonşu modulun adları; Node-un öz modulu (fs) brauzerdə yoxdur, yerinə boş YAD qoyulur (çəkilər səhifədə məlumatla gəlir)
    m.metn = fs.readFileSync(new URL(ad, import.meta.url), 'utf8').replace(/^#!.*/, '').replace(/\bimport\s+([^'"()]+?)\s+from\s+['"]([^'"]+)['"]\s*;?/g, (t, ne, hara) => { const x = hara.startsWith('./') ? al(hara) : null, menbe = x?.no ?? 'YAD', ic = (ne.match(/\{([^}]*)\}/)?.[1] ?? '').split(',').map(s => s.trim().split(/\s+as\s+/)).filter(s => s[0]), tek = ne.replace(/\{[^}]*\}/, '').replace(/,/g, ' ').trim(); if (tek) m.bas.push(`const ${tek.replace(/^\*\s*as\s+/, '')} = ${menbe};`); for (const [a] of ic) x?.ver.add(a); if (ic.length) m.bas.push(`const { ${ic.map(([a, b]) => (b ? `${a}: ${b}` : a)).join(', ')} } = ${menbe};`); return ''; })
      .replace(/\bimport\.meta\.url\b/g, "'file:///'").replace(/\bexport\s+default\s+/g, 'const esas_ = ').replace(/\bexport\s+(?=(async\s+)?(const|let|var|function|class)\b)/g, '').replace(/\bexport\s*\{[^}]*\}\s*;?/g, ''); sira.push(m); return m; };
  const N = Object.keys(LAZIM).map(ad => [al(ad), LAZIM[ad]]);
  return ["const YAD = new Proxy(() => YAD, { get: (h, k) => (k === Symbol.toPrimitive ? () => '{}' : YAD), apply: () => YAD, construct: () => ({}) });", ...sira.map(m => `const ${m.no} = (() => { ${m.bas.join(' ')}\n${m.metn}\nreturn { ${[...m.ver].map(a => `${a}: typeof ${a} === 'undefined' ? undefined : ${a}`).join(', ')} }; })();`), `const M = { ${N.flatMap(([m, L]) => L.map(a => `${a}: ${m.no}.${a}`)).join(', ')} };`].join('\n');
}

// ---- 2. Yığcam yazı: hüceyrələr və sinirlər ədəd axınlarına çevrilir; güclər tam dəqiqdir, sıra dəyişmir ----
const yazici = () => { let B = Buffer.allocUnsafe(1 << 14), n = 0; const u = x => { if (n + 10 > B.length) { const C = Buffer.allocUnsafe(2 * B.length); B.copy(C, 0, 0, n); B = C; } while (x > 127) { B[n++] = (x % 128) | 128; x = Math.floor(x / 128); } B[n++] = x; }; return { u, z: x => u(x < 0 ? -2 * x - 1 : 2 * x), al: () => B.subarray(0, n) }; };
const nomre = () => { const m = new Map(); return { no: x => { let r = m.get(x); if (r === undefined) m.set(x, (r = m.size)); return r; }, L: () => [...m.keys()] }; };
export function sebekeYig(S, { gizli = null, serh = Infinity, zeif = 0, elave = {} } = {}) {
  const tam = new Set(elave.ilk?.tox?.map(t => t[0])); // bu hüceyrələrin sinir adları bütöv yazılır: güclənmə ada görədir
  const Y = Array.from({ length: 16 }, yazici), [hs, hn, ha, hb, hp, hy, hf, es, eh, eb, en, ew, e2, ea, ir, is] = Y, no = new Map(), dugun = [], hnov = nomre(), snov = nomre(), kes = { sinir: 0, serh: 0 };
  // hüceyrələr: fayl-fayl, sonra ortaq ad düyünləri və ayrıca «iş»lər
  const K = { f: [], o: [], ad: [], serh: [], ek: [], ist: {} }; for (const [f, x] of S.F) { K.f.push(f); K.o.push([x.o.dil, x.o.i ?? [], x.o.kor ?? []]); hs.u(x.o.h.length); let a = 1; x.o.h.forEach((h, i) => { const n = S.N.get(x.keys[i]); no.set(n.k, dugun.length); dugun.push(n); K.ad.push(h.ad); let s = h.qeyd ?? ''; if (s.length > serh && i) { s = serh < 20 ? '' : s.slice(0, serh) + '…'; kes.serh++; } if (s) K.serh.push(s); hn.u(hnov.no(h.nov)); ha.z(h.a - a); a = h.a; hb.z(h.b - h.a); if (i) hp.u(i - h.ata); hy.u(h.say === undefined ? 0 : h.say + 1); hf.u((n.sinaq ? 1 : 0) + (n.sened ? 2 : 0) + (n.data ? 4 : 0) + (n.giris ? 8 : 0) + (s ? 16 : 0)); }); }
  for (const n of S.N.values()) if (!no.has(n.k)) { no.set(n.k, dugun.length); dugun.push(n); K.ek.push(n.nov === 'ad' ? [n.tip, n.ad, n.say ?? 0] : [0, n.ad, n.say ?? 0, n.f ?? null]); }
  // işlər: hüceyrələr ilk göründüyü sıra ilə nömrələnir — sıra itmir, ədədlər kiçik qalır
  const rutbe = new Map(), H = new Map(), isK = [...S.isler.keys()]; isK.forEach((q, i) => { for (const k of S.isler.get(q)) { if (!rutbe.has(k)) rutbe.set(k, rutbe.size); (H.get(k) ?? H.set(k, []).get(k)).push(i); } }); ir.u(rutbe.size); let e0 = 0; for (const k of rutbe.keys()) { ir.z(no.get(k) - e0); e0 = no.get(k); } is.u(isK.length); for (const [k, s] of S.isler) { is.u(no.get(k)); is.u(s.size); let e = 0; for (const r of [...s].map(x => rutbe.get(x)).sort((a, b) => a - b)) { is.u(r - e); e = r; } }
  // güclərin və ortaq adların lüğəti: ən çox işlənən — ən qısa nömrə
  const wS = new Map(), aS = new Map(), art = (m, k) => m.set(k, (m.get(k) ?? 0) + 1), adli = (z, k) => (!gizli || gizli.has(z[0]) || tam.has(k)) && typeof z[2] === 'string' && z[2] !== '', qisa = (s, k) => (s.length > 60 && !tam.has(k) ? s.slice(0, 60) : s), L = dugun.map(n => { const A = []; for (const x of S.G.get(n.k) ?? []) if (no.has(x[0])) { if (x[1].wb < zeif && x[1].n[0][0] !== 'yol') kes.sinir++; else A.push(x); } return A; });
  // «iş bu hüceyrədən keçir» sinirləri (yarıdan çoxu) ayrıca yazılmır: işlərin siyahısından bərpa olunur
  const blok = L.map((A, ni) => { let q = A.length; while (q && A[q - 1][1].n.length === 1 && A[q - 1][1].n[0][0] === 'yol') q--; if (q === A.length) return 0; const w = A[q][1].w, k = dugun[ni].k, ozu = new Set(A.slice(0, q).map(x => x[0])), G = (H.get(k) ?? []).map(i => isK[i]).filter(x => x !== k && !ozu.has(x)), eyni = B => B.length === A.length - q && B.every((x, j) => x === A[q + j][0]); if (!A.slice(q).every(([, e]) => e.w === w && e.wb === w && e.n[0][1] === w && !e.n[0][2])) return 0; const tip = eyni(G) ? 1 : eyni(G.filter(x => S.N.get(x).f === dugun[ni].f)) ? 2 : 0; if (tip) A.length = q; return tip && [tip, w]; });
  L.forEach((A, i) => { if (blok[i]) art(wS, blok[i][1]); for (const [, e] of A) { if (e.w !== e.wb && e.w) art(wS, e.w); if (e.wb !== e.n[0][1]) art(wS, e.wb); for (const z of e.n) { art(wS, z[1]); if (adli(z, dugun[i].k)) art(aS, qisa(z[2], dugun[i].k)); } } });
  const cox = m => [...m].sort((a, b) => b[1] - a[1]).map(x => x[0]), W = cox(wS), A2 = cox(aS), wi = new Map(W.map((x, i) => [x, i])), ai = new Map(A2.map((x, i) => [x, i + 1]));
  L.forEach((A, i) => { const b = blok[i]; es.u(A.length * 3 + (b ? b[0] : 0)); if (b) es.u(wi.get(b[1])); let e = i; for (const [k, s] of A) { const x = no.get(k), c = s.w === s.wb ? 0 : s.w === 0 ? 1 : 2, d = s.wb === s.n[0][1] ? 0 : 1; eh.z(x - e); e = x; eb.u((s.n.length - 1) * 6 + c * 2 + d); if (c === 2) e2.u(wi.get(s.w)); if (d) e2.u(wi.get(s.wb)); for (const z of s.n) { en.u(snov.no(z[0])); ew.u(wi.get(z[1])); ea.u(adli(z, dugun[i].k) ? ai.get(qisa(z[2], dugun[i].k)) : 0); } } });
  const t = S.tarixce, tar = (m, nom) => Object.entries(m ?? {}).flatMap(([k, x]) => (nom(k) === undefined ? [] : [[nom(k), ...x]])); Object.assign(K, { hn: hnov.L(), sn: snov.L(), sad: A2, tar: t ? [tar(t.fayl, k => no.get(k)), tar(t.hal, k => no.get(k))] : null, neyron: S.neyron ?? NEYRON, hedd: S.hedd ?? null, ozu: S.ozu?.M?.isleyir ? { M: { isleyir: true, yer: S.ozu.M.yer }, H: S.ozu.H ??= (yig(S, isSinaq), indeks(temizQ(S), S.ozu.C())) } : null }, elave);
  const paket = () => { const B = [Buffer.from(JSON.stringify(K)), Buffer.from(new Float64Array(W).buffer), ...Y.map(y => y.al())], bas = Buffer.alloc(4 + 4 * B.length); bas.writeUInt32LE(B.length, 0); B.forEach((b, i) => bas.writeUInt32LE(b.length, 4 + 4 * i)); return Buffer.concat([bas, ...B]); };
  let xam = paket(); const ac = [...sebekeAc(xam).N.keys()]; dugun.forEach((n, i) => { if (ac[i] !== n.k) K.ist[i] = n.k; }); if (Object.keys(K.ist).length) xam = paket(); return { xam, kes }; // açarı ümumi qayda ilə bərpa olunmayan hüceyrə açarı ilə yazılır
}

// Yığcam yazı → şəbəkə. Səhifədə də, burada tutuşduranda da eyni bu funksiya işləyir (kənar heç nəyə söykənmir). Sinirlər sıx massivlərdə qalır, soruşulanda oxunur: 400 min siniri telefonda obyektə çevirmək donma olardı.
export function sebekeAc(B) {
  const D = new DataView(B.buffer, B.byteOffset, B.byteLength), X = []; for (let i = 0, say = D.getUint32(0, true), p = 4 + 4 * say; i < say; i++) { const u = D.getUint32(4 + 4 * i, true); X.push(B.subarray(p, p + u)); p += u; }
  const oxu = b => { let p = 0; const u = () => { let r = 0, s = 1, c; do { c = b[p++]; r += (c & 127) * s; s *= 128; } while (c > 127); return r; }; return { u, z: () => { const x = u(); return x % 2 ? -(x + 1) / 2 : x / 2; } }; };
  const K = JSON.parse(new TextDecoder().decode(X[0])), W = new Float64Array(new Uint8Array(X[1]).buffer), [hs, hn, ha, hb, hp, hy, hf, es, eh, eb, en, ew, e2, ea, ir, is] = X.slice(2).map(oxu);
  const N = new Map(), F = new Map(), ac = [], fi = [], qoy = (k, d, f) => { k = K.ist[ac.length] ?? k; d.k = k; ac.push(k); fi.push(f); N.set(k, d); return k; }; let si = 0;
  K.f.forEach((f, fn) => { const c = hs.u(), h = [], keys = [], tek = new Map(); let a = 1; for (let i = 0; i < c; i++) { const nov = K.hn[hn.u()]; a += ha.z(); const b = a + hb.z(), ata = i ? i - hp.u() : -1, s = hy.u(), bq = hf.u(), ad = K.ad[ac.length]; let k = f; if (i) { const zen = [ad]; for (let x = ata; x > 0; x = h[x].ata) zen.unshift(h[x].ad); k = f + '#' + zen.join('.'); const t = tek.get(k) ?? 0; tek.set(k, t + 1); if (t) k += '~' + (t + 1); }
    const d = { k, f, i, ad, nov, a, b, ata: i ? keys[ata] : null, say: s ? s - 1 : undefined }; if (bq & 1) d.sinaq = true; if (bq & 2) d.sened = true; if (bq & 4) d.data = true; if (bq & 8) d.giris = true; if (bq & 16) d.qeyd = K.serh[si++]; h.push({ ad, nov, a, b, ata, say: d.say }); keys.push(qoy(k, d, fn)); } const [dil, im, kor] = K.o[fn]; F.set(f, { o: { dil, h, r: [], i: im, x: [], kor }, keys }); });
  const fno = new Map(K.f.map((f, i) => [f, i])); for (const [tip, ad, s, f] of K.ek) if (tip) qoy('@' + tip + ':' + ad, { nov: 'ad', ad, tip, say: s }, -1); else qoy('iş:' + (f ?? '') + ':' + ad, { nov: 'iş', ad, f: f ?? undefined, sinaq: true, say: s }, fno.get(f) ?? -1);
  const rutbe = [], isler = new Map(), H = new Map(); for (let i = 0, c = ir.u(), e = 0; i < c; i++) rutbe.push((e += ir.z())); for (let i = 0, c = is.u(); i < c; i++) { const t = is.u(), s = new Set(); for (let j = 0, m = is.u(), e = 0; j < m; j++) { const x = rutbe[(e += is.u())]; s.add(ac[x]); let q = H.get(x); if (!q) H.set(x, (q = [])); q.push(t); } isler.set(ac[t], s); }
  // sinirlər: off — hansı hüceyrədən, he — hara, w / wb — güc, ro → rk, rw, ra — səbəblər (növ, güc, ad)
  const n = ac.length, off = new Uint32Array(n + 1), he = [], w = [], wb = [], ro = [], rk = [], rw = [], ra = [], sn = [...K.sn, 'yol'], YOL = K.sn.length; for (let i = 0; i < n; i++) { off[i] = he.length; const x = es.u(), c = Math.floor(x / 3), tip = x % 3, yw = tip ? es.u() : 0, ozu = tip ? new Set() : null; for (let j = 0, e = i; j < c; j++) { e += eh.z(); ozu?.add(e); he.push(e); ro.push(rk.length); const q = eb.u(), t = Math.floor(q / 2) % 3, a = t === 2 ? e2.u() : -1, b = q % 2 ? e2.u() : -1; for (let z = Math.floor(q / 6); z >= 0; z--) { rk.push(en.u()); rw.push(ew.u()); ra.push(ea.u()); } const g = b < 0 ? rw[ro.at(-1)] : b; wb.push(g); w.push(t === 0 ? g : t === 1 ? -1 : a); }
    if (tip) for (const t of H.get(i) ?? []) if (t !== i && !ozu.has(t) && (tip === 1 || fi[t] === fi[i])) { he.push(t); ro.push(rk.length); rk.push(YOL); rw.push(yw); ra.push(0); w.push(yw); wb.push(yw); } } off[n] = he.length; ro.push(rk.length);
  const nm = new Map(ac.map((k, i) => [k, i])), gs = new Uint32Array(n + 1), ge = new Uint32Array(he.length); for (const x of he) gs[x + 1]++; for (let i = 0; i < n; i++) gs[i + 1] += gs[i]; { const d = gs.slice(); for (let i = 0; i < n; i++) for (let j = off[i]; j < off[i + 1]; j++) ge[d[he[j]]++] = i; }
  // Map kimi işləyən yüngül görünüş: hüceyrənin sinirləri yalnız baxılanda oxunur
  const sinir = j => ({ w: w[j] < 0 ? 0 : W[w[j]], wb: W[wb[j]], get n() { const s = []; for (let z = ro[j]; z < ro[j + 1]; z++) s.push([sn[rk[z]], W[rw[z]], ra[z] ? K.sad[ra[z] - 1] : '']); return s; } });
  const xeriteKimi = (acar, al, var_) => ({ get size() { let s = 0; for (const k of acar()) if (var_(k)) s++; return s; }, has: k => var_(k), get: k => (var_(k) ? al(k) : undefined), *keys() { for (const k of acar()) if (var_(k)) yield k; }, *values() { for (const k of this.keys()) yield al(k); }, *entries() { for (const k of this.keys()) yield [k, al(k)]; }, [Symbol.iterator]() { return this.entries(); }, forEach(f) { for (const [k, x] of this.entries()) f(x, k, this); } });
  const qonsu = i => { const o = off[i], s = off[i + 1], tap = k => { const t = nm.get(k); if (t !== undefined) for (let j = o; j < s; j++) if (he[j] === t) return j; return -1; }; return { size: s - o, has: k => tap(k) >= 0, get: k => { const j = tap(k); return j < 0 ? undefined : sinir(j); }, *keys() { for (let j = o; j < s; j++) yield ac[he[j]]; }, *values() { for (let j = o; j < s; j++) yield sinir(j); }, *entries() { for (let j = o; j < s; j++) yield [ac[he[j]], sinir(j)]; }, [Symbol.iterator]() { return this.entries(); }, forEach(f) { for (const [k, x] of this.entries()) f(x, k, this); } }; };
  const G = xeriteKimi(() => ac, k => qonsu(nm.get(k)), k => { const i = nm.get(k); return i !== undefined && off[i + 1] > off[i]; }), E = xeriteKimi(() => ac, k => { const i = nm.get(k); return new Set(Array.from(ge.subarray(gs[i], gs[i + 1]), x => ac[x])); }, k => { const i = nm.get(k); return i !== undefined && gs[i + 1] > gs[i]; });
  const tar = L => Object.fromEntries(L.map(([i, ...x]) => [ac[i], x])); return { N, F, G, E, isler, tarixce: K.tar && { fayl: tar(K.tar[0]), hal: tar(K.tar[1]) }, kor: K.f.flatMap((f, i) => K.o[i][2].map(([l, s]) => [f, l, s])), neyron: K.neyron, ...(K.hedd ? { hedd: K.hedd } : {}), ...(K.ozu ? { ozu: K.ozu } : {}), K, xam: { off, he, wb, ro, rk, W, sn, fi } };
}

// ---- 3. Səhifənin cavabı «tor sual»ın cavabı ilə eynidirmi: yerlər, işlər, girişlər, sıra, güc və «niyə» sözü ----
export function suzgec(L) { return L.filter(o => o.nov !== 'ata' && o.nov !== 'ustden' && !(o.n.i === 0 && o.nov === 'idxal')); } // «tor sual»un göstərdiyi yerlər (cap.mjs, sualYaz)
// yer → başlanğıc hüceyrələr («tor sual» necə başlayırsa, elə)
export function basTap(M, S, k) { let H = null; try { H = M.hedefTap(S, k); } catch { /* ad sualdakı formada deyil */ } return H && H.ad === k && !H.sozle && !H.coxlu ? H.bas : [[k, 1], ...M.altlar(S, k).map(x => [x, 0.8])]; }
export function toxac(L) { return L ? { tox: new Map(L.map(([k, A]) => [k, new Set(A)])) } : {}; }
export function tutusdur(P, M, Y, { vaxt = 1500, enCox = 40, acar = null, ilk = null } = {}) {
  const L = acar ?? [...(ilk ? [ilk] : []), ...[...P.S.N.values()].filter(n => n.i && !n.sened && !isSinaq(n)).map(n => n.k)], t = performance.now(), R = { say: 0, ferq: 0, ust: 0, numune: [] }, iz = (S, o) => [o.k, o.p, o.gizli?.[0] ?? '', M.niye(S, o)].join('|');
  for (let i = 0; i < L.length && R.say < enCox && (R.say < 5 || performance.now() - t < vaxt); i++) { const k = L[acar ? i : Math.floor(((i * 0.6180339887) % 1) * L.length)], H = k.bas ? k : hedefTap(P.S, k); if (!H) continue; const x = proqnoz(P.S, H.bas, toxac(H.tox)), y = M.proqnoz(Y, k.bas ?? basTap(M, Y, k), toxac(H.tox)), c = sualYaz(P.S, { ad: k.ad ?? k, bas: H.bas }, x, {}).match(/DƏYƏR: (\d+) yer/), on = L => L.yerler.slice(0, 10).map(o => o.k), a = on(x), b = on(y); R.say++; R.ust += a.length ? a.filter(z => b.includes(z)).length / a.length : 1; if (!['yerler', 'sinaqlar', 'girisler'].every(a => x[a].length === y[a].length && x[a].every((o, j) => iz(P.S, o) === iz(Y, y[a][j]))) || (c && +c[1] !== suzgec(y.yerler).length)) { R.ferq++; if (R.numune.length < 5) R.numune.push(k.ad ?? k); } } R.ust = Math.round((100 * R.ust) / (R.say || 1)); return R; }

// ---- 4. Səhifənin quruluşu: mərtəbələr, fayllar, axtarış xanası, haqqında ----
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// sıra sayı: 3-cü, 6-cı, 9-cu, 10-cu, 1-ci
export function inci(n) { const s = n % 10, o = n % 100; return n + '-' + (n && !o ? 'cü' : s === 3 || s === 4 ? 'cü' : s === 6 || o === 40 || o === 60 || o === 90 ? 'cı' : s === 9 || o === 10 || o === 30 ? 'cu' : 'ci'); }
function eded(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0'); }
// faylın qısa adı: başqası ilə qarışmayan ən qısa quyruq (iki expenses.ts varsa — services/expenses.ts)
function qisaAdlar(L) { const say = new Map(), quyruq = (p, i) => p.slice(-i).join('/'); for (const f of L) { const p = f.split('/'); for (let i = 1; i <= p.length; i++) say.set(quyruq(p, i), (say.get(quyruq(p, i)) ?? 0) + 1); } return new Map(L.map(f => { const p = f.split('/'); let i = 1; while (i < p.length && say.get(quyruq(p, i)) > 1) i++; return [f, quyruq(p, i)]; })); }
// mərtəbələr yuxarıdan aşağı: sınaqlar, giriş … kök, sənədlər; siq — çox fayllı mərtəbə nöqtələrlə göstərilir, toxunanda adlar açılır
function mertebeler(S) { const M = mertebe(S).fayl, q = new Map(), sinaq = [], sened = [], cox = S.F.size > 240 ? 24 : 48; for (const f of S.F.keys()) if (sinaqFayli(f)) sinaq.push(f); else if (S.N.get(f)?.sened) sened.push(f); else (q.get(M.get(f)) ?? q.set(M.get(f), []).get(M.get(f))).push(f);
  const sirala = L => L.map(f => [f.slice(0, f.lastIndexOf('/') + 1), f]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1)).map(x => x[1]), N = [...q.keys()].sort((a, b) => b - a), R = N.map(i => ({ ad: i ? inci(i) : 'Kök', soz: i ? ' mərtəbə' : '', izah: N.length < 2 ? '' : !i ? 'hamısı buna söykənir' : i === N[0] ? 'giriş tərəf' : '', L: sirala(q.get(i)), siq: q.get(i).length > cox }));
  if (sinaq.length) R.unshift({ ad: 'Sınaqlar', soz: '', izah: 'işləri yoxlayır', L: sirala(sinaq), siq: sinaq.length > 8 }); if (sened.length) R.push({ ad: 'Sənədlər', soz: '', izah: 'siqnal getmir', L: sirala(sened), siq: sened.length > 8 }); return R; }
// başqa faylların ən çox söykəndiyi funksiyalar (bir fayldan ən çoxu iki): dəyişiklik oradan ən uzağa gedir, baxmağa oradan başlamaq olar
function enCoxDeyen(S, n = 8) { const R = [], say = new Map(); for (const x of S.N.values()) { if (!x.i || x.sinaq || x.sened || !/^(fn|metod|sinif|deyer)$/.test(x.nov)) continue; let s = 0; for (const [b, e] of S.G.get(x.k) ?? []) { const y = S.N.get(b); if (y?.f && !y.sinaq && !y.sened && y.f !== x.f) s += Math.max(0, ...e.n.filter(z => /^(cagirir|oxuyur|metod|varis|qosur|qurur|forma)$/.test(z[0])).map(z => z[1])); } if (s) R.push([x, s]); } return R.sort((a, b) => b[1] - a[1]).filter(([x]) => { say.set(x.f, (say.get(x.f) ?? 0) + 1); return say.get(x.f) <= 2; }).slice(0, n).map(r => r[0]); }
// son yazılanda düşən işlər (tor yaz)
function dusenler(P) { const R = [], gor = new Set(); for (const y of P.sec?.yollar ?? []) { const q = sinaqAcar(P.S.F, y.fayl, y.is), k = q && !gor.has(q) ? q : 'iş:' + (y.fayl ?? '') + ':' + y.is; gor.add(k); if (y.kecdi === false && P.S.isler.has(k)) R.push(k); } return R; }

export function sehifeQur(P, { baslıq, ilk = null, enBoyuk = 3_000_000, vaxt = 1500 } = {}) {
  const S = P.S, js = muherrikYaz(), M = new Function(js + '\nreturn M;')(); for (const a of ['proqnoz', 'hedefTap', 'altlar', 'isSinaq', 'gucAd', 'GIZLI', 'niye', 'BAG', 'GIZ', 'sade']) if (!M[a]) throw new Error(`tor goster: paketin modullarında «${a}» tapılmadı — səhifə hesablaya bilməz (lib/emr-goster.mjs, LAZIM)`);
  const ad = baslıq ?? path.basename(path.resolve(P.kok)), F = [...S.F.keys()], qa = qisaAdlar(F), B = mertebeler(S), sira = new Map(F.map((f, i) => [f, i])), bag = enCoxDeyen(S), say = { fayl: F.length, funksiya: 0, is: 0 }; for (const x of S.N.values()) { if (/^(fn|metod)$/.test(x.nov) && !x.sinaq) say.funksiya++; if (isSinaq(x) && !yukIs(x)) say.is++; }
  const kod = `${js}\n${[sebekeAc, sehife, hesabci, inci, eded, suzgec, basTap, toxac].map(String).join('\n')}\nconst Q = { ...M, inci, eded, suzgec, basTap, toxac }; typeof document === 'undefined' ? hesabci(Q, sebekeAc) : sehife(Q, sebekeAc, document.currentScript.textContent);`.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\x21--');
  const fayl = f => { const q = qa.get(f), i = q.lastIndexOf('/') + 1, [, u, son] = q.slice(i).match(/^(.+?)((?:\.[\w-]+)?)$/) ?? [0, q.slice(i), ''], n = S.F.get(f).keys.length; return `<li><button type="button" class="f" data-b="${n < 5 ? 1 : n < 12 ? 2 : n < 28 ? 3 : n < 64 ? 4 : 5}"><i></i><b>${i ? `<small>${esc(q.slice(0, i))}</small>` : ''}${esc(u)}${son ? `<small>${esc(son)}</small>` : ''}</b></button></li>`; };
  const xerite = B.map((b, i) => { const s = `<b>${esc(b.ad)}${b.soz ? `<span>${b.soz}</span>` : ''}</b> <small>${eded(b.L.length)} fayl${b.izah ? ', ' + b.izah : ''}</small>`; return `<section class="m${b.siq ? ' siq' : ''}"><h2>${b.siq ? `<button type="button" class="ac" aria-controls="m${i}">${s}<em></em></button>` : s}</h2><ul id="m${i}">${b.L.map(fayl).join('')}</ul></section>`; }).join('\n');
  const yigma = (yuk, alt) => `<!doctype html>
<html lang="az"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';script-src 'unsafe-inline';worker-src blob:;img-src data:;base-uri 'none';form-action 'none'">
<meta name="color-scheme" content="dark"><link rel="icon" href="data:,"><title>${esc(ad)} — əlaqə şəbəkəsi</title><style>
${USLUB}</style><script>document.documentElement.classList.add('js')</script></head><body>
<div class="iki"><header class="bas"><h1>${esc(ad)}</h1><p>${eded(say.fayl)} fayl · ${eded(say.funksiya)} funksiya · ${eded(say.is)} iş</p><p class="izah">${F.length ? 'Fayla toxun, sonra içindəki funksiyaya: o dəyişsə, nəyə dəyəcəyi işıqlanır.' : 'Bu layihədə oxunan fayl yoxdur.'}</p>
<noscript><p class="xeb">Brauzerdə JavaScript söndürülüb: toxunmaq və axtarış işləmir. Aşağıda fayllar mərtəbə ilə yazılıb, onları oxumaq olar.</p></noscript><p id="hal" class="xeb" role="status" hidden></p></header>
<div class="yan"><div class="ax"><input id="q" type="search" role="combobox" aria-expanded="false" aria-controls="tap" aria-autocomplete="list" aria-label="Fayl və ya funksiya axtar" placeholder="Ad yaz: fayl və ya funksiya" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><ul id="tap" role="listbox" aria-label="Tapılanlar" hidden></ul></div>
<section id="bag" aria-labelledby="bagh"${bag.length ? '' : ' hidden'}><h2 id="bagh">Ən çox yerə dəyənlər</h2><ul>${bag.map(x => `<li><button type="button"><b>${esc(x.ad)}</b> <small>${esc(qa.get(x.f))}</small></button></li>`).join('')}</ul></section><aside id="p" aria-label="Seçilən yer" hidden></aside></div>
<main id="xer" aria-label="Fayllar, mərtəbə ilə: kök aşağıda, giriş yuxarıda"><canvas id="k1" width="0" height="0" aria-hidden="true"></canvas><canvas id="k2" width="0" height="0" aria-hidden="true"></canvas><div id="ad" aria-hidden="true"></div>
${xerite}
</main>
<footer><h2>Bu səhifə haqqında</h2><ul>${alt.map(x => `<li>${esc(x)}</li>`).join('')}</ul></footer></div>
<script id="yuk" type="application/octet-stream">${yuk}</script>
<script>(() => { 'use strict';
${kod}
})();</script></body></html>
`;
  // sığmasa: əvvəl şərhlər qısalır, sonra ən zəif sinirlər düşür; nəyin düşdüyü səhifədə yazılır
  const elave = { ds: B.flatMap(b => b.L.map(f => sira.get(f))), dusen: dusenler(P), ilk, say: say.is, bag: bag.map(x => x.k) }, gizli = new Set([...M.GIZLI, ...Object.keys(M.GIZ)]), yer = enBoyuk - Buffer.byteLength(yigma('', [])) - 3000; let y, gz, k; for (k of [{}, { serh: 90 }, { serh: 0 }, ...[0.01, 0.02, 0.04, 0.08, 0.15, 0.3, 0.5, 0.8].map(zeif => ({ serh: 0, zeif }))]) { y = sebekeYig(S, { gizli, elave, ...k }); gz = gzipSync(y.xam, { level: 9 }); if ((gz.length * 4) / 3 <= yer) break; }
  const kesilen = [y.kes.serh && `${eded(y.kes.serh)} funksiyanın izahı ${k.serh ? 'qısaldılıb' : 'yazılmayıb'}`, y.kes.sinir && `ən zəif ${eded(y.kes.sinir)} sinir götürülüb (gücü ${String(k.zeif).replace('.', ',')}-dən az)`, (gz.length * 4) / 3 > yer && `səhifə yenə ${(enBoyuk / 1e6).toFixed(1).replace('.', ',')} MB-dan böyükdür, telefonda ağır aça bilər`].filter(Boolean), T = tutusdur(P, M, sebekeAc(gunzipSync(gz)), { vaxt, ilk }), yoxlama = { ...T, metn: !T.say ? 'Layihədə funksiya tapılmadı: hesablanacaq yer yoxdur.' : !T.ferq ? `Yoxlanıb: ${T.say} yerdə bu səhifə «tor sual» ilə eyni cavabı verir (yerlər, sıra, güc).` : `${y.kes.sinir ? 'Zəif sinirlər sığmadığına görə' : 'DİQQƏT:'} yoxlanan ${T.say} yerdən ${T.ferq} yerdə bu səhifənin cavabı «tor sual»dan fərqlidir (ən güclü 10 yerin ${T.ust} %-i eynidir). Dəqiq cavab «tor sual»dadır.` }, at = P.G?.atilan, H = M.HEDD && { ...M.HEDD, ...S.hedd }, enCoxYer = H?.cox && Math.max(H.az, Math.min(H.cox, Math.round(H.pay * [...S.N.values()].filter(n => n.i && !n.sinaq && !n.sened).length))), yollu = [...S.isler.keys()].filter(q => !yukIs(S.N.get(q) ?? { nov: 'iş', ad: q })).length, I = fs.existsSync(path.join(P.kok, '.tor')) ? oxuJson(P.kok, 'imtahan') : null;
  const alt = [`Hazırlanıb: ${new Date().toLocaleString('sv').slice(0, 16)}. Kod dəyişəndən sonra köhnəlir, «tor goster» təzələyir.`, 'Mərtəbə: kök heç kimə söykənmir, yuxarıdakılar aşağıdakılara söykənir. Nöqtə böyükdürsə, faylın içində çox şey var.', 'Açıq əlaqə kodda birbaşa görünür (çağırır, oxuyur). Gizli əlaqədə iki yer bir-birini çağırmır, amma eyni ada, sahəyə, bazaya və ya ünvana söykənir.', yoxlama.metn, ...(enCoxYer ? [`Bir dəyişiklik üçün ən çoxu ${enCoxYer} yer yazılır: ən güclüləri.`] : []), ...(kesilen.length ? [`Səhifəyə sığmadı: ${kesilen.join('; ')}.`] : []),
    yollu ? `${eded(yollu)} işin keçdiyi yol yazılıb («tor yaz»).` : 'İşlərin keçdiyi yol yazılmayıb («tor yaz»): hansı işin pozulacağı yalnız koddan təxmin edilir.', I ? `Etibar: bu layihədə qəsdən pozulan ${I.say} yerdə düşən işlərin ${I.tutur} %-i siyahıda idi (${I.vaxt}).` : 'İmtahan olmayıb («tor imtahan»): güclər təxminidir.', ...(S.kor.length ? [`Koddan görünməyən ${eded(S.kor.length)} yer var (ad proqram işləyəndə qurulur): orada əlaqə göstərilmir.`] : []), ...(at?.gizli?.length ? [`Açar və parol ola bilən ${at.gizli.length} fayl oxunmayıb.`] : []), ...(at?.boyuk?.length ? [`Çox böyük ${at.boyuk.length} fayl oxunmayıb.`] : [])];
  return { html: dilli(yigma(gz.toString('base64'), alt)), yoxlama, kesilen, say };
}

// ---- 5. Səhifənin öz kodu: brauzerdə işləyir, mətni səhifəyə olduğu kimi qoyulur (kənar dəyişənə söykənmir) ----
function sehife(M, sebekeAc, KOD) {
  const $ = s => document.querySelector(s), html = document.documentElement, xer = $('#xer'), pan = $('#p'), hal = $('#hal'), sor = $('#q'), tap = $('#tap'), bag = $('#bag'), adl = $('#ad'), k1 = $('#k1'), k2 = $('#k2'), c1 = k1.getContext('2d'), c2 = k2.getContext('2d');
  const sakit = matchMedia('(prefers-reduced-motion: reduce)'), dar = matchMedia('(max-width: 899px)'), ADDIM = 260, SEV = { 'güclü': 3, orta: 2, 'zəif': 1 }, RENG = { a: '76,201,240', g: '199,146,234' }; // ADDIM — siqnalın bir addımı, ms
  const el = (ad, sinif, ...ic) => { const e = document.createElement(ad); if (sinif) e.className = sinif; e.append(...ic.flat().filter(Boolean)); return e; }, nis = (e, m) => { for (const k in m) e.setAttribute(k, m[k]); return e; }, duyme = (sinif, is, ...ic) => { const b = nis(el('button', sinif, ...ic), { type: 'button' }); b.addEventListener('click', is); return b; };
  const son = f => f.split('/').pop(), say = x => M.eded(x), NOV = { fn: 'funksiya', metod: 'metod', sinif: 'sinif', deyer: 'dəyər', tip: 'tip', cagri: 'qeydiyyat', acar: 'açar', qayda: 'üslub', bolme: 'bölmə', cedvel: 'cədvəl', element: 'element' };
  // S — şəbəkə, K — səhifənin öz məlumatı, n — fayl sayı; D — fayl nömrəsi → düymə, YER — nöqtələrin yeri; CUT — fayllar arası bütün xətlər, FON — xəritədə həmişə görünənlər;
  // C, I — indi işıqlanan xətlər və fayllar; SEC — siyahıda açılan yolun xətləri; indi — açıq görünüş { nov: 'f' fayl | 's' siqnal | 'i' iş, k }
  let S, K, n, MER = [], olcu = [0, 0], D = [], NF = new Map(), YER = [], CUT = [], FON = [], C = [], I = new Map(), SEC = null, dovr = 0, novbe = 0, agir = false, isci = null, gozleyen = null, indi = null, geriY = 0, en = 0, hun = 0, dusen = new Set();
  const fno = k => NF.get(S.N.get(k)?.f), isAd = x => x.ad.replace(/^(test|it|specify) /, ''), qa = f => D[NF.get(f)]?.lastElementChild.textContent ?? son(f), adi = x => (x.i || x.nov === 'iş' || !x.f ? isAd(x) : qa(x.f)), serhi = x => (x.qeyd.length > 190 && !/[.!?…)»"']$/.test(x.qeyd) ? x.qeyd.replace(/\s+\S*$/, '') + '…' : x.qeyd), sehne = () => dar.matches && html.classList.contains('iz'); // sehne — telefonda siqnal: bütün mərtəbələr yuxarıda, bir baxışda
  const ust = x => { const L = []; for (let a = x.ata && S.N.get(x.ata); a?.i; a = a.ata && S.N.get(a.ata)) L.unshift(a.ad); return L.length ? L.join('.') + '.' : ''; };

  // ---- xəritənin çəkilməsi ----
  const olc = () => { const r = xer.getBoundingClientRect(); en = xer.clientWidth; hun = 0; for (const m of xer.querySelectorAll('.m')) hun = Math.max(hun, m.offsetTop + m.offsetHeight); YER = D.map(b => { const t = b.firstElementChild.getBoundingClientRect(); return [t.left + t.width / 2 - r.left, t.top + t.height / 2 - r.top + xer.scrollTop]; }); const d = Math.min(devicePixelRatio || 1, Math.sqrt(9e6 / (en * hun || 1)), 8000 / Math.max(en, hun, 1)); for (const [k, c] of [[k1, c1], [k2, c2]]) { k.width = Math.round(en * d); k.height = Math.round(hun * d); k.style.width = en + 'px'; k.style.height = hun + 'px'; c.setTransform(d, 0, 0, d, 0, 0); c.lineCap = 'round'; } };
  const egri = (a, b) => { const [x, y] = YER[a], [z, w] = YER[b], d = w - y; if (Math.abs(d) > 22) return [x, y, x, y + d * 0.46, z, w - d * 0.46, z, w]; const q = Math.min(46, 10 + Math.abs(z - x) * 0.2); return [x, y, x + (z - x) * 0.2, y - q, z - (z - x) * 0.2, w - q, z, w]; };
  const hisse = (e, t) => { if (t >= 1) return e; const o = (x, y) => x + (y - x) * t, [a, b, c, d, f, g, h, i] = e, p = o(c, f), q = o(d, g), p1 = o(a, c), q1 = o(b, d), p4 = o(p1, p), q4 = o(q1, q); return [a, b, p1, q1, p4, q4, o(p4, o(p, o(f, h))), o(q4, o(q, o(g, i)))]; }; // əyrinin t-yə qədər olan hissəsi
  const xett = (c, e) => { c.moveTo(e[0], e[1]); c.bezierCurveTo(e[2], e[3], e[4], e[5], e[6], e[7]); };
  // sakit fon: eyni gücdə xətlər bir dəfəyə çəkilir ki, üst-üstə düşəndə parlamasın
  const fon = () => { c1.clearRect(0, 0, en, hun); for (const [gz, r] of [[true, '160,124,206'], [false, '104,146,205']]) for (const [az, cox, al, q] of [[0, 0.25, 0.2, 0.8], [0.25, 0.6, 0.3, 0.9], [0.6, 2, 0.42, 1.1]]) { c1.beginPath(); for (const [a, b, g, z] of FON) if (z === gz && g >= az && g < cox) xett(c1, egri(a, b)); c1.strokeStyle = `rgba(${r},${gz ? al * 0.8 : al})`; c1.lineWidth = q; c1.stroke(); } };
  const canli = t => { let bitdi = true; const cox = C.length > 160; c2.clearRect(0, 0, en, hun); for (const secili of SEC ? [false, true] : [true]) for (const e of C) { if (SEC && SEC.has(e.ad) !== secili) continue; const u = Math.min(1, (t - e.t * ADDIM) / ADDIM); if (u < 1) bitdi = false; if (u <= 0) continue; const x = hisse(egri(e.a, e.b), u * (2 - u)), r = RENG[e.gz ? 'g' : 'a'], s = SEC && secili ? 3 : e.s, ciz = (al, q) => { c2.beginPath(); xett(c2, x); c2.strokeStyle = `rgba(${r},${al})`; c2.lineWidth = q; c2.stroke(); }; if (!secili) { ciz(0.14, 0.9); continue; } if (s > 1 && !cox) ciz(0.13, s * 2.8); ciz([0, cox ? 0.2 : 0.36, cox ? 0.42 : 0.64, 0.95][s], [0, 0.9, 1.3, 1.9][s]); if (u < 1) { c2.fillStyle = '#fff'; c2.beginPath(); c2.arc(x[6], x[7], 1.4 + s * 0.5, 0, 7); c2.fill(); } } return bitdi; };
  // adı yazılmayan nöqtələrdə (sıx mərtəbə, telefonda siqnal) ən güclü yerlərin adı yazılır; adlar bir-birinin və işıqlı nöqtənin üstünə düşmür
  const adYaz = () => { const d = [...D.keys()].filter(f => D[f].classList.contains('d')), L = [...new Set(SEC ? C.filter(e => SEC.has(e.ad)).flatMap(e => [e.a, e.b]) : [...d, ...[...I].sort((a, b) => b[1].p - a[1].p).map(x => x[0])])].filter(f => !D[f].lastElementChild.offsetWidth), hamisi = [...D.keys()], Q = [], h = 21, sol = sehne() ? 68 : 1; c2.font = '15px system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif';
    for (const f of L) { if (Q.length >= (dar.matches ? 6 : 10)) break; const s = qa(K.f[f]).length > 24 ? son(K.f[f]) : qa(K.f[f]), w = c2.measureText(s).width + 10, [x, y] = YER[f], sig = a => Math.max(sol, Math.min(en - w - 1, a)); const yerler = [[sig(x - w / 2), y - 10 - h], [sig(x - w / 2), y + 10], [x + 12, y - h / 2], [x - 12 - w, y - h / 2]], bosdur = ([a, b], N) => a >= sol && a + w <= en && b >= 1 && b + h <= hun && !Q.some(q => a < q[0] + q[2] + 3 && q[0] < a + w + 3 && b < q[1] + h && q[1] < b + h) && !N.some(g => g !== f && YER[g][0] > a - 6 && YER[g][0] < a + w + 6 && YER[g][1] > b - 5 && YER[g][1] < b + h + 5), t = yerler.find(q => bosdur(q, hamisi)) ?? yerler.find(q => bosdur(q, L)) ?? (d.includes(f) ? yerler.find(q => bosdur(q, [])) : null); if (!t) continue; const [a, b] = t; Q.push([a, b, w]); const e = el('span', d.includes(f) ? 'd' : '', s); e.style.transform = `translate(${a}px,${b}px)`; adl.append(e); } };
  const oynat = (tez = false) => { adl.replaceChildren(); const q = ++dovr, L = [...I].sort((a, b) => a[1].t - b[1].t), bas = performance.now(); let i = 0; const kadr = () => { if (q !== dovr) return; const t = tez || sakit.matches ? Infinity : performance.now() - bas; for (; i < L.length && L[i][1].t * ADDIM <= t; i++) D[L[i][0]].classList.add('g' + L[i][1].s, ...(L[i][1].gz ? ['gz'] : [])); if (canli(t)) adYaz(); else requestAnimationFrame(kadr); }; kadr(); };
  const duzle = () => { if (sehne()) { const u = xer.querySelector('.m ul').clientWidth, h = xer.clientHeight - 14; let q = 24; while (q > 5 && MER.reduce((s, c) => s + Math.max(21, Math.ceil(c / Math.floor(u / q)) * q), 0) > h) q--; xer.style.setProperty('--n', q + 'px'); xer.style.setProperty('--i', Math.max(4, 2 * Math.round(q * 0.36)) + 'px'); } olc(); fon(); olcu = [xer.clientWidth, xer.clientHeight]; }; // səhnədə nöqtələr elə ölçüdədir ki, bütün mərtəbələr sığsın

  // fayllar arası sinirlər: hər cütə bir xətt. Sınaqların xətti yalnız siqnal gedəndə çəkilir, fonda hər faylın ən güclü bağları qalır — yoxsa xəritə oxunmur
  const cutQur = () => { const { off, he, wb, ro, rk, W, sn, fi } = S.xam, m = new Map(), sayilan = sn.map(x => !/^(ata|ustden|yol|sened|verir)$/.test(x)), acq = sn.map(x => !M.GIZLI.has(x)), kenar = K.f.map(f => S.N.get(f).sinaq || S.N.get(f).sened), qoy = (a, b, g, gz) => { if (a === b || !(a >= 0) || !(b >= 0) || kenar[a] || kenar[b]) return; const k = a < b ? a * n + b : b * n + a, x = m.get(k); if (!x) m.set(k, [Math.min(a, b), Math.max(a, b), g, gz]); else { x[2] = Math.max(x[2], g); x[3] &&= gz; } };
    for (let a = 0; a + 1 < off.length; a++) for (let j = off[a]; j < off[a + 1]; j++) { let v = false, gz = true; for (let z = ro[j]; z < ro[j + 1]; z++) if (sayilan[rk[z]]) { v = true; if (acq[rk[z]]) gz = false; } if (v) qoy(fi[a], fi[he[j]], W[wb[j]], gz); }
    for (const x of S.N.values()) if (x.nov === 'ad') for (const a of S.E.get(x.k) ?? []) for (const [b, e] of S.G.get(x.k) ?? []) qoy(fno(a), fno(b), S.G.get(a).get(x.k).wb * e.wb, true);
    CUT = [...m.values()].sort((a, b) => b[2] - a[2]); const c = new Uint16Array(n); FON = CUT.filter(([a, b]) => (c[a] < 4 || c[b] < 4) && (c[a]++, c[b]++, true)); };

  // ---- siqnal: hesab paketin özününküdür, burada yalnız fayl xətlərinə çevrilir ----
  const yolla = (o, s, X) => { let a = fno(o.yol[0][0]), d = 0, gz = false; const L = []; for (const [, b, nov, z] of o.yol) { gz ||= !!z && M.GIZLI.has(nov); const f = fno(b); if (f === undefined) continue; if (f !== a && a !== undefined) { const ad = a * n + f, e = X.get(ad); if (!e) X.set(ad, { ad, a, b: f, s, gz, t: d }); else { e.s = Math.max(e.s, s); e.t = Math.min(e.t, d); } L.push(ad); d++; const x = I.get(f); if (!x) I.set(f, { s: 0, gz, p: 0, t: d }); else x.t = Math.min(x.t, d); } a = f; gz = false; } if (a === undefined) return; if (!I.has(a)) I.set(a, { s: 0, gz: !!o.gizli, p: 0, t: 1 }); const x = I.get(a); if (o.p > x.p) Object.assign(x, { p: o.p, s: Math.max(x.s, s), gz: !!o.gizli }); o.xett = L; };
  const yay = (v, R0) => { const bas = v.bas ?? M.basTap(M, S, v.k), R = R0 ?? M.proqnoz(S, bas, M.toxac(v.tox)), Y = M.suzgec(R.yerler), X = new Map(); for (const o of Y) yolla(o, SEV[M.gucAd(o.p)], X); for (const o of R.sinaqlar) yolla(o, SEV[M.gucAd(o.p, true)], X); for (const x of I.values()) x.s ||= 1; for (const [k] of bas) { const f = fno(k); if (f !== undefined) { D[f].classList.add('d'); I.delete(f); } } C = [...X.values()].sort((a, b) => a.s - b.s); return { bas, R, Y }; };

  // ---- panel ----
  const basliq = (ad, geri) => el('div', 'pb', geri && nis(duyme('geri', geri[1], '‹'), { 'aria-label': geri[0], title: geri[0] }), nis(el('h2', '', ad), { tabindex: '-1' }), nis(duyme('', () => git(null), '✕'), { 'aria-label': 'Bağla' })), fayla = x => S.F.has(x?.f) && [`Fayla qayıt: ${son(x.f)}`, () => git({ nov: 'f', k: x.f })];
  // uzun siyahı hissə-hissə açılır
  const siyahi = (L, qur, ilk = 12) => { const ul = el('ul'); let i = 0; const ac = c => { for (const s = Math.min(i + c, L.length); i < s; i++) ul.append(el('li', '', qur(L[i]))); if (i < L.length) { const j = i, b = duyme('duy', () => { b.parentNode.remove(); ac(60); ul.children[j]?.querySelector('button')?.focus({ preventScroll: true }); }, `Daha ${say(L.length - i)}`); ul.append(el('li', '', b)); } }; ac(L.length <= ilk + 2 ? L.length : ilk); return ul; };
  const gizAd = nov => M.GIZ[nov] ?? M.BAG[nov] ?? 'ortaq ad', sebeb = o => { const g = o.gizli, v = o.yol.at(-1), t = M.niye(S, o), y = /^\S/.test(t) ? t : 'bağlıdır' + t; return !g ? y : v[2] !== g[0] || v[3] !== g[1] ? `${y}, yolda gizli: ${gizAd(g[0])} «${g[1]}»` : 'gizli: ' + (M.GIZ[g[0]] ? y : `${gizAd(g[0])} «${g[1]}»`); }, git1 = x => git({ nov: M.isSinaq(x) ? 'i' : 's', k: x.k });
  // siqnal bura necə çatıb: addım-addım
  const zencir = o => { const L = el('ol', 'zen'), yaz = (k, sinif, ne) => { const x = S.N.get(k); L.append(el('li', sinif, ne && el('em', '', ne + ' '), el('b', '', adi(x)), x.i && el('small', '', ' ' + qa(x.f)))); }; yaz(o.yol[0][0], 'd'); for (const [, b, nov, z] of o.yol) if (S.N.get(b).nov !== 'ad') { const gz = z && M.GIZLI.has(nov); yaz(b, gz ? 'gz' : '', gz ? `${gizAd(nov)} «${z}»` : M.BAG[nov] ?? 'bağlıdır'); } return L; };
  const setir = (o, sinaq) => { const x = o.n, d = dusen.has(x.k), b = duyme(`s g${SEV[M.gucAd(o.p, sinaq)]}${o.gizli ? ' gz' : ''}`, () => { const aciq = b.getAttribute('aria-expanded') === 'true'; for (const a of pan.querySelectorAll('[aria-expanded=true]')) { nis(a, { 'aria-expanded': 'false' }).nextSibling.remove(); } SEC = null; if (!aciq) { nis(b, { 'aria-expanded': 'true' }).after(el('div', 'aciq', x.i && x.qeyd && el('p', 'serh', serhi(x)), o.yol.length > 1 && zencir(o), duyme('duy', () => git1(x), sinaq ? 'Bu iş haradan keçir?' : 'Bu dəyişsə, nəyə dəyir?'))); SEC = new Set(o.xett); } const Y = new Set(C.filter(e => SEC?.has(e.ad)).flatMap(e => [e.a, e.b])); html.classList.toggle('yolu', !!SEC); D.forEach((a, f) => a.classList.toggle('y', Y.has(f) || a.classList.contains('d'))); oynat(true); }, el('i'), el('span', '', el('b', '', adi(x)), x.i ? el('small', '', `${qa(x.f)}:${x.a}`) : x.nov === 'iş' && x.f && el('small', '', x.f), sinaq && S.isler.has(x.k) && el('small', d ? 'yox' : 'ok', d ? 'indi düşür' : 'indi keçir'), o.hisse?.length && el('small', '', o.hisse.join(', ')), el('em', '', sebeb(o)))); return nis(b, { 'aria-expanded': 'false' }); };
  const bolgu = (L, sinaq) => ['güclü', 'orta', 'zəif'].map(g => [g, L.filter(o => M.gucAd(o.p, sinaq) === g).length]).filter(x => x[1]).map(([g, c]) => `${g} ${say(c)}`).join(' · ');
  const qrup = (L, sinaq) => ['güclü', 'orta', 'zəif'].flatMap(g => { const X = L.filter(o => M.gucAd(o.p, sinaq) === g); return X.length ? [el('h4', '', `${g[0].toUpperCase()}${g.slice(1)} · ${say(X.length)}`), siyahi(X, o => setir(o, sinaq), g === 'zəif' ? 5 : 12)] : []; }), bolme = (ad, ...ic) => [el('h3', '', ad), ...ic];
  const hucre = x => duyme('s', () => git1(x), el('span', '', ust(x) && el('small', 'ust', ust(x)), el('b', '', isAd(x)), !M.isSinaq(x) && el('small', '', NOV[x.nov] ?? x.nov), x.qeyd && el('em', '', x.qeyd.length > 110 ? x.qeyd.slice(0, 109) + '…' : x.qeyd)));
  const faylGor = ({ k: f }) => { const [x, ...L] = S.F.get(f).keys.map(k => S.N.get(k)), kod = y => /^(fn|metod|cagri)$/.test(y.nov), J = L.filter(M.isSinaq), A = L.filter(y => kod(y) && !M.isSinaq(y)), B = L.filter(y => !kod(y) && !M.isSinaq(y)), a = NF.get(f);
    D[a].classList.add('d'); C = CUT.filter(e => e[0] === a || e[1] === a).map(e => ({ ad: e[0] * n + e[1], a, b: e[0] === a ? e[1] : e[0], s: e[2] >= 0.5 ? 2 : 1, gz: e[3], t: 0 })); for (const e of C) I.set(e.b, { s: e.s, gz: e.gz, p: e.s, t: 0 });
    return [basliq(son(f)), el('p', 'yol', `${f} · ${say(x.b)} sətir`), x.qeyd && el('p', 'serh', serhi(x)), !x.sinaq && !x.sened && duyme('duy', () => git({ nov: 's', k: f }), 'Bütöv fayl dəyişsə, nəyə dəyir?'), ...[['Funksiyalar', A, 40], ['İşlər', J, 40], [A.length || J.length ? 'Başqa yerlər' : 'İçindəkilər', B, A.length ? 8 : 40]].flatMap(([ad, X, ilk]) => (X.length ? bolme(`${ad} · ${say(X.length)}`, siyahi(X, hucre, ilk)) : [])), !L.length && el('p', 'serh', 'Bu faylda ayrıca funksiya yoxdur.')]; };
  const yerGor = (v, R0) => { const x = S.N.get(v.k), TA = [...new Set((v.tox ?? []).flatMap(t => t[1]))], { bas, R, Y } = yay(v, R0), J = R.sinaqlar, gz = Y.filter(o => o.gizli).length, B = bas.map(b => S.N.get(b[0])), BK = new Set(B.map(y => y.k)), B0 = x ? [] : B.filter(y => (y.i ? !BK.has(y.ata) || !S.N.get(y.ata).i : !B.some(z => z.i && z.f === y.f))), kor = S.kor.filter(k => B.some(y => y.f === k[0] && y.a <= k[1] && k[1] <= y.b));
    return [basliq(x ? [ust(x) && el('small', '', ust(x)), adi(x)] : v.k, fayla(x)), x?.f && el('p', 'yol', `${x.f}${x.i ? ` · sətir ${x.a}` : ''}`), x?.qeyd && el('p', 'serh', serhi(x)), TA.length && el('p', 'yol', `Toxunulan adlar gücləndirilib: ${TA.slice(0, 6).join(', ')}${TA.length > 6 ? ` və daha ${TA.length - 6}` : ''}`),
      nis(el('p', 'cem', ...(Y.length ? [el('b', '', say(Y.length)), ' yerə dəyə bilər', el('small', '', bolgu(Y, false) + (gz ? ` · gizli əlaqə ilə ${say(gz)}` : ''))] : ['Bağlı yer görünmür: heç nə bunu çağırmır, ortaq adı da yoxdur.', el('br')]), ...(J.length ? [el('b', '', say(J.length)), ` işi poza bilər (cəmi ${say(K.say)} iş)`, el('small', '', bolgu(J, true))] : [K.say ? 'Bu yeri yoxlayan iş görünmür.' : 'Bu layihədə sınaq yoxdur.'])), { role: 'status' }), (Y.length || J.length) && el('p', 'reng', el('span', 'd', 'dəyişən'), el('span', '', 'açıq əlaqə'), el('span', 'g', 'gizli əlaqə')),
      R.kor?.length && el('p', 'diq', `Heç bir iş buradan keçmir: ${R.kor.slice(0, 4).map(k => S.N.get(k)?.ad ?? k).join(', ')}${R.kor.length > 4 ? ` və daha ${R.kor.length - 4}` : ''}. Burada səhv olsa, sınaqlar görməz.`), kor.length && el('p', 'diq', `Koddan görünməyən yer var, özün bax: ${kor.slice(0, 4).map(k => `sətir ${k[1]} (${k[2]})`).join(', ')}.`),
      ...(B0.length ? bolme(`Dəyişən yerlər · ${say(B0.length)}`, siyahi(B0, y => duyme('s', () => git1(y), el('span', '', el('b', '', adi(y)), y.i && el('small', '', `${qa(y.f)}:${y.a}`), y.qeyd && el('em', '', serhi(y)))), 4)) : []),
      ...(Y.length ? bolme('Nəyə dəyir və niyə', ...qrup(Y, false)) : []), ...(J.length ? bolme('Hansı işlər', ...qrup(J, true)) : []), ...(R.girisler.length ? bolme(`Girişlər · ${R.girisler.length}`, siyahi(R.girisler, o => setir(o, false), 6)) : [])]; };
  const isGor = v => { const x = S.N.get(v.k), Q = new Map(), a = NF.get(x.f), y = S.isler.get(v.k); for (const k of y ?? []) { const z = S.N.get(k); if (z?.f && z.f !== x.f) (Q.get(z.f) ?? Q.set(z.f, []).get(z.f)).push(z); } if (a !== undefined) D[a].classList.add('d'); for (const f of Q.keys()) { const b = NF.get(f); I.set(b, { s: 2, gz: false, p: Q.get(f).length, t: 1 }); if (a !== undefined) C.push({ ad: a * n + b, a, b, s: 1, gz: false, t: 0 }); } const L = [...Q].sort((p, q) => q[1].length - p[1].length), d = dusen.has(v.k);
    return [basliq(isAd(x), a !== undefined && fayla(x)), x.f && el('p', 'yol', `${x.f}${x.a ? ` · sətir ${x.a}` : ''}`), nis(el('p', 'cem', ...(y ? [L.length ? el('b', '', say(L.length)) : 'Layihənin heç bir yerindən keçmir', L.length ? ' fayldan keçir' : '', el('br'), el('span', d ? 'yox' : 'ok', d ? 'Son yazılanda düşüb' : 'Son yazılanda keçib')] : ['Bu işin keçdiyi yol yazılmayıb («tor yaz»).'])), { role: 'status' }),
      ...(L.length ? bolme('Haradan keçir', siyahi(L, ([f, H]) => { const A = H.filter(z => z.i).map(isAd); return duyme('s', () => git({ nov: 'f', k: f }), el('span', '', el('b', '', qa(f)), el('em', '', A.length ? A.slice(0, 10).join(', ') + (A.length > 10 ? ` və daha ${A.length - 10}` : '') : 'faylın özü'))); }, 20)) : [])]; };

  // ---- hansı görünüş açıqdır: ünvanın sonunda yazılır, telefonun «geri» düyməsi işləyir ----
  const unvan = v => (v ? `#${v.nov}=${encodeURIComponent(v.k)}` : '#xerite'), ilkmi = k => !!K.ilk && K.ilk.ad === k && (!!K.ilk.tox || !S.N.has(k)), oxuU = () => { const m = location.hash.match(/^#([fsi])=(.+)$/s); if (!m) return null; let k; try { k = decodeURIComponent(m[2]); } catch { return null; } return m[1] === 's' && ilkmi(k) ? { nov: 's', k, bas: K.ilk.bas, tox: K.ilk.tox } : (m[1] === 'f' ? S.F.has(k) : S.N.has(k)) ? { nov: m[1], k } : null; };
  const git = v => { try { if (location.hash !== unvan(v)) location.hash = unvan(v); } catch { /* ünvan yazılmırsa, görünüş yenə açılır */ } goster(v); };
  const goster = v => { gozleyen = null; if (v?.nov !== 's' || !agir) return cek(v); const x = S.N.get(v.k); html.classList.add('acik'); bag.hidden = true; pan.hidden = false; pan.replaceChildren(basliq(x ? adi(x) : v.k, fayla(x)), el('p', 'yol', 'Siqnal yayılır…')); gozleyen = { q: ++novbe, v: { ...v, bas: v.bas ?? M.basTap(M, S, v.k) } }; gonder(); };
  // böyük layihədə hesab ayrıca axında (Worker) gedir ki, ekran donmasın; o açılmasa, hesab burada gedir
  const gonder = () => { const g = gozleyen; if (!g || (isci && !isci.canli)) return; if (isci) isci.w.postMessage({ q: g.q, bas: g.v.bas, tox: g.v.tox }); else requestAnimationFrame(() => setTimeout(() => { if (gozleyen === g) { gozleyen = null; cek(g.v); } })); };
  const isciAc = b => { const dusdu = () => { if (!isci) return; clearTimeout(isci.vaxt); isci.w?.terminate(); isci = null; gonder(); }; try { isci = { canli: false, vaxt: setTimeout(dusdu, 2500) }; const w = isci.w = new Worker(URL.createObjectURL(new Blob([KOD], { type: 'text/javascript' }))); w.onerror = e => { e.preventDefault(); dusdu(); }; w.onmessage = ({ data: d }) => { if (d.canli && isci) { clearTimeout(isci.vaxt); isci.canli = true; gonder(); } else if (d.xeta) dusdu(); else if (d.R && gozleyen?.q === d.q) { const { v } = gozleyen; gozleyen = null; for (const L of [d.R.yerler, d.R.sinaqlar, d.R.girisler]) for (const o of L) o.n = S.N.get(o.k); cek(v, d.R); } }; w.postMessage({ b }); } catch { dusdu(); } };
  const cek = (v, R0) => { const evvel = indi, iz0 = sehne(), iz = !!v && v.nov !== 'f'; if (iz && !iz0) geriY = scrollY; indi = v; SEC = null; C = []; I = new Map(); dovr++; for (const b of D) b.className = 'f'; tapBagla(); html.classList.remove('yolu'); html.classList.toggle('iz', iz); html.classList.toggle('acik', !!v); bag.hidden = !!v || !K.bag.length; pan.hidden = !v; pan.replaceChildren(...(v ? { f: faylGor, s: yerGor, i: isGor }[v.nov](v, R0) : []).filter(Boolean)); pan.scrollTop = 0; duzle(); if (iz0 && !iz) scrollTo(0, geriY); oynat(v?.nov === 'f');
    if (!v) { if (evvel) D[NF.get(evvel.nov === 'f' ? evvel.k : S.N.get(evvel.k)?.f)]?.focus({ preventScroll: true }); return; } pan.querySelector('h2').focus({ preventScroll: true }); const b = !sehne() && D.find(x => x.classList.contains('d')); if (!b) return; const r = b.getBoundingClientRect(), y0 = dar.matches ? 66 : 0, y1 = dar.matches ? innerHeight - pan.offsetHeight : innerHeight; if (r.top < y0 || r.bottom > y1) scrollBy({ top: r.top + r.height / 2 - (y0 + y1) / 2, behavior: sakit.matches ? 'auto' : 'smooth' }); };

  // ---- axtarış ----
  let IND = null, TL = [], ti = -1; const tapBagla = () => { tap.hidden = true; nis(sor, { 'aria-expanded': 'false' }).removeAttribute('aria-activedescendant'); };
  const ara = s => { IND ??= [...S.N.values()].filter(x => x.nov !== 'ad' && !M.yukIs?.(x)).map(x => ({ x, ad: M.sade(x.i || x.nov === 'iş' ? isAd(x) : son(x.f)), f: M.sade(x.f ?? ''), q: null })); const w = M.sade(s.trim()), L = w.split(/[\s/#.]+/).filter(Boolean), R = [], gor = new Set(); if (!L.length) return []; for (const z of IND) { const b = z.ad === w ? 0 : z.ad.startsWith(w) ? 1 : z.ad.includes(w) ? 2 : L.every(t => z.ad.includes(t) || z.f.includes(t)) && L.some(t => z.ad.includes(t)) ? 3 : 9; if (b < 9) { R.push([b + (z.x.i ? 0 : 0.3) + (z.x.sinaq || z.x.data ? 0.6 : 0), z.x]); gor.add(z); } } if (R.length < 8) for (const z of IND) if (z.x.qeyd && !gor.has(z)) { z.q ??= M.sade(z.x.qeyd); if (L.every(t => z.q.includes(t))) R.push([5, z.x]); } return R.sort((a, b) => a[0] - b[0] || a[1].ad.length - b[1].ad.length).map(r => r[1]); };
  const tapYaz = () => { if (!sor.value.trim()) return tapBagla(); const L = ara(sor.value); TL = L.slice(0, 40); ti = -1; tap.replaceChildren(...TL.map((x, i) => { const li = nis(el('li', '', el('b', '', adi(x)), el('small', '', x.i || x.nov === 'iş' ? [M.isSinaq(x) ? 'iş' : NOV[x.nov] ?? x.nov, x.f].filter(Boolean).join(' · ') : x.f)), { id: 't' + i, role: 'option', 'aria-selected': 'false' }); li.addEventListener('click', () => sec(i)); return li; }), ...(L.length > TL.length ? [el('li', 'bos', `Yenə ${say(L.length - TL.length)} yer var: adı bir az da dəqiq yaz`)] : L.length ? [] : [el('li', 'bos', 'Belə ad tapılmadı')])); tap.hidden = false; tap.scrollTop = 0; nis(sor, { 'aria-expanded': 'true' }); };
  const sec = i => { const x = TL[i]; if (!x) return; sor.blur(); if (x.i || x.nov === 'iş') git1(x); else git({ nov: 'f', k: x.f }); }, isT = i => { if (!TL.length) return; ti = (i + TL.length) % TL.length; [...tap.children].forEach((l, j) => l.setAttribute('aria-selected', String(j === ti))); tap.children[ti].scrollIntoView({ block: 'nearest' }); nis(sor, { 'aria-activedescendant': 't' + ti }); };

  // ---- başlanğıc: düymələr, klaviatura, ölçü dəyişəndə təzədən çəkmək ----
  const qur = () => { K = S.K; n = K.f.length; K.f.forEach((f, i) => NF.set(f, i)); dusen = new Set(K.dusen); const B = xer.querySelectorAll('.f'); MER = [...xer.querySelectorAll('.m')].map(m => m.querySelectorAll('.f').length); K.ds.forEach((f, i) => { D[f] = B[i]; B[i].title = K.f[f]; }); cutQur(); if (FON.length < CUT.length) $('footer ul').append(el('li', '', `Xəritədə hər faylın ən güclü əlaqələri çəkilib: ${say(FON.length)} xətt (cəmi ${say(CUT.length)}). Fayla toxunanda onun hamısı görünür; hesab həmişə hamısı ilədir.`));
    const ac = m => { const v = !m.classList.contains('acq'); m.classList.toggle('acq', v); nis(m.querySelector('.ac'), { 'aria-expanded': String(v) }); for (const b of m.querySelectorAll('.f')) b.tabIndex = v ? 0 : -1; duzle(); oynat(true); }; for (const m of xer.querySelectorAll('.siq')) { nis(m.querySelector('.ac'), { 'aria-expanded': 'false' }); for (const b of m.querySelectorAll('.f')) b.tabIndex = -1; }
    xer.addEventListener('click', e => { if (sehne()) { const r = xer.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top + xer.scrollTop; let f = -1, s = 26; YER.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < s) { s = d; f = i; } }); if (f >= 0) git({ nov: 'f', k: K.f[f] }); return; } const m = e.target.closest('.ac') ? e.target.closest('.m') : e.target.closest('.siq:not(.acq) ul')?.parentNode, b = e.target.closest('.f'); if (m) ac(m); else if (b) git({ nov: 'f', k: K.f[D.indexOf(b)] }); });
    xer.addEventListener('keydown', e => { const b = e.target.closest('.f'), d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]; if (!b || !d) return; e.preventDefault(); const [x, y] = YER[D.indexOf(b)]; let q = null, s = Infinity; D.forEach((c, i) => { if (c === b || c.tabIndex < 0) return; const dx = YER[i][0] - x, dy = YER[i][1] - y, duz = dx * d[0] + dy * d[1], u = duz + Math.abs(d[0] ? dy : dx) * (d[0] ? 6 : 0.6); if (duz >= 6 && u < s) { s = u; q = c; } }); q?.focus(); });
    bag.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => git1(S.N.get(K.bag[i])))); let gz = 0; sor.addEventListener('input', () => { clearTimeout(gz); gz = setTimeout(tapYaz, agir ? 160 : 0); }); sor.addEventListener('focus', () => sor.value.trim() && tapYaz()); sor.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (tap.hidden) tapYaz(); if (!tap.hidden) isT(e.key === 'ArrowDown' ? ti + 1 : Math.max(ti, 0) - 1); } else if (e.key === 'Enter' && !tap.hidden) { e.preventDefault(); sec(Math.max(0, ti)); } });
    addEventListener('keydown', e => { if (e.key === 'Escape') { if (!tap.hidden) tapBagla(); else if (indi) git(null); } else if (e.key === '/' && document.activeElement !== sor && !e.ctrlKey && !e.metaKey) { e.preventDefault(); sor.focus(); } }); document.addEventListener('pointerdown', e => { if (!e.target.closest('.ax')) tapBagla(); });
    addEventListener('hashchange', () => { const v = oxuU(); if (unvan(v) !== unvan(gozleyen?.v ?? indi)) goster(v); }); let rz = 0; new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (xer.clientWidth === olcu[0] && xer.clientHeight === olcu[1]) return; duzle(); oynat(true); }); }).observe(xer);
    if (K.ilk && !/^#[fsi]=/.test(location.hash)) git({ nov: 's', k: K.ilk.ad, ...(ilkmi(K.ilk.ad) && { bas: K.ilk.bas, tox: K.ilk.tox }) }); else goster(oxuU()); };
  (async () => { try { const x = atob($('#yuk').textContent.trim()), b = new Uint8Array(x.length); for (let i = 0; i < x.length; i++) b[i] = x.charCodeAt(i); const q = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); agir = q.length > 1.2e6; if (agir) isciAc(q); S = sebekeAc(q); qur(); html.classList.add('hazir'); } catch (e) { html.classList.remove('js', 'iz', 'acik'); hal.hidden = false; hal.textContent = 'Canlı şəbəkə açılmadı: brauzer köhnədir və ya fayl yarımçıq yüklənib. Aşağıda fayllar mərtəbə ilə yazılıb, onları oxumaq olar.'; console.error(e); } })();
}
// ayrıca axında (Worker) səhifənin elə öz kodu işləyir: şəbəkəni açır, birinci hesabı əvvəlcədən qızdırır, sonra hər suala cavab göndərir
function hesabci(M, sebekeAc) { let S, isti = false; const hesab = (bas, tox) => { isti = true; return M.proqnoz(S, bas, M.toxac(tox)); };
  self.onmessage = ({ data: d }) => { try { if (d.b) { self.postMessage({ canli: true }); S = sebekeAc(d.b); setTimeout(() => isti || hesab([[S.K.bag[0] ?? S.K.f[0], 1]])); return; } const { yerler, sinaqlar, girisler, kor } = hesab(d.bas, d.tox); for (const L of [yerler, sinaqlar, girisler]) for (const o of L) o.n = null; self.postMessage({ q: d.q, R: { yerler, sinaqlar, girisler, kor } }); } catch (e) { self.postMessage({ xeta: String(e) }); } }; }

// ---- 6. Görünüş ----
const USLUB = `:root{--fon:#0A0F1E;--kart:#121A30;--xett:#24304F;--yazi:#E8ECF8;--solgun:#9AA5C4;--deyisen:#FFB454;--sinir:#4CC9F0;--gizli:#C792EA;--qiriq:#FF5D73;--saglam:#5DE2A5;color-scheme:dark}
*{box-sizing:border-box}
html{background:var(--fon);-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{margin:0 auto;max-width:1520px;padding:0 16px calc(28px + env(safe-area-inset-bottom));color:var(--yazi);font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif;overflow-wrap:anywhere}
button,input{font:inherit;color:inherit}
button{margin:0;background:none;border:0;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
:focus-visible{outline:2px solid var(--sinir);outline-offset:1px}
h1,h2,h3,h4,p,ul,ol{margin:0;padding:0}
ul,ol{list-style:none}
h1{font-size:25px;line-height:1.2;font-weight:650;letter-spacing:-.01em}
h2,h3,h4{font-size:15px;line-height:1.4;font-weight:600}
small{font-size:15px;font-weight:400;color:var(--solgun)}
b{font-weight:600}
[hidden]{display:none!important}
.bas{padding:18px 0 4px}
.bas p{color:var(--solgun)}
.bas .izah{margin-top:8px;color:var(--yazi);max-width:62ch}
.xeb{margin:12px 0;padding:12px 14px;border:1px solid var(--xett);border-radius:12px;background:var(--kart)}
/* axtarış */
.ax{position:sticky;top:0;z-index:10;padding:10px 0;background:linear-gradient(var(--fon) 82%,transparent)}
#q{width:100%;height:48px;padding:0 14px;border:1px solid var(--xett);border-radius:12px;background:var(--kart)}
#q::placeholder{color:var(--solgun);opacity:1}
#q::-webkit-search-cancel-button{filter:invert(.7)}
#tap{position:absolute;left:0;right:0;top:62px;max-height:min(56vh,440px);overflow:auto;padding:4px;border:1px solid var(--xett);border-radius:12px;background:var(--kart);box-shadow:0 18px 40px rgba(0,0,0,.55)}
#tap li{min-height:48px;padding:7px 10px;border-radius:8px;cursor:pointer;line-height:1.3}
#tap li small{display:block}
#tap li[aria-selected=true]{background:var(--xett)}
#tap .bos{color:var(--solgun);cursor:default}
/* xəritə: mərtəbələr, fayllar, sinirlər */
#xer{position:relative}
#xer canvas{position:absolute;left:0;top:0;pointer-events:none}
#k1{transition:opacity .25s}
#ad{position:absolute;left:0;top:0;z-index:2;width:0;height:0;pointer-events:none}
#ad span{position:absolute;left:0;top:0;padding:0 5px;border-radius:7px;background:rgba(10,15,30,.8);font-size:15px;line-height:21px;white-space:nowrap}
#ad .d{color:var(--deyisen)}
.m{position:relative;z-index:1;padding:9px 0 11px;border-top:1px solid var(--xett)}
.m h2{color:var(--solgun);font-weight:400;text-shadow:0 0 4px var(--fon),0 0 6px var(--fon)}
.m h2 b{color:var(--yazi)}
.m ul{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 6px;margin:0 -8px}
.f{display:flex;align-items:center;gap:8px;min-width:44px;min-height:44px;padding:0 10px 0 8px;border-radius:12px;font-size:15px;line-height:1.2;transition:opacity .25s}
.f b{font-weight:500;text-shadow:0 0 3px var(--fon),0 0 6px var(--fon),0 0 7px var(--fon)}
.f i{flex:none;width:7px;height:7px;border-radius:50%;background:#6A79A6;transition:background .2s,box-shadow .3s}
.f[data-b="2"] i{width:9px;height:9px}.f[data-b="3"] i{width:11px;height:11px}.f[data-b="4"] i{width:13px;height:13px}.f[data-b="5"] i{width:15px;height:15px}
.ac{width:100%;min-height:44px;padding:0}
.ac em{float:right;font-style:normal;color:var(--sinir)}
.ac em::after{content:"adları göstər"}
.acq .ac em::after{content:"yığ"}
.js .siq:not(.acq) ul{margin:0;gap:0;cursor:pointer;padding:3px 0 5px}
.js .siq:not(.acq) .f{min-width:0;min-height:0;width:15px;height:15px;padding:0;justify-content:center}
.js .siq:not(.acq) .f b{display:none}
.js .siq:not(.acq) .f i{max-width:11px;max-height:11px}
html:not(.js) .f{cursor:default}
html:not(.js) .ac em,html:not(.js) .ax,html:not(.js) #bag,html:not(.js) .izah{display:none}
@media(hover:hover){.f:hover{background:rgba(36,48,79,.7)}.s:hover,#bag button:hover,.duy:hover{background:rgba(36,48,79,.55)}}
/* işıqlanan yerlər */
.f.g1 i{background:#3B9DBE}
.f.g2 i{background:var(--sinir);box-shadow:0 0 10px rgba(76,201,240,.55)}
.f.g3 i{background:#C9F3FF;box-shadow:0 0 0 3px rgba(76,201,240,.4),0 0 20px 5px rgba(76,201,240,.65)}
.f.gz.g1 i{background:#9A74B4}
.f.gz.g2 i{background:var(--gizli);box-shadow:0 0 10px rgba(199,146,234,.55)}
.f.gz.g3 i{background:#F1DDFF;box-shadow:0 0 0 3px rgba(199,146,234,.4),0 0 20px 5px rgba(199,146,234,.6)}
.f.d i{background:#FFE3BC;box-shadow:0 0 0 3px rgba(255,180,84,.55),0 0 24px 7px rgba(255,180,84,.7)}
.f.g2 b,.f.g3 b{color:#fff}.f.d b{color:var(--deyisen)}
.iz .f:not(.g1,.g2,.g3,.d),.yolu .f:not(.y){opacity:.36}
.iz #k1{opacity:.3}
/* haradan başlamaq */
#bag{margin:2px 0 14px}
#bag ul{display:flex;gap:8px;overflow-x:auto;margin:6px -16px 0;padding:2px 16px 6px;scrollbar-width:none}
#bag button{min-height:48px;padding:6px 14px;border:1px solid var(--xett);border-radius:12px;background:var(--kart);white-space:nowrap;line-height:1.3}
#bag small{display:block}
/* seçilən yer */
#p{padding:0 16px calc(20px + env(safe-area-inset-bottom));background:var(--kart)}
.pb{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:4px;margin:0 -16px;padding:6px 8px;background:var(--kart);border-bottom:1px solid var(--xett)}
.pb h2{flex:1;min-width:0;padding:4px 8px;font-size:18px;line-height:1.25;outline:0}
.pb button{flex:none;min-width:44px;height:44px;border-radius:10px;text-align:center;font-size:20px;line-height:1;color:var(--solgun)}
.pb .geri{padding-bottom:6px;font-size:32px}
#p .yol,#p .serh{margin-top:8px;color:var(--solgun);font-size:15px}
#p .serh{color:var(--yazi)}
.duy{display:block;width:100%;min-height:48px;margin-top:12px;padding:8px 14px;border:1px solid var(--xett);border-radius:12px;color:var(--sinir)}
#p h3{margin-top:20px;padding-bottom:2px;font-size:17px}
#p h4{margin-top:12px;color:var(--solgun)}
.s{display:flex;gap:11px;width:100%;min-height:48px;padding:8px 6px 8px 2px;border-radius:10px;line-height:1.35}
.s>i{flex:none;align-self:flex-start;width:16px;height:16px;margin-top:4px;border-radius:50%;background:radial-gradient(circle,#3B9DBE 3px,transparent 3.6px)}
.s.g2>i{background:radial-gradient(circle,var(--sinir) 4px,rgba(76,201,240,.25) 4.6px,transparent 7px)}
.s.g3>i{background:radial-gradient(circle,#C9F3FF 4px,rgba(76,201,240,.55) 4.8px,rgba(76,201,240,.12) 8px)}
.s.gz>i{background:radial-gradient(circle,#9A74B4 3px,transparent 3.6px)}
.s.gz.g2>i{background:radial-gradient(circle,var(--gizli) 4px,rgba(199,146,234,.25) 4.6px,transparent 7px)}
.s.gz.g3>i{background:radial-gradient(circle,#F1DDFF 4px,rgba(199,146,234,.55) 4.8px,rgba(199,146,234,.12) 8px)}
.s span{min-width:0}
.s small{margin-left:6px}.s .ust{margin:0}
.s em{display:block;font-style:normal;font-size:15px;color:var(--solgun)}
.s.gz em{color:var(--gizli)}
.s .ok{color:var(--saglam)}.s .yox{color:var(--qiriq)}
#p li+li{border-top:1px solid rgba(36,48,79,.6)}
.cem{margin-top:12px;font-size:17px;line-height:1.5}
.cem b{font-size:20px}
.cem small{display:block;margin-bottom:6px}
.reng{display:flex;flex-wrap:wrap;gap:2px 16px;margin-top:8px;color:var(--solgun);font-size:15px}
.reng span::before{content:"";display:inline-block;width:9px;height:9px;margin-right:7px;border-radius:50%;background:var(--sinir)}
.reng .d::before{background:var(--deyisen)}.reng .g::before{background:var(--gizli)}
#p .aciq .serh{margin:0 0 4px 29px}
.aciq .duy{margin:8px 0 12px}
.zen{margin:0 0 10px 9px;padding:2px 0 2px 18px;border-left:2px solid var(--xett)}
#p .zen li{position:relative;padding:3px 0;border:0;font-size:15px}
.zen li::before{content:"";position:absolute;left:-23px;top:11px;width:8px;height:8px;border-radius:50%;background:var(--sinir)}
.zen .gz::before{background:var(--gizli)}.zen .d::before{background:var(--deyisen)}
.zen em{font-style:normal;color:var(--solgun)}.zen .gz em{color:var(--gizli)}
.diq{margin-top:14px;padding:10px 12px;border-left:3px solid var(--deyisen);background:rgba(255,180,84,.08);border-radius:0 10px 10px 0;font-size:15px}
footer{margin-top:28px;padding-top:14px;border-top:1px solid var(--xett);color:var(--solgun);font-size:15px}
footer h2{color:var(--yazi)}
footer li{margin-top:6px;max-width:80ch}
@media(max-width:899px){
.yan{display:contents}
.iki{display:flex;flex-direction:column}
#p{position:fixed;z-index:21;inset:auto 0 0;max-height:62vh;max-height:62dvh;overflow:auto;overscroll-behavior:contain;border-top:1px solid var(--xett);border-radius:18px 18px 0 0;box-shadow:0 -14px 44px rgba(0,0,0,.6)}
.acik body{padding-bottom:64vh}
/* siqnal gedəndə: bütün mərtəbələr bir baxışda, yuxarıda; siyahı aşağıda */
.iz{overflow:hidden}
.iz #xer{position:fixed;z-index:20;inset:0 0 auto;height:43vh;height:43dvh;display:flex;flex-direction:column;justify-content:space-evenly;padding:calc(6px + env(safe-area-inset-top)) 14px 6px;overflow:hidden auto;background:var(--fon)}
.iz #p{inset:43vh 0 0;inset:43dvh 0 0;max-height:none;border-radius:0;box-shadow:none}
.iz .m{display:grid;grid-template-columns:62px minmax(0,1fr);align-items:center;gap:6px;padding:0;border:0}
.iz .m h2{font-size:15px;line-height:20px;white-space:nowrap}
.iz .m h2 b{color:var(--solgun);font-weight:400}
.iz .m h2 small,.iz .m h2 span,.iz .ac em{display:none}
.iz .ac{min-height:0;pointer-events:none}
.js.iz .m ul,.js.iz .m.siq ul{margin:0;padding:0;gap:0;justify-content:center;cursor:default}
.js.iz .m .f,.js.iz .m.siq .f{width:var(--n,20px);height:var(--n,20px);min-width:0;min-height:0;padding:0;justify-content:center;pointer-events:none}
.js.iz .m .f b{display:none}
.js.iz .m .f i{max-width:var(--i,14px);max-height:var(--i,14px)}
}
@media(max-width:899px) and (max-height:520px) and (orientation:landscape){
.iz #xer{inset:0 50% 0 0;height:auto}.iz #p{inset:0 0 0 50%}
}
@media(min-width:900px){
body{padding:0 28px 32px;font-size:15px}
.bas{padding:22px 0 8px}
h1{font-size:28px}
small,.f,.s em,.reng,.zen li,#p .yol,#p .serh,footer,.m h2,#p h4{font-size:14px}
.iki{display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:0 32px;align-items:start}
#xer{grid-column:1;grid-row:2}
footer{grid-column:1;grid-row:3}
.yan{grid-column:2;grid-row:1/4;position:sticky;top:0;display:flex;flex-direction:column;max-height:100vh;padding-bottom:16px}
.ax{position:relative;flex:none}
#bag{margin:6px 0 0}
#bag ul{flex-direction:column;gap:0;margin:6px 0 0;padding:0}
#bag button{width:100%;min-height:44px;padding:6px 10px;border:0;background:none;border-radius:10px;white-space:normal}
#p{flex:0 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;border:1px solid var(--xett);border-radius:16px}
.m{display:grid;grid-template-columns:128px minmax(0,1fr);gap:0 14px;padding:10px 0}
.m h2{padding-top:11px}
.m h2 b,.m h2 small{display:block}
.m h2>button b,.m h2>button small{display:block}
.ac{padding-top:0;margin-top:-11px;padding-top:11px}
.ac em{float:none;display:block;font-size:14px}
.f{padding:0 11px 0 8px}
.iz .f.g2,.iz .f.g3,.iz .f.d{background:rgba(18,26,48,.82)}
}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
`;
