// Layihə ilə iş: oxu, keş, dayaq (son təmiz hal), şəbəkənin yığılması. Hər şey layihənin .tor/ qovluğunda, qat-qat saxlanır.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { gez, adlar, ELAVE_NOV } from './gez.mjs'; import { oxu as oxuJs } from './oxu-js.mjs'; import { qur } from './sebeke.mjs'; import { tarixce } from './yaddas.mjs'; import { NEYRON } from './neyron.mjs'; import { modelDuz, gecmisDuz } from './uygun.mjs'; import { yerlidir, acMohurlu, bagla, setirBagla, icOxu, muhurVar, muhurYaz } from './yerli.mjs';
import { qaydaYoxla, ayarYoxla } from './qayda.mjs'; import { cev } from './dil.mjs';
import { MODEL_VER } from './secim.mjs'; import { indi } from './gozetci.mjs';
const BURA = path.dirname(fileURLToPath(import.meta.url)); let oxuUmumi = null, oxuPy = null; try { oxuUmumi = (await import('./oxu-umumi.mjs')).oxu; } catch { /* hələ yoxdur */ } try { oxuPy = (await import('./oxu-py.mjs')).oxuPy; } catch { /* hələ yoxdur */ }
const VER = createHash('sha256').update('1.3-pyw|').update(fs.readdirSync(BURA).filter(f => /^(oxu|ortaq)/.test(f)).sort().map(f => fs.readFileSync(path.join(BURA, f), 'utf8')).join('\0')).digest('hex').slice(0, 10);
export const QAT = { qurulus: '1-qurulus/xerite.json', huceyre: '2-huceyre/oxu.json', dayaq: '3-sinir/dayaq.json', yol: '4-yol/yollar.json', tarixce: '5-yaddas/tarixce.json', netice: '5-yaddas/neticeler.jsonl', oyrenilen: '5-yaddas/oyrenilen.json', neyron: '5-yaddas/neyron.json', ozu: '5-yaddas/ozu.json', gecmis: '5-yaddas/gecmis.json', qayda: '6-qayda/qaydalar.json', imtahan: '7-beyin/imtahan.json', ayar: 'ayar.json' };
const hes = s => createHash('sha256').update(s).digest('hex');
export const torYeri = (kok, q) => path.join(kok, '.tor', QAT[q] ?? q);
// qaydalar layihə ilə gəlir və AI-yə göstərilir: hər mətn bir sətrə salınır, uzunu kəsilir ki, qeyd göstəriş kimi oxunmasın
const birSetir = (x, n = 300) => (typeof x === 'string' ? x.replace(/[\s\u0000-\u001f«»]+/g, ' ').trim().slice(0, n) : Array.isArray(x) ? x.slice(0, 200).map(y => birSetir(y)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, birSetir(y, k === 'soz' ? 140 : 300)])) : x);
// ayar və qaydalar layihə ilə paylaşılır və açıq yazılır; qalan hər şey yalnız bu kompüterin möhürü ilə
// səhv qeyd barədə proses boyu bir dəfə deyilir. Fayl var, amma yararsızdırsa, boş obyekt qaytarılır: «qos» onun üstünə yazmır
const deyilen = new Set(), xeberdar = s => { if (deyilen.has(s)) return; deyilen.add(s); process.stderr.write(cev(s) + '\n'); };
function paylasilan(kok, q, v) { const f = torYeri(kok, q), ad = '.tor/' + QAT[q]; try { fs.lstatSync(f); } catch { return v; }
  let j; try { j = JSON.parse(String(icOxu(kok, path.relative(kok, f), ACIQ_HEDD) ?? '').replace(/^\uFEFF/, '')); } catch { xeberdar(`TOR · ${ad}: oxunmadı və ya düzgün JSON deyil, boş sayılır`); return {}; }
  if (!j || typeof j !== 'object' || Array.isArray(j)) { xeberdar(`TOR · ${ad}: məzmun JSON obyekti deyil, boş sayılır`); return {}; }
  const R = q === 'qayda' ? qaydaYoxla(j) : ayarYoxla(j); if (R.atilan) xeberdar(`TOR · ${ad}: forması səhv olan ${R.atilan} qeyd nəzərə alınmadı`); return q === 'qayda' ? birSetir(R.Q) : R.A; }
