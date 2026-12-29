// `yaz`: hər sınağın (və ya verilən əmrin) işləyəndə keçdiyi hüceyrələri yazır → 4-cü qat. Layihənin kodunu dəyişmir.
import { anlasilmirMetn } from './cerceve.mjs'; import { yukle, yazJson, oxuJson, dayaq, dayaqYaz } from './layihe.mjs'; import { yolYaz, tap, tamEmr } from './yol.mjs'; import { sinaqTap, islet, komekciFayl, izliSinaq } from './sinaq.mjs'; import { qebul, veziyyet, siyahiIzleri, itenSinaq } from './qebul.mjs'; import { setirde } from './beyin.mjs';
export default async function ({ kok, soz, bay, yaz, bit }) { const P = yukle(kok, { yazma: true }), i = soz.indexOf('--'); let r, gozlenen = [], isleyen = []; if (i >= 0) { const ad = soz.slice(0, i).join(' ') || soz.slice(i + 1).join(' '); r = await yolYaz({ kok, emrler: [{ ad, emr: soz.slice(i + 1) }], python: P.ayar.python, vaxt: +(bay.vaxt ?? 600) * 1000 }); } else { const T = tap(kok, { python: P.ayar.python }); for (const e of T) if (e.anlasilmir) yaz('TOR · ' + anlasilmirMetn(e.emr, e.anlasilmir, e.qovluq)); if (!T.length) bit('Sınaq tapmadım. İstənilən əmrin yolunu belə yaz: tor yaz "<işin adı>" -- node src/main.js …'); isleyen = T.flatMap(e => e.fayllar ?? []); r = await yolYaz({ kok, isler: T, python: P.ayar.python, vaxt: +(bay.vaxt ?? 600) * 1000 }); gozlenen = isleyen; }
  // Sonrakı iz yazısı uğursuzdursa, eyni məzmunla belə əvvəlki qəbul köhnəlib.
  const ehate = izliFayllar(r.yollar); const sinaqli = izliSinaq(r.yollar); gozlenen = gozlenen.filter(f => sinaqli.has(f) || !komekciFayl(kok, f)); // izi olan fayl mətni nə deyirsə desin sınaqdır
  let natamam = r.xeta?.length || !r.yollar.length || r.emrler?.some(x=>x.kod !== 0)
    || r.yollar.some(y=>y.kecdi === false && !y.atlanib && !y.todo);
  const eksik = gozlenen.filter(f=>!ehate.has(f)); if (eksik.length && !natamam) { // bütöv qrupu skip olan faylın izi olmur: bunu sınaq işlədəni təsdiq etməlidir
    const h = islet(kok, sinaqTap(kok, [...P.S.F.keys()], { icra: true }), { yalniz: new Set(eksik), python: P.ayar.python, vaxt: +(bay.vaxt ?? 600) * 1000 }), buraxilan = new Set(h.qrupBuraxilan.values()); for (const x of h.hal.values()) if (!x.kec) buraxilan.delete(x.fayl);
    natamam = eksik.some(f => !buraxilan.has(f)); } else natamam ||= eksik.length > 0;
  if (natamam) {
    yazJson(kok, '7-beyin/qebul.json', { hal: 'iz təsdiqlənmədi' });
    yaz('TOR · İz natamamdır və ya sınaq uğursuzdur. Əvvəlki qəbul qüvvədə deyil.');
  }
  const izsiz = [...new Set(gozlenen)].filter(f => !ehate.has(f)); // yolu (bir hüceyrəsi belə) tutulmayan fayl: köhnə yolu da etibarsızdır
  const Y = yolBirles(kok, P.S, r.yollar, { elle: i >= 0, sil: new Set([...izsiz, ...isleyen.filter(f => !ehate.has(f))]) }); // köməkçiyə çevrilmiş faylın köhnə izi də silinir
  const q = r.yollar.filter(y => y.kecdi === false && !y.atlanib && !y.todo).length, H = new Set(Y.flatMap(y => y.h)); let n = 0; for (const x of P.S.N.values()) if (/^(fn|metod)$/.test(x.nov) && !x.sinaq) n++; yaz(`TOR · yol yazıldı: ${Y.filter(y => !/(^|[: ])yükləmə: /.test(y.is)).length} iş, ${H.size} hüceyrə (funksiyaların ${Math.round(100 * [...H].filter(k => /^(fn|metod)$/.test(P.S.N.get(k)?.nov) && !P.S.N.get(k).sinaq).length / (n || 1))} %-indən ən azı bir iş keçir)${q ? `; ${q} sınaq indi düşür` : ''}`); if (r.xeta?.length) yaz('Alınmadı: ' + r.xeta.slice(0, 3).join(' · ')); { const F = izliFayllar(Y), yox = [...new Set(gozlenen)].filter(f => !F.has(f)); if (yox.length) yaz(`Yolu yazılmayan sınaq faylı: ${yox.length} (${yox.slice(0, 5).join(', ')}${yox.length > 5 ? ' …' : ''}) — işləmədi, nəticə vermədi və ya yolu tutulmadı; seçilmiş yoxlama onları həmişə işlədir`); } if (!Y.length) process.exitCode = 1;
  // dəyişiklik yoxdursa, indi düşən sınaq köhnə dərddir: `yoxla` onu sonra yeni dəyişikliyin üstünə yazmasın
  if (i < 0 && !dayaq(P)?.deyisen.length) yazJson(kok, '5-yaddas/dusen.json', r.yollar.filter(y => y.kecdi === false && !y.atlanib && !y.todo && y.fayl && !/(^|[: ])yükləmə: /.test(y.is)).map(y => dusenAd(y.fayl + ' :: ' + y.is)));
  if (bay.tam && i < 0 && !natamam) await tamSubut(kok, bay, yaz); }
