// Torun imtahanı: layihənin NÜSXƏSİNDƏ hüceyrələr qəsdən bir-bir pozulur, bütün sınaqlar işləyir, düşənlər torun əvvəlcədən dediyi siyahı ilə tutuşdurulur.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { gez, gizliFayl, istisnadir, qovluqYox } from './gez.mjs'; import { imza } from './yerli.mjs'; import { sinaqTap, islet, pythonSec } from './sinaq.mjs'; import { pozuntular, sec, poz } from './mutant.mjs'; import { proqnoz, kecen, HEDD, ARTAN } from './beyin.mjs'; import { sinaqAcar } from './sebeke.mjs'; import { NEYRON, isle, oyret } from './neyron.mjs'; import { tehlukeli, yaxinlar } from './tehluke.mjs';
import { secim, ortaqHedd } from './secim.mjs';
// nüsxə: yalnız layihənin öz faylları; node_modules — keçid (köçürülmür)
export function nusxe(kok) { const d = fs.mkdtempSync(path.join(os.tmpdir(), `tor-imtahan-${process.pid}-`)), G = gez(kok); const kocur = f => { const h = path.join(d, f); fs.mkdirSync(path.dirname(h), { recursive: true }); fs.copyFileSync(path.join(kok, f), h); }; G.hamisi.forEach(kocur);
  // sınaq qovluqlarında git-in görmədiyi məlumat faylları (*.wav, *.jsonl …) — onlarsız sınaq yalandan düşür. İstisna edilmiş yol və git-in görmədiyi sınaq faylı köçürülmür
  { const yox = istisnadir(kok), T = sinaqTap(kok, G.fayllar.map(f => f.yol)), V = new Set(G.hamisi), Q = [...new Set([...T.js, ...(T.py?.fayllar ?? [])].map(f => path.posix.dirname(f)))].filter(x => x !== '.'); const ic = (r, dr) => { if (dr > 8) return; let es; try { es = fs.readdirSync(path.join(kok, r), { withFileTypes: true }); } catch { return; } for (const e of es) { const q = r + '/' + e.name; if (e.isDirectory()) { if (!qovluqYox(e.name)) ic(q, dr + 1); } else if (e.isFile() && !V.has(q) && !gizliFayl(q) && !yox(q) && !/\.(test|spec)\.\w+$|(^|\/)(test[-_][^/]*|[^/]*_test)\.\w+$/.test(q) && !/\.pyc$/.test(q)) { V.add(q); if (fs.statSync(path.join(kok, q)).size < 5e6) kocur(q); } } }; for (const q of Q) ic(q, 0); } const nm = path.join(kok, 'node_modules'); if (fs.existsSync(nm)) fs.symlinkSync(nm, path.join(d, 'node_modules'), 'junction'); return d; }
export function nusxeSil(d) { if (!/tor-imtahan-/.test(d)) return; const sok = q => { for (const e of fs.readdirSync(q, { withFileTypes: true })) { const h = path.join(q, e.name); if (e.isSymbolicLink()) try { fs.unlinkSync(h); } catch { fs.rmdirSync(h); } else if (e.isDirectory()) sok(h); } }; try { sok(d); } catch { /* qalanını rmSync silir */ } fs.rmSync(d, { recursive: true, force: true }); }
// əvvəlki imtahan yarıda kəsilibsə, nüsxəsi müvəqqəti qovluqda qalıb: sahibi olan proses daha yoxdursa, silinir
export function qaliqSil() { let L = []; try { L = fs.readdirSync(os.tmpdir()); } catch { return; } for (const e of L) { const m = e.match(/^tor-imtahan-(?:ev-)?(\d+)-\w+$/); if (!m || +m[1] === process.pid) continue; let sag = true; try { process.kill(+m[1], 0); } catch (x) { sag = x.code === 'EPERM'; } if (!sag) nusxeSil(path.join(os.tmpdir(), e)); } }
// imtahanın öz «ev» qovluğu: sınaqlar istifadəçinin öz qovluğuna, ayarlarına və müvəqqəti fayllarına yox, bura yazır
function evQur() { const ev = fs.mkdtempSync(path.join(os.tmpdir(), `tor-imtahan-ev-${process.pid}-`)), r = path.join(ev, 'AppData', 'Roaming'), l = path.join(ev, 'AppData', 'Local'), t = path.join(l, 'Temp'); fs.mkdirSync(t, { recursive: true }); fs.mkdirSync(r); const pub = process.env.PYTHONUSERBASE ?? (process.platform === 'win32' ? process.env.APPDATA && path.join(process.env.APPDATA, 'Python') : process.platform === 'linux' ? path.join(os.homedir(), '.local') : null);
  return { ev, env: { HOME: ev, USERPROFILE: ev, APPDATA: r, LOCALAPPDATA: l, TEMP: t, TMP: t, TMPDIR: t, ...(pub ? { PYTHONUSERBASE: pub } : {}) } }; }
