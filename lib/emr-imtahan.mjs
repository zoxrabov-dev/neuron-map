// `imtahan`: tor özünü sınayır və öyrənir. Layihənin müvəqqəti NÜSXƏSİNDƏ funksiyalar bir-bir qəsdən pozulur, bütün sınaqlar işləyir;
// düşən iş torun əvvəlcədən verdiyi siyahıda idimi? Cavablardan qərar neyronu bu layihə üçün dəqiqləşir. Layihənin öz faylları dəyişmir.
import { yukle, yazJson, oxuJson } from './layihe.mjs'; import { heqiqet, tutusdur } from './imtahan.mjs';
import { MODEL_VER } from './secim.mjs';
import { veziyyet } from './qebul.mjs';
const f = x => Math.round(100 * x);
export default async function ({ kok, bay, yaz, bit }) {
  if (!bay.razi) bit(`TOR · imtahan nə edir: layihənin müvəqqəti NÜSXƏSİNDƏ kodu bir-bir qəsdən pozur və hər dəfə sınaqları işlədir.
  Sınaqlarınız qəsdən sındırılmış koda qarşı işləyəcək. Sınaqların şəbəkəyə və bazaya çıxışı bağlanmır (qum qutusu yoxdur): sınmış kod əsl bazada sətir silə, məktub və ya ödəniş göndərə bilər.
  Fayla, bazaya, şəbəkəyə, başqa proqrama toxunan kimi tanınan yerlər (və onlara aparan şərtlər) pozulmur, amma bu tanıma koda baxıb edilir və tam zəmanət deyil.
  Sınaqlarınız əsl bazaya, hesaba, telefona və ya sənədə toxunursa, bu əmri işlətməyin: tor onsuz da işləyir, imtahan yalnız dəqiqləşdirir.
  Razısınızsa: tor imtahan --razi`);
  let P = yukle(kok, { yazma: true }); if (!P.S.isler.size && !bay.yolsuz) { yaz('Əvvəl işlərin yolu yazılır (bir dəfə)…'); const m = await import('./emr-yaz.mjs'); await m.default({ kok, soz: [], bay, yaz, bit }); P = yukle(kok); }
  const iz = veziyyet(P), n = +(bay.say ?? 60), k = oxuJson(kok, '7-beyin/heqiqet.json'), H = heqiqet(kok, P.S, { n, python: P.ayar.python, sure: +(bay.sure ?? 1200) * 1000, yollar: P.sec.yollar, yaz: s => process.stderr.write(s + '\n'), kohne: bay.teze || k?.iz !== iz ? null : k?.mutant }); if (H.xeta) bit(H.xeta); yazJson(kok, '7-beyin/heqiqet.json', { ...H, iz });
  if (!H.mutant.length && H.xaric) bit(`İmtahan edilmədi: ${H.xaric} yerin hamısı proqram açan, silən, fayla yazan, şəbəkəyə və ya bazaya çıxan koda bağlıdır, onları qəsdən pozmaq təhlükəlidir. Təhlükəli işi olmayan sınaqlar ayrıca faylda olsa, imtahan onlarla mümkündür.`); const r = tutusdur(P.S, H); if (!r.n) bit('Heç bir pozuntunu sınaqlar tutmadı: sınaqlar azdır, imtahan mümkün deyil.');
  if (r.dahaYaxsi) yazJson(kok, 'neyron', { ver: MODEL_VER, vaxt: new Date().toISOString(), n: r.n, neyron: Object.fromEntries(Object.entries(r.neyron).filter(([, w]) => w)), hedd: { sinaqYol: +Math.max(0.002, r.hedd).toFixed(4) } });
  else yaz('TOR · yeni sınaq çəkiləri aktivləşmədi. Üstünlük və ya nümunə sayı kifayət etmir.');
  const vaxt = new Date().toLocaleString('sv').slice(0, 10), I = { vaxt, iz, brier: r.brier, sayBal: r.sayBal, aktiv: r.dahaYaxsi, ilkin: r.ilkin, say: r.n, cemi: H.mutant.length, tutur: f(r.tutma), siyahi: f(r.siyahi), biri: f(r.biri), tam: f(r.tam), birinci: f(r.birinci), deyenTutma: f(r.deyenTutma), deyenSiyahi: f(r.deyenSiyahi), yollu: P.S.isler.size > 0 }; yazJson(kok, 'imtahan', I);
  yaz(`TOR · imtahan: ${H.mutant.length} yer nüsxədə qəsdən pozuldu, ${r.n}-ni sınaqlar gördü`); yaz(`  pozulan işlərin ${I.tutur} %-ini tor əvvəlcədən demişdi (heç olmasa birini — ${I.biri} %, hamısını — ${I.tam} %); siyahı orta hesabla bütün işlərin ${I.siyahi} %-i idi`); yaz(`  siyahının birinci sətri ${I.birinci} % halda düz çıxdı`);
  if (I.yollu) yaz(`  Yalnız izi keçən işlər üzrə müqayisə: pozulanın ${I.deyenTutma} %-i, bütün işlərin ${I.deyenSiyahi} %-i işləyir`); const kor = H.mutant.length - r.n; if (kor) yaz(`  ${kor} pozuntunu heç bir sınaq görmədi: o yerlərə sınaq lazımdır (.tor/7-beyin/heqiqet.json)`);
  if (H.xaric) yaz(`  ${H.xaric} yer qəsdən pozulmadı: proqram açan, silən, fayla yazan, şəbəkəyə və ya bazaya çıxan koda bağlıdır (və ya onu yoxlayan sınağın yolundadır)`); const kenar = (H.cemi ?? 0) - H.baza.length; if (kenar > 0) yaz(`  ${kenar} sınaq imtahana düşmədi: nüsxədə keçmir və ya hər dəfə eyni nəticə vermir`);
  const it = r.hal.filter(x => x.iten.length).slice(0, 5); if (it.length) yaz('  tam tutmadıqları: ' + it.map(x => `${x.k}:${x.setir} (${x.tutulan}/${x.tutulan + x.iten.length})`).join(' · ')); }