// `qos --tam`: hər sınaq keçib və iz tamdırsa, `yoxla --hamisi`-nin yazacağı sübut burada yazılır. Yoxlanmamış dəyişiklik varsa, «düz hal»a toxunulmur
async function tamSubut(kok, bay, yaz) {
  const P = yukle(kok, { yazma: true, kes: 'mezmun' }), D = dayaq(P); if (!D || D.deyisen.length || P.G.natamam || P.G.fayllar.some(f => !P.F[f.yol])) return;
  const T = sinaqTap(kok, [...P.S.F.keys()], { icra: true }), iz = veziyyet(P, oxuJson(kok, 'qayda')), vaxt = +(bay.vaxt ?? 600) * 1000, h = islet(kok, T, { python: P.ayar.python, vaxt, izli: izliSinaq(P.sec.yollar) }), gozlenen = [...T.js, ...(T.py?.fayllar ?? [])].filter(f => !h.komekci.has(f)), net = qebul(h, gozlenen);
  if (net.kod) return yaz(`TOR · ${net.sebeb}. Qəbul edilmədi.`);
  const siyahi = siyahiIzleri(h.hal); if (T.basqa || itenSinaq(oxuJson(kok, 'dayaq')?.subut, siyahi, true)) return;
  const e = await tamEmr(kok, T.tamEmr, vaxt); if (e) return yaz(`TOR · Layihənin tam sınaq əmri keçmədi: «${e.emr}». Qəbul edilmədi.`);
  if (veziyyet(yukle(kok, { kes: 'mezmun' }), oxuJson(kok, 'qayda')) !== iz) return;
  const subut = { siyahi, hal: 'tam', iz, say: net.say, fayl: gozlenen.length, vaxt: new Date().toISOString() }; dayaqYaz(P, subut); yazJson(kok, '7-beyin/qebul.json', subut); yaz('TOR · tam sınaq keçdi, indiki hal «düz hal» kimi yadda saxlandı.' + (net.buraxilan ? ` Buraxılan sınaq (skip/todo): ${net.buraxilan}` : '')); }
// yolu tutulmuş sınaq faylları: yükləmədən başqa işi VƏ ən azı bir hüceyrəsi olanlar. Boş iz — iz deyil
export function izliFayllar(yollar) { const dolu = new Set(yollar.filter(y => y.h?.length).map(y => y.fayl)); return new Set(yollar.filter(y => y.fayl && !y.is.startsWith('yükləmə: ') && dolu.has(y.fayl)).map(y => y.fayl)); }
// işin adı iki cür yazılır (yolda «fayl › Sinif › ad», sınaq çıxışında «Sinif > ad» və ya «modul.Sinif.ad»): tutuşdurmaq üçün bir şəklə salınır
export const dusenAd = b => { const i = b.indexOf(' :: '), f = b.slice(0, i), is = b.slice(i + 4), P = / › /.test(is) ? is.split(' › ').slice(1) : /\.py$/.test(f) ? is.split('.').slice(-2).filter((x, j, L) => j === L.length - 1 || /^_*[A-Z]/.test(x)) : is.split(' > '); return f + ' :: ' + P.join(' > '); };
export const tapAcar = (S, [f, l, ad]) => { const x = S.F.get(f); if (!x) return null; let e = -1; x.o.h.forEach((h, i) => { if (i && h.a === l && (h.ad === ad || h.ad.endsWith(' ' + ad)) && e < 0) e = i; }); return e > 0 ? x.keys[e] : setirde(S, f, l); };

// yazılan yollar yaddaşa: sətir → hüceyrə açarı (sətir sürüşəndə köhnəlmir). Təzədən işlənən faylın köhnə yolları çıxır, qalanı və əllə yazılan yerində qalır.
export function yolBirles(kok, S, yollar, { elle = false, sil = null } = {}) { const Y = yollar.map(y => ({ is: y.is, fayl: y.fayl, kecdi: y.kecdi || !!(y.atlanib || y.todo), ms: y.ms, ...(elle ? { elle: true } : {}), h: [...new Set(y.h.map(z => (S.F.has(z[0]) ? tapAcar(S, z) : null)).filter(Boolean))] })), F = new Set(Y.map(y => y.fayl).filter(Boolean)), ad = new Set(Y.map(y => (y.fayl ?? '') + '\0' + y.is)); const evvel = (oxuJson(kok, 'yol')?.yollar ?? []).filter(y => !ad.has((y.fayl ?? '') + '\0' + y.is) && (y.elle || (!F.has(y.fayl) && !sil?.has(y.fayl))) && (!y.fayl || S.F.has(y.fayl))); yazJson(kok, 'yol', { vaxt: new Date().toISOString(), yollar: [...evvel, ...Y] }); return Y; }
