// 7-ci qat: beyin. Sualı yerə çevirir, siqnalı yayır, oyanan hüceyrələrdən cavab yığır: nə dəyər, hansı iş, hansı gizli əlaqə ilə.
import { yig, kenar, gezis, enGuc, ucYol, yolu, FL } from './siqnal.mjs'; import { axtar } from './soz.mjs'; export { FL };
import { secim, ustun, ortaqSira } from './secim.mjs';
import { ozuBax } from './uygun-bax.mjs';

// Balları eynidirsə, sərhəddə faylları oxunma ardıcıllığına görə ayırma.
const acarSira = (a, b) => a < b ? -1 : a > b ? 1 : 0;
export const isSinaq = n => n.nov === 'iş' || (n.sinaq && ((n.nov === 'cagri' && /^(test|it|specify) /.test(n.ad)) || ((n.nov === 'fn' || n.nov === 'metod') && /^(test|Test|should)/.test(n.ad))));
// «yükləmə: fayl» — sınaq faylı açılanda işləyən kod; ayrıca sınaq sayılmır
export const yukIs = n => n.nov === 'iş' && /(^|[: ])yükləmə: /.test(n.ad);
export const altlar = (S, k) => { const n = S.N.get(k); if (!n || n.i === undefined) return []; const x = S.F.get(n.f), R = []; x.o.h.forEach((h, i) => { for (let a = h.ata; a >= 0; a = x.o.h[a].ata) if (a === n.i) { R.push(x.keys[i]); break; } }); return R; };
// sətirdəki ən kiçik hüceyrə
export const setirde = (S, f, l) => { const x = S.F.get(f); if (!x) return null; let e = 0; x.o.h.forEach((h, i) => { if (i && h.a <= l && l <= h.b && (e === 0 || h.b - h.a <= x.o.h[e].b - x.o.h[e].a)) e = i; }); return x.keys[e]; };