const gozleme = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// → { baza: { 'fayl :: ad': true }, qacis: ms, mutant: [{ k, f, setir, nov, ne, dusen: [...] }] }
export function heqiqet(kok, S, { n = 60, her = 1, yollar = null, vaxt = 60_000, python, mesgul = null, yaz = () => {}, kohne = null, sure = Infinity } = {}) { python = pythonSec(kok, python); /* nüsxədə .venv yoxdur */ qaliqSil(); const d = nusxe(kok), { ev, env } = evQur(), son = Date.now() + sure; try { const G = gez(d), T = sinaqTap(d, G.fayllar.map(f => f.yol), { icra: true }); if (!T.js.length && !T.py) return { xeta: 'bu layihədə node:test, vitest, jest, mocha, unittest və ya pytest sınağı tapmadım' };
    const b1 = islet(d, T, { vaxt, python, env, temiz: true }), b2 = islet(d, T, { vaxt, python, env, temiz: true }); if (b1.xeta || b2.xeta) return { xeta: b1.xeta || b2.xeta }; const baza = [...b1.hal].filter(([k, x]) => x.kecdi && !x.kec && b2.hal.get(k)?.kecdi && !b2.hal.get(k)?.kec).map(x => x[0]); if (!baza.length) return { xeta: 'heç bir sınaq keçmir: ' + (b1.xeta ?? '') }; yaz(`dəst: ${baza.length} sınaq, ${b1.ms} ms`);
    const X = yaxinlar(S, tehlukeli(S, f => fs.readFileSync(path.join(d, f), 'utf8')), yollar, [...T.js, ...(T.py?.fayllar ?? [])]); let xaric = 0; const L = []; for (const [k, c] of S.N) { if (c.sinaq || c.sened || !c.i || !/^(fn|metod|cagri|deyer)$/.test(c.nov) || !/\.([cm]?[jt]sx?|py)$/.test(c.f)) continue; if (X.has(k)) { xaric++; continue; } const x = S.F.get(c.f), ic = x.o.h.filter((h, i) => h.ata === c.i && i).map(h => [h.a, h.b]), m = fs.readFileSync(path.join(d, c.f), 'utf8'), P = pozuntular(c.f, m, c.a, c.b, ic); if (P.length) for (const p of sec(P, k, her)) L.push({ k, f: c.f, ...p, ne: /['"`]/.test(p.ne) ? `mətn ‹${imza(p.ne)}›` : p.ne }); }
    // hər fayldan bərabər: hansı fayl çox böyükdürsə, imtahanı tutmasın
    const Q = new Map(); for (const x of L) (Q.get(x.f) ?? Q.set(x.f, []).get(x.f)).push(x); const sira = []; for (let i = 0; sira.length < Math.min(n, L.length); i++) for (const q of Q.values()) if (q[i] && sira.length < n) sira.push(q[i]); const M = [], var_ = new Map((kohne ?? []).map(x => [x.k + x.setir + x.ne, x]));
    for (const [i, x] of sira.entries()) { const e = var_.get(x.k + x.setir + x.ne); if (e) { M.push(e); continue; } if (Date.now() > son) break; while (mesgul?.()) gozleme(15_000); const f = path.join(d, x.f), m = fs.readFileSync(f, 'utf8'); let r; try { fs.writeFileSync(f, poz(m, x)); r = islet(d, T, { vaxt: Math.max(15_000, b1.ms * 4), python, env, temiz: true }); } finally { fs.writeFileSync(f, m); } if (r.xeta) return { xeta: r.xeta }; M.push({ k: x.k, f: x.f, setir: x.setir, nov: x.nov, ne: x.ne, ms: r.ms, dusen: baza.filter(b => !r.hal.get(b)?.kecdi || r.hal.get(b)?.kec) }); if (i % 20 === 19) yaz(`${i + 1} / ${sira.length} pozuntu`); }
    return { baza, cemi: b1.hal.size, qacis: b1.ms, huceyre: L.length, xaric, mutant: M }; } finally { nusxeSil(d); nusxeSil(ev); } }

// ---- tutuşdurma: tor hər pozuntu üçün əvvəlcədən nə deyərdi ----
const isAc = (S, b) => { const i = b.indexOf(' :: '), f = b.slice(0, i), a = b.slice(i + 4); return sinaqAcar(S.F, f, a) ?? (S.isler.has('iş:' + f + ':' + a) ? 'iş:' + f + ':' + a : f); };
// hər pozuntu → { m, D: düşən işlər, X: [{ k, nov, v }], T: dəyən işlər }
export function numuneler(S, H) { const ac = new Map(H.baza.map(b => [b, isAc(S, b)])), isler = new Set(ac.values()), R = []; /* imtahana düşməyən iş (istisna edilib, nüsxədə keçmir) nə siyahıda sayılır, nə də «düşmədi» kimi öyrədilir */ for (const m of H.mutant) { if (!m.dusen.length || !S.N.has(m.k) || S.N.get(m.k).nov === 'tip') continue; const { X, D, mecburi } = proqnoz(S, [[m.k, 1]], { xam: true }), T = new Set(D ? [...D.T.keys()].map(i => kecen(S).ad[i]) : []); R.push({ m, M: new Set([...mecburi.keys()].filter(k => isler.has(k))), D: new Set(m.dusen.map(b => ac.get(b))), X: X.filter(x => x.nov.startsWith('sinaq') && isler.has(x.k)), T: new Set([...T].filter(k => isler.has(k))) }); } return { R, isler }; }
// neyronun öyrədilməsi: başlanğıc — paketlə gələn çəkilər, layihənin öz pozuntuları onları dəqiqləşdirir
export function oyretIs(R, evvel, l2 = 4) { const W = {}; for (const nov of ['sinaq', 'sinaqYol']) { const X = [], Y = [], g = []; for (const r of R) for (const x of r.X) if (x.nov === nov) { X.push(x.v); Y.push(r.D.has(x.k) ? 1 : 0); g.push(1 / Math.sqrt(1 + r.D.size)); } if (Y.filter(Boolean).length >= 8) W[nov] = oyret(X, Y, { g, l2, evvel: evvel[nov], artan: ARTAN[nov] }); } return { ...evvel, ...W }; }
// İmtahanın sıralaması və həddi tətbiqdəki eyni secim() qaydasına tabedir.
export function sirala(r, W) {
  const L = r.X.map(x => [x.k, isle(W[x.nov], x.v), x.nov, x.mecburi || r.M?.has(x.k)]);
  const var_ = new Set(L.map(z => z[0]));
  for (const k of r.M ?? []) if (!var_.has(k)) L.push([k,0,'sinaq',true]);
  return L.sort((a,b) => b[1]-a[1] || (a[0]<b[0] ? -1 : a[0]>b[0] ? 1 : 0));
}
export function secilenIsler(L,t) {
  return new Set(L.filter(([,p,nov,m]) => secim(p,nov === 'sinaq' ? HEDD.sinaq : t,m)).map(x=>x[0]));
}
const pay = (r,L,t) => {
  const s = secilenIsler(L,t);
  let n = 0;
  for (const k of r.D) if (s.has(k)) n++;
  return [n/r.D.size,s.size];
};
// ən böyük hədd ki, düşən işlərin ≥ hedef payı siyahıda qalsın
export function heddSec(P, hedef = 0.97) { const N = [...new Set(P.flatMap(({ r, L }) => L.filter(x => x[2] === 'sinaqYol' && r.D.has(x[0])).map(x => x[1])))].sort((a, b) => b - a); let en = 0; for (const t of N) { const o = P.reduce((s, { r, L }) => s + pay(r, L, t)[0], 0) / P.length; if (o >= hedef) { en = t; break; } } return N.length ? ortaqHedd(en * 0.8) : HEDD.sinaqYol; }
// öyrənilən çəkilər nə vaxt yazılır: nümunə kifayətdir, tutma azalmır (ya artır, ya siyahı qısalır), MRR və birinci sətir hazır çəkilərdən aşağı deyil
export const aktivOlsun = ({ n, yer, hisse, tutma, ilkin, uz, olcu, yeni, kohne }) => n >= 8 && yer >= hisse && tutma >= ilkin-1e-12 && (tutma > ilkin+1e-12 || uz < olcu-1e-12) && yeni.mrr >= kohne.mrr-1e-12 && yeni.bir >= kohne.bir-1e-12;
// Çarpaz yoxlama: pozuntular 5 hissəyə bölünür; hər hissə yalnız qalan dördündən öyrənən neyronla yoxlanır → dürüst rəqəm
export function tutusdur(S, H, { evvel = NEYRON, hisse = 5, hedef = 0.97, oyrenen = true } = {}) { const { R, isler } = numuneler(S, H), P = [], n = R.length; if (!n) return { n: 0 };
  // hissələr yer (hüceyrə) üzrə: eyni yerin iki pozuntusu həm öyrənmədə, həm yoxlamada olmasın
  const yer = [...new Set(R.map(r => r.m.k))], hs = new Map(yer.map((k, i) => [k, i % hisse])); const hedler = [];
  for (let h = 0; h < hisse; h++) { const A = R.filter(r => hs.get(r.m.k) !== h), B = R.filter(r => hs.get(r.m.k) === h); if (!B.length) continue; const W = oyrenen && A.length >= 8 ? oyretIs(A, evvel) : evvel, t = A.length >= 8 ? heddSec(A.map(r => ({ r, L: sirala(r, W) })), hedef) : HEDD.sinaqYol; hedler.push(t); for (const r of B) P.push({ r, L: sirala(r, W), t }); }
  const orta = f => P.reduce((s, x) => s + f(x), 0) / P.length, W = oyrenen && R.length >= 8 ? oyretIs(R, evvel) : evvel, L0 = R.map(r => ({ r, L: sirala(r, W) })), t = R.length >= 8 ? heddSec(L0, hedef) : null, ilk = N => orta(({ r, L }) => { const s = new Set(L.slice(0, N).map(x => x[0])); let n = 0; for (const k of r.D) if (s.has(k)) n++; return n / Math.min(N, r.D.size); });
  // Yalnız təlimdən kənar hissələr. Brier burada şərti diaqnostikadır.
  let xeta2 = 0, sayBal = 0, ilkin = 0, olcu = 0;
  for (const {r,L} of P) {
    for (const [k,p] of L) { xeta2 += (p-Number(r.D.has(k)))**2; sayBal++; }
    const [tut,uz] = pay(r,sirala(r,evvel),HEDD.sinaqYol);
    ilkin += tut/n; olcu += uz/n;
  }
  const tutma = orta(({r,L,t})=>pay(r,L,t)[0]), uz = orta(({r,L,t})=>pay(r,L,t)[1]);
  // sıralama da pisləşməməlidir: düşən ilk işin orta tərs yeri (MRR) və birinci sətrin düzlüyü, yenə təlimdən kənar hissələrdə
  const sira = f => { let mrr = 0, bir = 0; for (const x of P) { const i = f(x).findIndex(z => x.r.D.has(z[0])); if (i >= 0) mrr += 1 / (i + 1) / n; if (!i) bir += 1 / n; } return { mrr, bir }; };
  const yeni = sira(x => x.L), kohne = sira(x => sirala(x.r, evvel)), dahaYaxsi = aktivOlsun({ n, yer: yer.length, hisse, tutma, ilkin, uz, olcu, yeni, kohne });
  return { n, dahaYaxsi, mrr: yeni.mrr, mrrEvvel: kohne.mrr, ilkin, brier: sayBal ? xeta2/sayBal : null, sayBal, say: isler.size, tutma: orta(({ r, L, t }) => pay(r, L, t)[0]), biri: orta(({ r, L, t }) => (pay(r, L, t)[0] > 0 ? 1 : 0)), tam: orta(({ r, L, t }) => (pay(r, L, t)[0] === 1 ? 1 : 0)), siyahi: orta(({ r, L, t }) => pay(r, L, t)[1] / isler.size), birinci: orta(({ r, L }) => (r.D.has(L[0]?.[0]) ? 1 : 0)), ilk5: ilk(5), deyenTutma: orta(({ r }) => { let n = 0; for (const k of r.D) if (r.T.has(k)) n++; return n / r.D.size; }), deyenSiyahi: orta(({ r }) => r.T.size / isler.size), neyron: { sinaq: W.sinaq, sinaqYol: W.sinaqYol }, hedd: t, hal: P.map(({ r, L, t }) => { const s = secilenIsler(L,t); return { ...r.m, tutulan: [...r.D].filter(k => s.has(k)).length, siyahi: s.size, iten: [...r.D].filter(k => !s.has(k)) }; }) }; }