export const oxuJson = (kok, q, v = null) => { if (q === 'ayar' || q === 'qayda') return paylasilan(kok, q, v); try { return JSON.parse(acMohurlu(torOxu(kok, torYeri(kok, q)))); } catch { return v; } };
export const yazJson = (kok, q, x) => { const f = torYeri(kok, q); fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 }); const m = JSON.stringify(x); fs.writeFileSync(f + '.yeni', /^(ayar|qayda)$/.test(q) ? m : bagla(m), { mode: 0o600 }); fs.renameSync(f + '.yeni', f); if (!/^(ayar|qayda)$/.test(q) && process.env.TOR_ACIQ !== '1') try { muhurYaz(kok); } catch { /* ev yazılmır: növbəti dəfə */ } };
export const kokTap = d => { for (let x = path.resolve(d); ; x = path.dirname(x)) { if (fs.existsSync(path.join(x, '.tor', 'ayar.json'))) return x; if (path.dirname(x) === x) return null; } };

import { oxuGizlet, acarBirles, nisanlar } from './oxu-gizlet.mjs'; import { jsPozuq, jsonPozuq, izi, metnMotarize } from './oxu-pozuq.mjs';
const oxucu = f => (/\.[cm]?[jt]sx?$/.test(f) ? 'js' : /\.py[iw]?$/i.test(f) ? 'py' : 'umumi');
const bos = f => ({ dil: 'namelum', h: [{ ad: f.split('/').pop(), nov: 'fayl', a: 1, b: 1, ata: -1, hes: '', say: 0 }], r: [], i: [], x: [], kor: [[1, 'oxunmadı']] });
// faylları oxu; Python bir prosesdə, birlikdə
export function oxuHamisi(L, { python } = {}) { const R = new Map(), P = []; for (const { yol, metn } of L) { indi(yol); /* gözətçi ilişən faylın adını desin */ const n = oxucu(yol); try { if (n === 'js') R.set(yol, oxuJs(yol, metn)); else if (n === 'py' && oxuPy) P.push({ yol, metn }); else R.set(yol, oxuUmumi ? oxuUmumi(yol, metn) : bos(yol)); } catch (e) { const b = bos(yol); b.kor = [[1, 'oxunmadı: ' + e.message]]; R.set(yol, b); } } indi(''); /* Python faylları bir dəstədə oxunur: orada fayl-fayl irəliləmə görünmür */ if (P.length) { const o = oxuPy(P, { python }); P.forEach((p, i) => R.set(p.yol, o?.[i] ?? (oxuUmumi ? oxuUmumi(p.yol, p.metn) : bos(p.yol)))); } for (const { yol, metn } of L) { const o = R.get(yol); if (o) { indi(yol); yoxlaOxu(o, yol, metn, L.length < 6); oxuGizlet(o, metn); } } indi(''); return R; }
// faylın pozuq olub-olmadığı və bütöv izi (Python və JS öz izini oxuyanda yazır)
function yoxlaOxu(o, yol, metn, deqiq) { const n = oxucu(yol), m = metn.replace(/\r\n?/g, '\n'), kor = o.kor.some(k => /oxunmur|mətn deyil/.test(k[1])); if (kor) { o.iz ??= hes(metn).slice(0, 8); return; } if (n === 'js') { if (/\.[jt]sx$/i.test(yol)) o.iz = izi(m, 'jsx'); /* JSX-in görünən mətni sözlərə düşmür */ const p = jsPozuq(yol, m, deqiq); if (p) { o.pozuq = p; o.iz = hes(m).slice(0, 8); } } else if (o.dil === 'json') { const p = jsonPozuq(yol, m); if (p) { o.pozuq = p; if (p[2] !== 'serh') { /* qırıq fayldan çıxan adlar etibarsızdır */ o.h = o.h.slice(0, 1); o.r = []; o.i = []; o.x = []; } } } else if ((o.dil === 'css' || o.dil === 'sql') && !o.pozuq) { const p = metnMotarize(m, o.dil, /\.(scss|sass|less)$/i.test(yol)); if (p) o.pozuq = p; } o.iz ??= izi(m, o.dil, /\.(scss|sass|less)$/i.test(yol)); }