// sınağa kömək edən kod (_support, fixtures, __mocks__, helpers) sözlə soruşanda hədəf deyil; «helpers» yalnız sınaq qovluğundadırsa və ya onu ancaq sınaqlar işlədirsə belə sayılır
const DESTEK = /(^|\/)(_support|__support__|fixtures?|__fixtures__|__mocks__)\//i, KOMEKCI = /(^|\/)helpers?\//i, SINAQ_YOLU = /(^|\/)(tests?|specs?|__tests__|e2e|integration|testing|sinaq)\//i;
function destek(S, k) { const f = S.N.get(k).f ?? ''; if (DESTEK.test(f)) return true; if (!KOMEKCI.test(f)) return false; if (SINAQ_YOLU.test(f)) return true; const A = [...(S.G.get(k)?.keys() ?? [])].map(b => S.N.get(b)).filter(n => n?.f && n.f !== f && !n.sened); return A.length > 0 && A.every(n => n.sinaq); }
// söz yalnız sınağın adındadır («görüşün ləğvi»): həmin sınağın keçdiyi funksiyalar, ən azının keçdiyi — birinci
function sinaqdan(S, T) { const { H } = kecen(S), B = new Map(); for (const { k, bal } of T) for (const b of S.isler.get(k) ?? [...(S.E.get(k) ?? [])].filter(b => S.G.get(b)?.get(k)?.n.some(z => z[0] === 'cagirir'))) { const n = S.N.get(b); if (n && !n.sinaq && !n.data && /^(fn|metod)$/.test(n.nov) && !destek(S, b)) B.set(b, (B.get(b) ?? 0) + bal / Math.sqrt(H.get(b)?.size || 1)); } return [...B].map(([k, bal]) => ({ k, bal, tut: 1 })).sort((a, b) => b.bal - a.bal || acarSira(a.k, b.k)).slice(0, 8); }
// ortaq ad (hadisə, ünvan, id, sinif): çağırılmır, sadəcə bir neçə yerdə eyni yazılıb; dəyişsə, hamısı birlikdə dəyişməlidir. Öz tərifi olan ad (funksiya, cədvəl, ayar açarı) bura düşmür
function ortaqYer(S, s) { if (/[\s#]/.test(s) || s.length < 3) return null; const L0 = S.adla.get(s) ?? []; const isareli = /[:/.@-]/.test(s) /* «plan:yeni», «siyahi.deyisdi» — kod adı yox, hadisə və ya açar adıdır */; if (L0.some(k => { const n = S.N.get(k); return !(isareli ? /^(acar|cagri|element|qayda|fn|metod)$/ : /^(acar|cagri|element|qayda)$/).test(n.nov) || (n.data && n.nov === 'acar'); })) return null; const K = new Set(L0); for (const t of ['metn', 'unvan']) { const h = S.H.get('@' + t + ':' + s); if (h) for (const k of [...h.yaz.keys(), ...h.oxu.keys()]) K.add(k); } const L = [...K].filter(k => S.N.has(k) && !S.N.get(k).sened), kod = L.filter(k => !S.N.get(k).sinaq), Z = kod.length ? kod : L; return Z.length > 1 && Z.length <= 12 ? Z : null; }
// sual → başlanğıc hüceyrələr: 'fayl#ad' | 'ad' | 'Sinif.metod' | 'fayl' | 'fayl:12' | 'fayl:12-40' | adi söz
export function hedefTap(S, s) { s = s.trim().replace(/\\/g, '/').replace(/^\.\//, ''); const tam = k => ({ bas: [[k, 1], ...altlar(S, k).map(x => [x, 0.8])], ad: k }), fayl = f => (S.F.has(f) ? f : ([...S.F.keys()].filter(x => x.endsWith('/' + f)).length === 1 ? [...S.F.keys()].find(x => x.endsWith('/' + f)) : null));
  if (S.N.has(s) && s.includes('#')) return tam(s); const m = s.match(/^(.+?):(\d+)(?:-(\d+))?$/); if (m && fayl(m[1])) { const f = fayl(m[1]), K = new Set(), son = S.N.get(f)?.b || 1; /* aralıq faylın sətir sayına qədər kəsilir */ for (let l = Math.min(+m[2], son); l <= Math.min(+(m[3] ?? m[2]), son); l++) K.add(setirde(S, f, l)); return { bas: [...K].map(k => [k, 1]), ad: s }; }
  const f = fayl(s); if (f) return { bas: S.F.get(f).keys.map(k => [k, 1]), ad: f, fayl: true };
  const O = ortaqYer(S, s); if (O) return { bas: O.flatMap(k => tam(k).bas), ad: s, coxlu: O, ortaq: true };
  const [a, b] = s.includes('#') ? s.split('#') : [null, s], son = b.split('.').pop(); let L = (S.adla.get(son) ?? []).filter(k => (!a || S.N.get(k).f.endsWith(a)) && (b === son || k.endsWith('#' + b) || k.endsWith('.' + b))); const kod = L.filter(k => !S.N.get(k).sinaq); if (kod.length) L = kod; if (L.length === 1) return tam(L[0]); if (L.length > 1 && L.length <= 8 && !/\s/.test(s)) return { bas: L.flatMap(k => tam(k).bas), ad: s, coxlu: L };
  const X = axtar(S, s, 40), A0 = X.filter(x => !S.N.get(x.k).sinaq && !destek(S, x.k)).slice(0, 8), T = X.filter(x => isSinaq(S.N.get(x.k))).slice(0, 3), S1 = T.length && T[0].tut > Math.max(0, ...A0.map(x => x.tut)) && T[0].bal > (A0[0]?.bal ?? 0) * 1.1 /* sınağın adı yalnız koddakından çox söz tutanda üstün gəlir */ ? sinaqdan(S, T.filter(x => x.bal >= T[0].bal * 0.75)) : [], A = S1.length ? S1 : A0; if (!A.length) return null;
  const qeyd = S1.length ? `bu sözlər «${S.N.get(T[0].k).ad.replace(/^(test|it|specify) /, '')}» sınağının adındadır, onun keçdiyi yerlər götürüldü${T[0].tut < 1 ? '; sözlərin hamısı tapılmadı, əmin deyiləm' : ''}; bu, təxmindir (dəqiq soruşmaq: fayl#ad)` : A[0].tut < 1 ? 'bu, təxmindir: sözlərin yalnız bir hissəsi tapıldı, düz yer olduğuna əmin deyiləm (dəqiq soruşmaq: fayl#ad)' : 'bu, sözlərə görə təxmindir (dəqiq soruşmaq: fayl#ad)';
  const en = A[0].bal, sec = A.filter(x => x.bal >= en * 0.75).slice(0, 3); const diger = [...new Set([...A, ...A0].map(x => x.k))].filter(k => !sec.some(x => x.k === k)).slice(0, 5); return { qeyd, diger, bas: sec.flatMap(x => [[x.k, x.bal / en], ...altlar(S, x.k).map(z => [z, 0.8 * x.bal / en])]), ad: s, sozle: sec.map(x => x.k), namized: A.map(x => x.k) }; }

// «note.added», «plan:yeni»: kodda sətir kimi yazılan gizli ad — söz axtarışından əvvəl dəqiq tutuşdurulur; «note.*» abunəçiləri də daxildir
const FAYL_SONU = /^\.([cm]?[jt]sx?|py|pyi|rb|go|rs|java|kt|cs|php|c|h|cc|cpp|hpp|swift|vue|svelte|html?|css|scss|less|json|ya?ml|toml|ini|md|txt|sql|sh|ps1|xml)$/i;
const faylKimi = (S, s) => { const u = s.match(/\.[A-Za-z]\w{0,7}$/)?.[0]; return !!u && (FAYL_SONU.test(u) || [...S.F.keys()].some(f => f.endsWith(u))); };
function gizliAd(S, s) { if (!/[.:\/@-]/.test(s) || /[\s#]|:\d+(-\d+)?$/.test(s) || faylKimi(S, s)) return null; const al = a => ['metn', 'unvan'].flatMap(t => { const h = S.H.get('@' + t + ':' + a); return h ? [...h.yaz.keys(), ...h.oxu.keys()] : []; }), D = al(s); if (!D.length) return null;
  for (let i = 1; i < s.length - 1; i++) if (s[i] === '.' || s[i] === ':') D.push(...al(s.slice(0, i + 1) + '*')); const K = [...new Set(D)].filter(k => S.N.has(k) && !S.N.get(k).sened).sort((a, b) => !!S.N.get(a).sinaq - !!S.N.get(b).sinaq); return K.length ? { bas: K.flatMap(k => [[k, 1], ...altlar(S, k).map(x => [x, 0.8])]), ad: s, coxlu: K, ortaq: true } : null; }
// əmrdən gələn hədəf: ünvan yazılıbsa (fayl, fayl#ad, fayl:sətir) və o yer yoxdursa, səssizcə oxşarı götürülmür → { yoxdur: səbəb, yaxin: [oxşar yerlər] }. Fayl var, içində o ad yoxdursa — bütün fayl götürülür və deyilir (h.qeyd)
export function hedefAl(S, s) { s = s.trim().replace(/\\/g, '/').replace(/^\.\//, ''); const h = hedefTap(S, s), st = s.match(/^(.+?):(\d+)(?:-(\d+))?$/); if (st && h && !h.sozle) { const f = S.N.get(h.bas[0]?.[0])?.f, n = f && S.N.get(f)?.b; if (n && +st[2] > n) return { yoxdur: `${f} faylında cəmi ${n} sətir var`, yaxin: [f] }; }
  if (h && !h.sozle) return h; const G = gizliAd(S, s); if (G) return G; const yol = s.split('#')[0].replace(/:\d+(-\d+)?$/, ''), unvan = !/\s/.test(s) && (/#|\//.test(s) || faylKimi(S, yol)); if (!unvan) return h;
  const f = yol && hedefTap(S, yol); if (f?.fayl) return { ...f, qeyd: `bu faylda «${s.slice(yol.length + 1)}» adlı yer yoxdur, bütün fayl götürüldü` }; return { yoxdur: yol && yol !== s ? `${yol} adlı fayl yoxdur` : 'belə fayl yoxdur', yaxin: h?.sozle ?? [] }; }

const GIZLI = new Set(['metn', 'sahe', 'cedvel', 'sutun', 'unvan', 'fayl', 'hal', 'sira', 'cüt', 'forma', 'ortaq', 'birgə']);
// Fayl daxilində eyni səbəbin bir neçə izini müstəqil hadisə saymaq olmaz.
// Hissələri göstəririk, faylı ən güclü hissəsinin balı ilə sıralayırıq.
export function dataYig(S, L) {
  const m = new Map();
  for (const x of L) {
    const f = S.N.get(x[0]).f;
    if (!m.has(f)) m.set(f, new Map());
    const hisse = m.get(f), evvel = hisse.get(x[0]);
    if (!evvel || evvel[1] < x[1]) hisse.set(x[0], x);
  }
  const R = [], sira = (a, b) => b[1] - a[1] || acarSira(a[0], b[0]);
  for (const [f, hisse] of m) {
    const A = [...hisse.values()].sort(sira);
    R.push([f, A[0][1], A]);
  }
  return R.sort(sira);
}
const isleyen = n => n && (n.nov === 'fn' || n.nov === 'metod' || n.nov === 'cagri');
// hüceyrə → ondan keçən işlərin nömrələri
export const kecen = S => S.kecen ??= (() => { const m = new Map(), ad = [...S.isler.keys()]; ad.forEach((a, i) => { for (const k of S.isler.get(a)) (m.get(k) ?? m.set(k, new Set()).get(k)).add(i); }); return { H: m, ad }; })();
// dəyən işlər: funksiya — özündən keçən işlər; sabit, sinif başlığı, açar, üslub, şablon (izdə görünmür) — onu oxuyan funksiyalardan keçən işlər → { T: Map(iş nömrəsi → güc), kor: [heç bir iş keçməyən funksiya] }
const yuklenen = S => S.yuk_ ??= (() => { const m = new Map(); for (const [k, s] of S.isler) if (/(^|[: ])yükləmə: /.test(k)) for (const h of s) (m.get(h) ?? m.set(h, new Set()).get(h)).add(S.N.get(k)?.f ?? k); return m; })();
// gec açılan fayl (importlib, import(), funksiyanın içindəki idxal): izdə yalnız onu birinci açan işdə görünür, amma açan funksiyadan keçən hər iş ondan asılıdır → fayl → açan funksiyalar
const gecAcilan = S => S.gec_ ??= (() => { const R = new Map(), acan = new Map(); const acir = k => { if (acan.has(k)) return acan.get(k); const n = S.N.get(k), x = n?.i && S.F.get(n.f); const r = !!x && isleyen(n) && (x.o.kor.some(z => z[0] >= n.a && z[0] <= n.b && /idxal|import/.test(z[1])) || x.o.i.some(z => z[3] >= n.a && z[3] <= n.b)); acan.set(k, r); return r; };
  for (const [k, s] of S.isler) { if (/(^|[: ])yükləmə: /.test(k)) continue; const F = [...s].filter(h => S.N.get(h)?.nov === 'fayl'); if (!F.length) continue; const A = [...s].filter(acir); for (const f of F) { const m = R.get(f) ?? R.set(f, new Set()).get(f); for (const a of A) m.add(a); } } return R; })();
const DATA = new Set(['oxuyur', 'varis', 'fayl', 'metn', 'sahe', 'cedvel', 'unvan', 'hal', 'ustden', 'ixrac', 'cagirir', 'adla']);
export function deyen(S, B) { if (!S.isler.size) return null; const { H } = kecen(S), T = new Map(), kor = [], qoy = (k, g) => { for (const i of H.get(k) ?? []) if ((T.get(i) ?? 0) < g) T.set(i, g); };
  // fayl yüklənəndə işləyən hüceyrə (bəzəkçi, qeydiyyat, başlanğıc hesab): izi yalnız yükləyən sınaqda görünür → onu işlədən faylların və yükləyən sınaq faylının bütün işləri
  const ustde = k => { for (const [b, e] of S.G.get(k) ?? []) { const v = S.N.get(b)?.nov; if (e.n.some(x => (x[0] === 'cagirir' && v === 'fayl') || (x[0] === 'varis' && (v === 'fn' || v === 'metod')))) return true; } return false; };
  const yukBax = (k0, g0) => { const Y = yuklenen(S).get(k0) ?? ((isleyen(S.N.get(k0)) && ustde(k0)) || gecAcilan(S).has(k0) ? new Set() : null); if (!Y) return; const FL = new Set([S.N.get(k0).f]); for (const [b, e] of S.G.get(k0) ?? []) { const n = S.N.get(b); if (n?.f && !n.sinaq && e.n.some(x => !/^(yol|ata|ustden|verir|birlikde|sened|idxal)$/.test(x[0]))) FL.add(n.f); } for (const f of FL) { for (const k of S.F.get(f)?.keys ?? []) qoy(k, g0 * 0.3); for (const k of gecAcilan(S).get(f) ?? []) qoy(k, g0 * 0.15); } const { ad } = kecen(S); ad.forEach((a, i) => { if (Y.has(S.N.get(a)?.f) && (T.get(i) ?? 0) < g0 * 0.15) T.set(i, g0 * 0.15); }); };
  for (const [k0, g0] of B) {
    const n0 = S.N.get(k0);
    yukBax(k0, g0);
    if (H.has(k0)) qoy(k0, g0);
    if (isleyen(n0)) {
      if (!H.has(k0) && !n0.sinaq && n0.nov !== 'cagri') kor.push(k0);
      continue;
    }
    // Hər dərinlikdə əvvəlcə eyni nöqtəyə gələn yolların maksimumunu seç.
    // Qısa zəif qol sonrakı güclü qolu bağlamır. Dörd addım dövrü məhdudlaşdırır.
    let qat = new Map([[k0, g0]]);
    for (let d = 0; d < 4 && qat.size; d++) {
      const novbeti = new Map();
      for (const [k, g] of qat) for (const [b, e] of S.G.get(k) ?? []) {
        if (b === k0 || !e.n.some(x => DATA.has(x[0]))) continue;
        const w = g * (d === 0 ? e.wb : e.w);
        if (!(w >= 0.03)) continue;
        const n = S.N.get(b);
        if (H.has(b) && isleyen(n)) qoy(b, w);
        else if (S.isler.has(b)) {
          const i = sira(S).get(b);
          if ((T.get(i) ?? 0) < w) T.set(i, w);
        } else if (d < 3 && !isleyen(n) && (novbeti.get(b) ?? 0) < w) {
          novbeti.set(b, w);
        }
      }
      qat = novbeti;
    }
  }
  return { T, H, kor }; }

// ---- qərar neyronu: bir neçə əlaməti bir ehtimala çevirir; çəkilər imtahandan öyrənilir (neyron.mjs) ----
import { NEYRON, isle } from './neyron.mjs';
const SOZ = new Map(); export const parca = s => { let r = SOZ.get(s); if (!r) { if (SOZ.size > 60_000) SOZ.clear(); SOZ.set(s, r = new Set(s.replace(/([a-z\d])([A-Z])/g, '$1 $2').toLowerCase().split(/[^\p{L}\d]+/u).filter(w => w.length > 2 && !/^(test|tests|spec|src|lib|the|and|for|index|main|init|get|set|new)$/.test(w)).map(w => (w.length > 5 ? w.slice(0, 5) : w)))); } return r; }; export const fad = f => f.split('/').pop().replace(/\.\w+$/, '').replace(/\.(test|spec)$/, '');
export const oxsar = (A, B) => { let n = 0; for (const w of A) if (B.has(w)) n++; return n ? n / Math.sqrt(A.size * B.size) : 0; };
export const lg = p => Math.log(Math.max(1e-4, Math.min(0.9999, p)) / (1 - Math.max(1e-4, Math.min(0.9999, p))));
// Əlamətlər. «gəziş», «sıra» və «yol sırası» nisbidir: 50 fayllıq və 900 fayllıq layihədə eyni mənanı verir (neçənci yerdədir, ən güclüdən neçə dəfə zəifdir).
export const ELAMET = { sinaq: ['say', 'gəziş', 'geniş gəziş', 'sıra', 'yol sırası', 'ən güclü yol', 'birbaşa', 'ad', 'fayl adı', 'keçir', 'fokus', 'nadir'], yer: ['say', 'gəziş', 'geniş gəziş', 'sıra', 'yol sırası', 'ən güclü yol', 'birbaşa', 'ad', 'yaxın', 'boy', 'fayl', 'isti fayl', 'birlikdə', 'örtmə', 'nadir'] };
// hansı əlamət yalnız artıra bilər (öyrənmədə işarəsi qorunur)
export const ARTAN = { sinaq: [0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0], sinaqYol: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, -1, 0], yer: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0], yerYol: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0], yerData: [0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0] };
const qovluq = f => f.slice(0, f.lastIndexOf('/') + 1), sonAd = k => (k.split('#')[1] ?? '').split('.').pop();
export const qrupu = fl => (fl & (FL.ad | FL.sened) ? null : fl & FL.hal ? 'sinaq' : fl & FL.sinaq ? null : fl & FL.data ? 'data' : 'yer');
// Bərabər siqnallara tutduqları yerlərin orta sırası verilir.
// Eyni cəmin müxtəlif toplama ardıcıllıqlarındakı yuvarlaqlaşdırma fərqini nəzərə al.


// siqnal + ad + yer → hər namizədin əlamətləri. ek — yalnız «yollar»dan bilinən hüceyrələr; yolBax(i) → [birlikdə, örtmə] | null; nadir — işlərin neçə faizi dəyir
export function elametler(Q, bas, { ek = [], yolBax = () => null, isBax = () => [0, 0], nadir = 0 } = {}) { const R = enGuc(Q, bas), u = ucYol(Q, R), g1 = gezis(Q, bas).P, g5 = gezis(Q, bas, { sf: 0.5 }).P, B = new Set(bas.map(b => b[0])), fl = Q.nd.fl, G = { yer: [], data: [], sinaq: [] }; const gor = new Set(); for (const i of [...R.sira, ...ek]) { if (B.has(i) || gor.has(i)) continue; gor.add(i); G[qrupu(fl[i])]?.push(i); }
  const BF = new Set(), BQ = new Set(), BS = new Set(), FS = new Set(); for (const i of B) { const f = Q.F[Q.nd.f[i]]; if (!f) continue; BF.add(f); BQ.add(qovluq(f)); if (fl[i] & FL.ic) for (const w of parca(sonAd(Q.K[i]))) BS.add(w); for (const w of parca(fad(f))) FS.add(w); }
  const V = new Map(); for (const [q, L] of Object.entries(G)) { if (!L.length) continue; let m1 = 1e-12, m5 = 1e-12; for (const i of L) { if (g1[i] > m1) m1 = g1[i]; if (g5[i] > m5) m5 = g5[i]; } const nis = (x, m) => Math.max(-14, Math.log(Math.max(1e-12, x) / m));
    const r1 = ortaqSira(L, i => g1[i]), rt = ortaqSira(L, i => R.tek[i]);
    let fc = null, fm = 1e-12; if (q === 'yer') { fc = new Map(); for (const i of L) { const f = Q.nd.f[i]; fc.set(f, (fc.get(f) ?? 0) + g1[i]); } for (const x of fc.values()) if (x > fm) fm = x; }
    for (const i of L) { const f = Q.F[Q.nd.f[i]] ?? '', v = [1, nis(g1[i], m1), nis(g5[i], m5), r1.get(i), rt.get(i), lg(u(i)), R.der[i] === 1 ? 1 : 0]; if (q === 'sinaq') { const ad = parca(Q.K[i].replace(/^iş:/, '').split('#').pop()), y = isBax(i); v.push(oxsar(ad, BS), Math.max(oxsar(parca(fad(f)), FS), oxsar(ad, FS)), y[0], y[1], nadir); } else { const y = yolBax(i); v.push(Math.max(oxsar(parca(sonAd(Q.K[i])), BS), oxsar(parca(fad(f)), FS)), BF.has(f) ? 1 : BQ.has(qovluq(f)) ? 0.4 : 0, q === 'data' ? 0 : Math.log(1 + Q.nd.say[i]), fc ? Math.max(-10, Math.log(Math.max(1e-12, fc.get(Q.nd.f[i])) / fm)) : 0, q === 'data' ? 0 : Math.log(1 + Q.nd.fdey[i]), y ? y[0] : 0, y ? y[1] : 0, y ? nadir : 0); } V.set(i, v); } }
  return { R, V, G, g1 }; }
// → { yerler: [{k, p, d, nov, niye, gizli, kim}], sinaqlar: [...], girisler: [...], hami: Map(k → p), deyenler, kor }
// toxunulan sinir güclənir, toxunulmayan zəifləyir (yazının özü məlumdursa — ferq.mjs)
const ADLI = new Set(['metn', 'sahe', 'cedvel', 'unvan', 'fayl', 'hal', 'sutun', 'sira']); export const cekQur = tox => (a, e) => { const T = tox.get(a); if (!T) return e.wb; let q = 1; for (const [nov, w, niye] of e.n) q *= 1 - (ADLI.has(nov) ? (T.has(niye) ? Math.min(0.95, w * 1.8) : w * (T.size ? 0.4 : 0.7)) : nov === 'verir' ? (T.has(niye) ? 0.5 : w * 0.3) : w); return 1 - q; };
// siyahıya düşmə həddi: imtahandan seçilib (pozulan işlərin ≥ 95 %-i siyahıda qalsın)
// Keçmişdə başqa yoldan keçmiş sınaq üçün ilkin hədd «orta»dır.
// Birbaşa izi olan və əvvəllər pozulan sınaq baldan asılı olmadan saxlanır.
const ORTA_SINAQ = 0.03;
export const HEDD = { yer: 0.0002, sinaqYol: ORTA_SINAQ, sinaq: 0.004, pay: 0.2, az: 20, cox: 100 }, GUC = [[0.06, 'güclü'], [0.008, 'orta'], [0, 'zəif']];
export const gucAd = (p, sinaq) => (sinaq ? (p >= 0.12 ? 'güclü' : p >= ORTA_SINAQ ? 'orta' : 'zəif') : GUC.find(g => p >= g[0])[1]);
export function proqnoz(S, bas, { hedd = null, tox = null, xam = false, yalnizOz = false, neyron = S.neyron ?? NEYRON } = {}) {
  const HD = hedd === null ? { ...HEDD, ...S.hedd } : typeof hedd === 'object' ? { ...HEDD, ...hedd } : { yer: hedd, sinaqYol: hedd, sinaq: hedd, pay: 1, az: 0, cox: Infinity }, B = new Map(); for (const [k, g] of bas) if (S.N.has(k)) B.set(k, Math.max(B.get(k) ?? 0, g));
  const Q = yig(S, isSinaq), D = deyen(S, B), nT = D?.T.size ?? 0, tek = [...B.keys()][0], ek = [];
  // yalnız yazılmış yollardan bilinənlər: dəyən işlər və onların keçdiyi yerlər
  if (nT) { const { ad } = kecen(S); for (const i of D.T.keys()) if (S.N.has(ad[i])) ek.push(Q.I.get(ad[i])); for (const [k, t] of D.H) { const n = S.N.get(k); if (!n || n.sinaq) continue; for (const i of t) if (D.T.has(i)) { ek.push(Q.I.get(k)); break; } } }
  const elam = { ek, nadir: nT ? Math.log((S.isler.size + 1) / nT) : 0, yolBax: i => { const t = nT ? D.H.get(Q.K[i]) : null; if (!t) return null; let o = 0; for (const x of t) if (D.T.has(x)) o++; return [o / t.size, o / nT]; }, isBax: i => { const k = Q.K[i], y = S.isler.get(k); return y ? [D?.T.get(sira(S).get(k)) ?? 0, Math.log(1 + y.size)] : [0, 0]; } }, cek = tox?.size ? cekQur(tox) : null, { R, V } = elametler(Q, kenar(S, Q, [...B], cek), elam);
  const novu = (k, n) => (isSinaq(n) ? (nT && S.isler.has(k) ? 'sinaqYol' : 'sinaq') : n.data ? 'yerData' : nT && D.H.has(k) ? 'yerYol' : 'yer');
  // Məcburi işlərin səbəbi modelin balından ayrıdır. Eyni siyahı imtahana da gedir.
  const mecburi = new Map(), yadda = new Map();
  if (nT) {
    const { ad } = kecen(S);
    for (const i of D.T.keys()) {
      const k = ad[i], n = S.N.get(k);
      if (n && !B.has(k) && !yukIs(n)) mecburi.set(k, 'iz');
    }
  }
  if (S.oyr?.size) for (const a of B.keys()) for (const k of S.oyr.get(a) ?? []) {
    const n = S.N.get(k);
    if (!n || B.has(k) || !(isSinaq(n) || (n.sinaq && n.f === k)) || yukIs(n)) continue;
    if (!mecburi.has(k)) mecburi.set(k, 'yaddaş');
    if (!yadda.has(k) || a < yadda.get(k)) yadda.set(k, a);
  }
  if (xam) return {
    X: [...V].map(([i, v]) => ({ k: Q.K[i], nov: novu(Q.K[i], S.N.get(Q.K[i])), v, mecburi: mecburi.has(Q.K[i]) })),
    bas: B, D, mecburi
  };
  const oz = hedd === null ? ozuBax(S, [...B], { tox, cek, elam, nov: i => novu(Q.K[i], S.N.get(Q.K[i])), neyron, elametler }) : null;
  if (yalnizOz) return oz;
  if (oz) for (const i of oz.keys()) if (!V.has(i)) V.set(i, null);
  const hami = new Map(), yerler = [], sinaqlar = [], girisler = [], DT = [], secildi = new Set();
  for (const [i, v] of V) {
    const k = Q.K[i], n = S.N.get(k), nov = novu(k, n), p = oz?.get(i) ?? isle(neyron[nov], v);
    hami.set(k, p);
    const limit = nov === 'sinaqYol' ? HD.sinaqYol : nov === 'sinaq' ? HD.sinaq : n.data ? Math.min(HD.yer, 0.0005) : HD.yer;
    if (!secim(p, limit, mecburi.has(k))) continue;
    const y = R.ata[i] >= 0 ? yolu(S, Q, R, i) : v === null || !(nT && D.H.has(k)) ? [[tek, k, 'birlikde', '', 0]] : [[tek, k, 'birgə', 'işləyəndə birlikdə', 0]], s = y.at(-1), g = y.findLast(z => GIZLI.has(z[2]) && z[3]), o = { k, p, d: R.ata[i] >= 0 ? R.der[i] : 1, nov: s[2], niye: s[3] ?? '', gizli: g ? [g[2], g[3]] : null, kim: y.length > 1 ? s[0] : null, n, yol: y };
    if (isSinaq(n)) {
      // Keçmişdə izi başqa yerdən keçibsə də, yeni dəyişiklik yolunu dəyişə bilər.
      if (!yukIs(n)) {
        sinaqlar.push({ ...o, mecburi: mecburi.has(k), sebeb: mecburi.get(k) });
        secildi.add(k);
      }
    } else {
      if (n.giris) girisler.push(o);
      if (n.data) DT.push([k, p, o]); else yerler.push(o);
    }
  }
  // Modelə düşməmiş məcburi işin sıralama balı 0-dır. Məcburilik ayrıca göstərilir.
  for (const [k, sebeb] of mecburi) {
    if (secildi.has(k)) continue;
    const n = S.N.get(k), p = hami.get(k) ?? 0, a = yadda.get(k) ?? tek;
    const nov = sebeb === 'yaddaş' ? 'öyrənilib' : 'birgə';
    hami.set(k, p);
    sinaqlar.push({ k, p, d: 1, nov, niye: '', gizli: null, kim: null, n, yol: [[a, k, nov, '', 0]], mecburi: true, sebeb });
  }
  for (const [f, p, A] of dataYig(S, DT)) { if (p < HD.yer || B.has(f)) continue; const o = A[0][2]; yerler.push({ ...o, k: f, p, n: S.N.get(f) ?? o.n, hisse: A.slice(0, 3).map(x => S.N.get(x[0])).filter(n => n.i).map(n => n.ad) }); hami.set(f, Math.max(p, hami.get(f) ?? 0)); }
  const sirala = L => L.sort(ustun), hn = S.hn_ ??= [...S.N.values()].filter(n => n.i && !n.sinaq && !n.sened).length, uz = S.tam_ ? Infinity : Math.max(HD.az, Math.min(HD.cox, Math.round(HD.pay * hn))), hamiYer = sirala(yerler), kesik = S.kesik_ = hamiYer.slice(uz); /* S.tam_ — «--hamisi»: say həddi yoxdur; kesik — həddən kənarda qalanlar, ümumi say deyilsin deyə (S.kesik_: «bax» iki şəbəkəni birləşdirəndə də itməsin) */ return { yerler: hamiYer.slice(0, uz), kesik, sinaqlar: sirala(sinaqlar), girisler: sirala(girisler), hami, bas: B, deyenler: D ? D.T.size : null, deyenIs: D ? [...D.T.keys()].map(i => kecen(S).ad[i]).sort(acarSira) : [], kor: D && sinaqYollu(S) ? D.kor : [] }; }
// yalnız əllə yazılan yol varsa («gecə işi»), «sınağı yoxdur» demək olmaz
const sinaqYollu = S => S.syol_ ??= [...S.isler.keys()].some(k => S.N.get(S.N.get(k)?.f)?.sinaq);
const sira = S => S.sira_ ??= new Map([...S.isler.keys()].map((k, i) => [k, i]));