// v1.0.0 yaddaşı açıq yazırdı. Bu kompüterdə qoşulmuş, dayağı köhnə formada olan və heç bir faylı möhürlənməmiş layihədə o yaddaş bir dəfə möhürlənir; yad .tor/ (nişanı uyğun gəlməyən) keçmir
const kohneHes = s => createHash('sha1').update(s).digest('hex').slice(0, 16), kohneIz = d => Object.values(d.f).some(x => x.h?.length === 16);
// Köçürmə yalnız torun evində möhürlü yaddaş qeydi olmayan layihədə gedir: qeyd varsa, sonradan (git pull ilə) gələn açıq mətn yad yaddaşdır
const TOR_HEDD = 512 * 1024 * 1024, ACIQ_HEDD = 16 * 1024 * 1024; // .tor/ yaddaşı; paylaşılan ayar və qaydalar
const torOxu = (kok, f) => { const b = icOxu(kok, path.relative(kok, f), TOR_HEDD); if (!b) throw new Error('oxunmur'); return b; };
function kohneMohurle(kok) { if (process.env.TOR_ACIQ === '1' || !yerlidir(kok)) return; try { if (muhurVar(kok)) return; const D = torYeri(kok, 'dayaq'), b = torOxu(kok, D); if (b.subarray(0, 4).toString() === 'TOR1') { muhurYaz(kok); return; } if (b[0] !== 123 || !kohneIz(JSON.parse(b))) return;
  const L = ['2-huceyre', '3-sinir', '4-yol', '5-yaddas', '7-beyin'].flatMap(q => { const d = torYeri(kok, q); try { return fs.readdirSync(d).filter(f => /\.jsonl?$/.test(f)).map(f => path.join(d, f)); } catch { return []; } }).map(f => [f, torOxu(kok, f).toString('utf8')]);
  if (L.some(([f, m]) => m.startsWith('TOR1') || (f.endsWith('.jsonl') && m.split('\n').some(x => x && !x.startsWith('{'))))) { muhurYaz(kok); return; }
  muhurYaz(kok); /* qeyd yazılmırsa, köçürmə də olmur */
  for (const [f, m] of L.sort((a, c) => (c[0] === D) - (a[0] === D))) { if (path.basename(f) === 'oxu.json') continue; /* keş: koddan təzədən oxunur */ fs.writeFileSync(f + '.yeni', f.endsWith('.jsonl') ? m.split('\n').filter(Boolean).map(setirBagla).join('') : bagla(m), { mode: 0o600 }); fs.renameSync(f + '.yeni', f); } } catch { /* dayaq yoxdur və ya oxunmur: köhnə yaddaş sayılmır */ } }
// v1.0.0 dayağının izi qısa sha1-dir: məzmunu dəyişməyən fayl yeni izə keçirilir, yoxsa yenilənmədən sonra hər fayl «dəyişib» görünür. Qrafdan kənar girişin izi köhnədə yox idi: ilk ölçülən götürülür
function kohneDayaq(P, d) { if (!d.v1 && !kohneIz(d)) return; let deyisdi = false; for (const [f, x] of Object.entries(d.f)) { if (x.h?.length !== 16 || !P.heslar[f]) continue; const m = icOxu(P.kok, f, ACIQ_HEDD)?.toString('utf8'); if (m === undefined) continue; if (kohneHes(m) === x.h && hes(m) === P.heslar[f]) { x.h = P.heslar[f]; deyisdi = true; } }
  if (d.elaveIz === undefined) { if (P.G.elaveIz) { d.elaveIz = P.G.elaveIz; delete d.v1; deyisdi = true; } else if (!d.v1) { d.v1 = 1; deyisdi = true; } }
  if (deyisdi) try { yazJson(P.kok, 'dayaq', d); } catch { /* növbəti dəfə */ } }

// kes='mezmun' hər faylı yenidən oxuyur. Oxuyucu versiyası və məzmun eynidirsə təhlili təkrarlamır.
// kes=false əvvəlki təhlildən heç vaxt istifadə etmir. Tam sınaq sübutu bu rejimlə yazılır.
export function yukle(kok, { kes = true, yazma = false, subut = kes !== true, gezinti = null, teze = null, qurucu = qur, evez = null, tarixceli = true, oyrenilenli = true, yollu = true, ceki } = {}) {
  kohneMohurle(kok); const ayar = oxuJson(kok, 'ayar', {});
  // Eyni hadisədəki gəzinti yalnız həmin qovluq və istisnalar üçündür. Sübut həmişə diskdən yığılır.
  const uygunGez = !subut && gezinti?.kok === kok && JSON.stringify(gezinti.oxunma) === JSON.stringify(ayar.oxunma);
  const G = uygunGez ? gezinti.G : gez(kok, { oxunma: ayar.oxunma, subut }), kohne = kes ? oxuJson(kok, 'huceyre') : null, K = kohne?.ver === VER ? kohne.f : {}, F = {}, O = new Map(), L = [], heslar = {};
  let izDeyisdi = false;
  for (const f of G.fayllar) {
    const k = K[f.yol], eyni = k && k.v === f.vaxt && k.b === f.boy && k.c === f.iz;
    if (kes === true && !subut && eyni && !teze?.has(f.yol)) { F[f.yol] = k; continue; }
    let metn;
    metn = icOxu(kok, f.yol, ACIQ_HEDD)?.toString('utf8'); if (metn === undefined) { G.natamam = true; continue; }
    const h = hes(metn);
    if (k && k.h === h) {
      if (!eyni) izDeyisdi = true;
      F[f.yol] = eyni ? k : { ...k, v: f.vaxt, b: f.boy, c: f.iz };
      continue;
    }
    F[f.yol] = { v: f.vaxt, b: f.boy, c: f.iz, h, o: null };
    L.push({ yol: f.yol, metn });
  }
  const Y = oxuHamisi(L, { python: process.env.TOR_PYTHON || undefined }); /* .tor/ayar.json layihə ilə gələ bilər: kodu oxuyan proqram oradan götürülmür */ if (L.length) { const ks = Object.values(F).map(x => x.o).filter(Boolean), M = nisanlar(ks), T = [...Y.values()], Mt = nisanlar(T); acarBirles(ks, new Set([...Mt].filter(x => !M.has(x))), [...ks, ...T]); acarBirles(T, new Set([...M, ...Mt]), [...ks, ...T]); } for (const [f, o] of Y) F[f].o = o; const deyisdi = izDeyisdi || L.length || Object.keys(K).length !== Object.keys(F).length; if (yazma && deyisdi) yazJson(kok, 'huceyre', { ver: VER, f: F });
  for (const f of G.fayllar) if (F[f.yol]) { O.set(f.yol, F[f.yol].o); heslar[f.yol] = F[f.yol].h; }
  const ad = adlar(kok, G.hamisi), sec = { fayllar: G.hamisi, ...ad, kok, ceki, yollar: yollu ? oxuJson(kok, 'yol')?.yollar : null, oyrenilen: oyrenilenli ? oxuJson(kok, 'oyrenilen') : null };
  const N = oyrenilenli ? oxuJson(kok, 'neyron') : null, OZ = oyrenilenli && yerlidir(kok) ? oxuJson(kok, 'ozu') : null, ozM = modelDuz(OZ) ? OZ : null, uygun = N?.ver === MODEL_VER && N.neyron && ['sinaq','sinaqYol'].every(k => Array.isArray(N.neyron[k]) && N.neyron[k].length === NEYRON[k].length && N.neyron[k].every(Number.isFinite)) && Object.keys(N.neyron).length === 2 && N.hedd?.sinaqYol >= 0 && N.hedd.sinaqYol <= 1 && Number.isFinite(N.hedd.sinaqYol), neyronQoy = X => { if (uygun) { X.neyron = { ...NEYRON, ...N.neyron }; X.hedd = { sinaqYol: N.hedd.sinaqYol }; } if (ozM) { X.ozu = { M: ozM, C: () => gecmisDuz(oxuJson(kok, 'gecmis')?.C) }; if (ozM.isleyir) X.hedd = { ...X.hedd, cox: ozM.cox }; } return X; }; // alət yenilənib əlamətləri dəyişibsə, köhnə öyrənmə işlədilmir (`tor imtahan` təzələyir)
  let S = neyronQoy(qurucu(O, { ...sec, tarixce: tarixceli ? oxuJson(kok, 'tarixce') : null }));
  return { kok, ayar, G, O, F, heslar, S, sec, neyronQoy, kes: c => { const X = qur(O, { ...sec, tarixce: tarixce(kok, S, { bitis: c + '^' }) }); if (uygun) X.neyron = { ...NEYRON, ...N.neyron }; return X; }, tarixceQur() { const t = tarixce(kok, S, { kohne: oxuJson(kok, 'tarixce') }); if (t) { yazJson(kok, 'tarixce', t); sec.tarixce = t; this.S = S = neyronQoy(qur(O, { ...sec, tarixce: t })); } return t; } }; }
// yaddaşda sınaq: fayl dəyişsə (metn null — silinsə) şəbəkə necə olar
export function sina(P, deyisen, yungul = false) { const O = new Map(P.O), ham = new Set(P.G.hamisi), Y = oxuHamisi(Object.entries(deyisen).filter(([, m]) => m != null).map(([yol, metn]) => ({ yol, metn })), { python: process.env.TOR_PYTHON || undefined }); acarBirles([...Y.values()], P.acarlar ??= nisanlar(P.O.values()), [...P.O.values(), ...Y.values()]); for (const [f, m] of Object.entries(deyisen)) { if (m == null) { O.delete(f); ham.delete(f); } else { O.set(f, Y.get(f)); ham.add(f); } } const S = qur(O, { ...P.sec, fayllar: [...ham], yungul }); return P.neyronQoy && !yungul ? P.neyronQoy(S) : S; }
// dayaq: son təmiz halın oxusu
// Qrafdan kənar girişin izi (asılılıqlar, .env, torun oxumadığı fayllar) yalnız alətin HƏMİN buraxılışı ilə ölçüləndə tutuşdurulur: hansı faylın «oxunmayan» sayıldığı oxuyucudan (VER), nəyin qatıldığı isə ölçü üsulundan (ELAVE_NOV) asılıdır.
// Alət yenilənibsə, köhnə izlə fərq layihənin dəyişməsi demək deyil — yoxsa dəyişməyən layihədə hər əmr «tam yoxlama lazımdır» deyərdi. Yeni iz götürülür; fərq vardısa, bu, bir dəfə deyilir
const ELAVE_VER = ELAVE_NOV + ':' + VER;
function elaveKoc(P, d, sus) { if (!P.G.elaveIz || d.elaveVer === ELAVE_VER || d.elaveIz === undefined) return; const ferq = d.elaveIz !== P.G.elaveIz; d.elaveIz = P.G.elaveIz; d.elaveVer = ELAVE_VER; try { yazJson(P.kok, 'dayaq', d); } catch { /* növbəti dəfə */ }
  if (ferq && !sus) xeberdar('TOR yenilənib: koddan kənar girişlərin (asılılıqlar, .env, torun oxumadığı fayllar) izi yenidən götürüldü. Yenilənmədən əvvəl onlarda dəyişiklik olubsa, bu müqayisədə görünməyəcək.'); }
// əvvəl oxunmuş, indi ölçü həddini aşan fayl silinməyib: köhnə oxusu dayaqda qalır — kiçiləndə onunla tutuşdurulur
const boyuyen = (P, d) => (d ? (P.G.atilan.boyuk ?? []).filter(f => Object.hasOwn(d.f, f)) : []);
export const dayaqYaz = (P, subut = { hal: "başlanğıc" }) => { const d = P.G.atilan.boyuk?.length ? oxuJson(P.kok, 'dayaq') : null, qalan = Object.fromEntries(boyuyen(P, d).map(f => [f, d.f[f]])); return yazJson(P.kok, 'dayaq', { subut, vaxt: new Date().toISOString(), ver: VER, f: { ...qalan, ...Object.fromEntries(Object.entries(P.F).map(([f, x]) => [f, { h: x.h, o: x.o }])) }, hamisi: P.G.hamisi, elaveIz: P.G.elaveIz, elaveVer: ELAVE_VER }); };
export function dayaq(P, qurucu = qur, { sus = false } = {}) { const d = oxuJson(P.kok, 'dayaq'); if (!d) return null; kohneDayaq(P, d); elaveKoc(P, d, sus); const boyuk = boyuyen(P, d), kenar = new Set(boyuk), deyisen = []; for (const f of new Set([...Object.keys(d.f), ...Object.keys(P.heslar)])) if (!kenar.has(f) && d.f[f]?.h !== P.heslar[f]) deyisen.push(f);
  // indi oxuna bilməyən fayl «silinib» sayılmır: hər iki tərəfdən kənarda qalır və bir dəfə deyilir
  if (boyuk.length && !sus) xeberdar(`DİQQƏT: ${boyuk.length} fayl çox böyükdür, oxunmadı: ${boyuk.slice(0, 4).map(f => `«${f}»`).join(', ')}${boyuk.length > 4 ? ' …' : ''} (hədd 1,5 MB; json, txt, md, yaml, xml üçün 400 kB)`); const elaveFerq = !!P.G.elaveIz && d.elaveIz !== P.G.elaveIz; if (!deyisen.length) return { deyisen, elaveFerq, boyuk, S: P.S };
  // oxuyucu yenilənibsə: dəyişməyən faylın təzə oxusu götürülür, dəyişənin köhnəsi qalır — dəyişiklik itmir
  const teze = d.ver !== VER; if (teze && d.sz !== VER) { for (const [f, x] of Object.entries(d.f)) { if (P.heslar[f] === x.h) x.o = P.O.get(f); else if (x.o) oxuGizlet(x.o); } d.sz = VER; try { yazJson(P.kok, 'dayaq', d); } catch { /* növbəti dəfə */ } } // köhnə oxuda süzgəcin buraxdığı açar qalmasın
  const O = new Map(Object.entries(d.f).filter(([f]) => !kenar.has(f)).map(([f, x]) => [f, teze && P.heslar[f] === x.h ? P.O.get(f) : x.o])); return { deyisen, elaveFerq, boyuk, kohnelib: teze || elaveFerq, S: P.neyronQoy(qurucu(O, { ...P.sec, fayllar: d.hamisi })) }; }
