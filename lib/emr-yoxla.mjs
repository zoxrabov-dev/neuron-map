// `yoxla`: dəyişikliyin dəydiyi sınaqları işlədir, nəticəni yaddaşa yazır. Siyahıdan kənar düşən olsa — tor ondan öyrənir.
// Yollar yazılmayıbsa, birinci dəfə hamısı işləyir və yollar yazılır; sonra yalnız dəyənlər. Hər uğurlu qaçışdan sonra işləyən sınaqların yolu təzələnir.
import { setirBagla, icOxu } from './yerli.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { yukle, dayaq, dayaqYaz, oxuJson, yazJson, torYeri } from './layihe.mjs'; import { yaziBax } from './yazi.mjs';
import { anlasilmirMetn } from './cerceve.mjs'; import { sinaqTap, islet, izliSinaq } from './sinaq.mjs'; import { sinaqAcar } from './sebeke.mjs'; import { oyren } from './yaddas.mjs'; import { yolYaz, tamEmr } from './yol.mjs'; import { yolBirles, dusenAd, izliFayllar } from './emr-yaz.mjs'; import { uygunBax, uygunYaz } from './emr-uygun.mjs';
import { qebul, veziyyet, subutYararlidir, secilmisKecib, siyahiIzleri, itenSinaq } from './qebul.mjs';
export const isAcar = (S, b) => { const i = b.indexOf(' :: '), f = b.slice(0, i), a = b.slice(i + 4); return sinaqAcar(S.F, f, a) ?? (S.isler.has('iş:' + f + ':' + a) ? 'iş:' + f + ':' + a : f); };

// hansı sınaq faylları işləməlidir → Set | null (null — hamısı)
export function secilen(P, T, dey, R) {
  const hami = [...T.js, ...(T.py?.fayllar ?? [])], yollu = new Set((P.sec.yollar ?? []).filter(y => y.h?.length).map(y => y.fayl)); if (!yollu.size) return null; // boş izli fayl yolsuz sayılır — həmişə işləyir
  const F = new Set(); for (const o of R.sinaqlar) F.add(o.n.f); for (const k of R.deyenIs) { const f = P.S.N.get(k)?.f ?? k.replace(/^iş:/, '').split(':')[0]; F.add(f); }
  for (const f of hami) if (dey.includes(f) || !yollu.has(f)) F.add(f); // dəyişən və ya yolu hələ yazılmayan sınaq
  return new Set(hami.filter(f => F.has(f)));
}
// Sınaqlar mənbəni yox, YIĞILMIŞ faylı işlədirsə (test → ../lib/m, lib/ isə src/-dən yığılır) və yığma dəyişən mənbədən köhnədirsə, onların nəticəsi — keçsə də, düşsə də — bu dəyişiklik haqqında heç nə demir.
// → { c: çıxış qovluğu, k: mənbə qovluğu, emr: yığma əmri (varsa) } | null. Vaxta baxılır: çıxış qovluğundakı ən təzə fayl dəyişən mənbədən köhnədirsə, yığma köhnədir.
// Yığma aləti dəyişməyən faylı yenidən yazmırsa (məzmun eyni qalıb), vaxt köhnə qalır: onda TOR_YIGILIB=1 bu yoxlamanı keçir
export function kohneYigma(kok, S, dey, sinaqlar) {
  if (process.env.TOR_YIGILIB === '1' || !S.cixis?.length || !S.cixisdan || !dey.length) return null;
  const cat = new Map(), gor = new Set(), nov = [...sinaqlar], sn = new Set(sinaqlar);
  while (nov.length) { const f = nov.pop(); if (gor.has(f)) continue; gor.add(f); for (const z of S.F.get(f)?.o.i ?? []) { const cx = S.cixisdan(f, z[1]); if (cx) cat.set(cx[0], cx); const h = S.coz(f, z[1]); if (h && !gor.has(h)) nov.push(h); } }
  for (const [c, k] of cat.values()) {
    const d = dey.filter(f => !f.startsWith(c + '/') && (k === '' || f.startsWith(k + '/')) && !sn.has(f)); if (!d.length) continue;
    /* silinən mənbənin vaxtı — qaldığı ən yaxın qovluğun vaxtı (silinmə onu dəyişir) */ const vaxt = f => { let p = path.join(kok, f); for (;;) { try { return fs.statSync(p).mtimeMs; } catch { const u = path.dirname(p); if (u === p || u.length < kok.length) return Infinity; p = u; } } };
    const km = Math.max(...d.map(vaxt));
    let cm = 0, say = 0; const gez = q => { let E; try { E = fs.readdirSync(q, { withFileTypes: true }); } catch { return; } for (const e of E) { if (++say > 50_000) return; const p = path.join(q, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules') gez(p); } else if (e.isFile()) { try { cm = Math.max(cm, fs.statSync(p).mtimeMs); } catch { /* elə indi silinib */ } } } }; gez(path.join(kok, c));
    if (km > cm) { let emr = ''; try { const sk = JSON.parse(String(icOxu(kok, 'package.json') ?? '')).scripts ?? {}; emr = ['pretest', 'build', 'compile', 'prepare'].find(a => typeof sk[a] === 'string') ?? ''; } catch { /* package.json yoxdur */ } return { c, k, emr: emr && 'npm run ' + emr }; }
  }
  return null;
}
export default async function ({ kok, bay, yaz, bit, neticeler }) {
  const P = yukle(kok, { yazma: true, kes: bay.hamisi ? false : 'mezmun' }), D = dayaq(P), T = sinaqTap(kok, [...P.S.F.keys()], { icra: true }), dey = D?.S ? D.deyisen : [], hami = T.js.length + (T.py?.fayllar.length ?? 0);
  const iz = veziyyet(P, oxuJson(kok,'qayda')), sonHal = '7-beyin/qebul.json';
  const dayan = (kod, metn) => { process.exitCode = kod; yaz('TOR · ' + metn); };
  const anlasilmir = T.anlasilmir ? anlasilmirMetn(T.anlasilmir.skript, T.anlasilmir.nov) : null;
  if (!hami && anlasilmir) return dayan(3, anlasilmir); if (anlasilmir) yaz('TOR · ' + anlasilmir);
  if (!hami) bit('Bu layihədə node:test, vitest, jest, mocha, unittest və ya pytest sınağı tapmadım.' + (T.basqa ? ` (${T.basqa} üçün: öz əmri ilə işlət)` : ''));
  if (P.G.natamam || P.G.fayllar.some(f => !P.F[f.yol]))
    return dayan(3, 'Bütün girişlər ölçülməyib. Əvvəlki sübut işlədilmədi.');
  if (!bay.hamisi && D?.elaveFerq)
    return dayan(3,'Qrafdan kənar giriş dəyişib. Tam yoxlama üçün yoxla --hamisi');
  if (!dey.length && !bay.hamisi) {
    if (D && subutYararlidir(oxuJson(kok,sonHal),iz)) { yaz('TOR · dəyişiklik yoxdur, son tam sınağın izi uyğundur'); return; }
    return dayan(3, 'İndiki halın tam sübutu yoxdur. Tam yoxlama üçün yoxla --hamisi');
  }
  const B = dey.length ? yaziBax(D.S, P.S, dey, { qayda: oxuJson(kok, 'qayda') }) : null, R = B?.R ?? { sinaqlar: [], deyenIs: [], hami: new Map(), bas: new Map() };
  if (B?.bos && !B.Q.length && !bay.hamisi && !dey.some(f => T.js.includes(f) || T.py?.fayllar.includes(f)))
    return dayan(3, 'yalnız şərh və ya boşluq görünür. Dayaq yenilənmədi. Tam sübut üçün yoxla --hamisi');
  const F = bay.hamisi || D?.kohnelib ? null : secilen(P, T, dey, R); const sinaqYox = () => { yaz('TOR · bu dəyişikliyi yoxlayan sınaq yoxdur: ya sınaq yaz, ya «yoxla --hamisi».'); process.exitCode = 3; }; if (F && !F.size) return sinaqYox();
  { const ky = kohneYigma(kok, P.S, dey, F ? [...F] : [...T.js, ...(T.py?.fayllar ?? [])]); if (ky) return dayan(3, `Sınaqlar yığılmış fayllardan işləyir («${ky.c}/» ← «${ky.k || '.'}/»), yığma isə bu dəyişiklikdən köhnədir: onları indi işlətmək heç nə sübut etməz. Əvvəl layihəni yığ${ky.emr ? ` (${ky.emr})` : ''}, sonra yenidən yoxla. Yığmısansa, amma yığma faylları dəyişməyibsə: TOR_YIGILIB=1`); }
  // eyni hal, eyni sınaqlar bir dəfə işləyir: məzmunun izi dəyişməyibsə, seçilmiş yoxlama təkrarlanmır
  const onceki = oxuJson(kok, sonHal); if (F && F.size < hami && secilmisKecib(onceki, iz)) { yaz(`TOR · bu halda seçilmiş sınaqlar artıq keçib (${onceki.fayl} / ${hami} fayl), təkrar işlətmədim. Tam qəbul üçün yoxla --hamisi`); return; }
  let gozlenen = F ? [...F] : [...T.js, ...(T.py?.fayllar ?? [])];
  const tam = gozlenen.length === hami;
  yazJson(kok, sonHal, { hal:'gözləyir', iz });
  const h = islet(kok, T, { yalniz: F, python: P.ayar.python, vaxt: +(bay.vaxt ?? 600) * 1000, izli: izliSinaq(P.sec.yollar) });
  // köməkçi olub-olmadığını mətn yox, qaçış deyir: seçilənlərin hamısı xətasız, nəticəsiz və izsiz qalıbsa, bu dəyişikliyi yoxlayan sınaq yoxdur
  if (F && !h.xeta && !h.qrupBuraxilan.size && [...F].every(f => h.komekci.has(f))) { if (onceki) yazJson(kok, sonHal, onceki); return sinaqYox(); }
  if (!h.hal.size && !h.qrupBuraxilan.size && !h.xeta?.endsWith('vaxt bitdi')) bit('Sınaqlar işləmədi: ' + (h.xeta ?? 'nəticə yoxdur'));
  // vaxtı bitən qaçış yarımçıqdır (3), qırıq deyil (1); bayraq istifadəçinin yazdığı adla göstərilir
  const vaxtMetn = h.xeta?.endsWith('vaxt bitdi') ? `Sınaqlar vaxtında bitmədi, nəticə natamamdır. Daha uzun vaxt ver: «${process.argv.map(a => a.split('=')[0]).find(a => a === '--vaxt' || a === '--timeout') ?? '--timeout'}=${Math.ceil(+(bay.vaxt ?? 600) * 4)}»` + (h.islemedi.length ? `. Nəticəsi gəlməyən ilk fayl (çox güman, ilişən odur): «${h.islemedi[0]}»` : '') : null;
  if (vaxtMetn && ![...h.hal.values()].some(x => !x.kecdi && !x.kec)) return dayan(3, vaxtMetn);
  gozlenen = gozlenen.filter(f => !h.komekci.has(f));
  const net = qebul(h, gozlenen);
  // əvvəldən düşən sınaq bu dəyişikliyin günahı deyil: siyahısı `yaz`, `qos --tam` və dəyişikliksiz `yoxla --hamisi` ilə yazılır, keçən kimi çıxır
  const evvel = new Set(oxuJson(kok, '5-yaddas/dusen.json', []).map(dusenAd)), dusen = [...h.hal].filter(([, x]) => !x.kecdi && !x.kec).map(x => x[0]), duzelen = [...h.hal].filter(([b, x]) => x.kecdi && !x.kec && evvel.has(dusenAd(b))), teze = dey.length ? dusen.filter(b => !evvel.has(dusenAd(b))) : [], indi = dey.length ? [] : dusen; if (!dey.length || duzelen.length) yazJson(kok, '5-yaddas/dusen.json', dey.length ? [...evvel].filter(b => !duzelen.some(z => dusenAd(z[0]) === b)) : dusen.map(dusenAd)); const ac = b => isAcar(P.S, b), qorunan = B?.Q.filter(q => q.nov === 'qorunan yer') ?? [], siy = new Set(R.deyenIs), pozuq = B?.Q.some(q => q.nov === 'fayl pozuqdur');
  // sınaq faylı bütöv açılmayıbsa (k — faylın özüdür), içindəki hər hansı iş siyahıda olmuşdusa, deyilmiş sayılır
  const deyilib = k => siy.has(k) || R.sinaqlar.some(o => o.k === k || o.n.f === k) || (P.S.F.has(k) && R.deyenIs.some(z => (P.S.N.get(z)?.f ?? z.replace(/^iş:/, '').split(':')[0]) === k));
  const susan = [...new Set([...h.islemedi, ...h.bosFayl])];
  yaz(`TOR · ${h.hal.size} sınaq işlədi (${F ? `${F.size} / ${hami} fayl` : 'hamısı' + (bay.hamisi ? '' : ', yollar hələ yazılmayıb')}), ${(h.ms / 1000).toFixed(1)} s: ${teze.length ? `${teze.length} POZULDU` : indi.length ? `${indi.length} düşür (tor dəyişiklik görmür: ya köhnə dərddir, ya da torun oxumadığı fayl dəyişib; yadda saxlandı)` : net.kod === 3 ? 'sübut natamamdır' : susan.length ? 'düşən yoxdur, amma hamısı işləmədi' : dusen.length ? 'yeni düşən yoxdur' : 'hamısı keçdi'}${dey.length && dusen.length > teze.length ? ` (${dusen.length - teze.length}-i əvvəldən düşürdü)` : ''}`);
  for (const b of indi.slice(0, 8)) yaz(`  ✖ «${h.hal.get(b).ad.split(' > ').pop().slice(0, 80)}» — ${(h.hal.get(b).sehv ?? '').replace(/\s+/g, ' ')}`.slice(0, 220));
  for (const b of teze.slice(0, 8)) { const x = h.hal.get(b), k = ac(b), vardi = deyilib(k); yaz(`  ✖ «${x.ad.split(' > ').pop().slice(0, 80)}» — ${(x.sehv ?? '').replace(/\s+/g, ' ')}`.slice(0, 220) + (B ? (vardi ? ' [tor bunu dəyən sınaq kimi göstərmişdi]' : pozuq ? '' : ' [siyahıda YOX idi — tor öyrəndi]') : '')); } if (teze.length > 8) yaz(`  … +${teze.length - 8}`);
  if (susan.length) yaz(`  ! ${susan.length} sınaq faylından heç bir sınaq nəticəsi gəlmədi, onlar yoxlanmış sayılmır: ${susan.slice(0, 4).join(', ')}${susan.length > 4 ? ' …' : ''}`);
  const buraxilan = h.qrupBuraxilan.size + [...h.hal.values()].filter(x => x.kec).length; if (buraxilan) yaz(`  ! ${buraxilan} sınaq buraxılıb (skip/todo), onlar yoxlanmayıb`);
  if (teze.length) { const poz = [...new Set(teze.map(ac))], yollar = {}; for (const o of R.sinaqlar) if (poz.includes(o.k)) yollar[o.k] = o.yol.map(y => [y[0], y[1]]);
    const z = { vaxt: new Date().toISOString(), deyisen: [...R.bas.keys()].slice(0, 60), pozulan: poz, yollar, proqnoz: R.sinaqlar.slice(0, 200).map(o => [o.k, +o.p.toFixed(3)]), kenarda: poz.filter(k => !deyilib(k)), tam: !F, qeyd: h.hal.get(teze[0]).ad.split(' > ').pop().slice(0, 90) };
    const son = neticeler(kok).at(-1), eyni = son && JSON.stringify([son.deyisen, son.pozulan]) === JSON.stringify([z.deyisen, z.pozulan]); // eyni xətanı təkrar yoxlamaq yaddaşı şişirtməsin
    if (B && !eyni && !pozuq && !h.xeta && !susan.length) { /* pozuq yazılmış fayl əlaqə barədə heç nə öyrətmir */ fs.mkdirSync(torYeri(kok, '5-yaddas'), { recursive: true }); fs.appendFileSync(torYeri(kok, 'netice'), setirBagla(JSON.stringify(z))); yazJson(kok, 'oyrenilen', oyren(P.S, neticeler(kok))); } process.exitCode = 1; return; }
  if (net.kod) return dayan(net.kod, vaxtMetn && net.kod === 3 ? vaxtMetn : net.sebeb + '. Qəbul edilmədi.');
  if (qorunan.length || B?.Q.some(q=>q.agir === 3))
    return dayan(2, qorunan.length ? 'Qorunan yer dəyişib. «Düz hal» yenilənmədi.' : 'Qırıq əlaqə qalır (tor bax). «Düz hal» yenilənmədi.');
  if (T.basqa) return dayan(3, `Tanınan sınaqlar keçdi, amma layihədə tor işlədə bilmədiyi sınaq da var (${T.basqa}). Onu öz əmri ilə işlət. «Düz hal» yenilənmədi.`);
  if (T.xususi && !(tam && T.tamEmr.length)) yaz(`TOR · layihənin öz sınaq əmri başqa addımlar da işlədir (${T.xususi}): onu ayrıca işlət`);
  const siyahi = siyahiIzleri(h.hal);
  if (itenSinaq(oxuJson(kok, 'dayaq')?.subut, siyahi, tam))
    return dayan(3,'Əvvəl qəbul edilən sınaq yoxdur və ya adı dəyişib. Səbəbi yoxlayın. Dəyişiklik məqsədlidirsə, əl ilə tesdiq və sonra yoxla --hamisi tələb olunur.');
  // skriptdə başqa addım (tip yoxlaması, && , pretest …) varsa, çərçivənin keçməsi layihənin sınağının keçməsi deyil
  if (tam && T.tamEmr.length) { const e = await tamEmr(kok, T.tamEmr, +(bay.vaxt ?? 600) * 1000);
    if (e) { dayan(e.vaxt ? 3 : 1, `Layihənin tam sınaq əmri ${e.vaxt ? 'vaxtında bitmədi' : 'keçmədi'}: «${e.emr}». Qəbul edilmədi.`); for (const l of e.setirler) yaz('   ⟵ ' + l); return; } }
  let yollar = null, izsiz = [];
  if (!bay.yolsuz) {
    const r = await yolYaz({ kok, isler: F ? [...F].filter(f => !h.komekci.has(f)) : null, python: P.ayar.python, vaxt: +(bay.vaxt ?? 600)*1000 });
    const izli = izliFayllar(r.yollar);
    const isleyib = new Set([...h.hal.values()].filter(x => !x.kec).map(x => x.fayl)); // hər sınağı buraxılmış faylın izi ola bilməz
    if (r.yollar.some(y=>y.kecdi === false && !y.atlanib && !y.todo) || r.emrler?.some(x=>x.kod !== 0))
      return dayan(3,'İkinci keçiddə izlər təsdiqlənmədi. Dayaq saxlanmadı.');
    // sınaqlar keçib, yalnız iz tutulmayıb: sübut sınağın nəticəsidir; izsiz fayl sonrakı seçilmiş yoxlamaların hamısında işləyir
    izsiz = gozlenen.filter(f => isleyib.has(f) && !izli.has(f)); if (izsiz.length) yaz(`  ! ${izsiz.length} sınaq faylının yolu yazılmadı: ${izsiz.slice(0, 4).join(', ')}${izsiz.length > 4 ? ' …' : ''} — seçilmiş yoxlama onları həmişə işlədəcək`);
    yollar = r.yollar;
  }
  if (veziyyet(yukle(kok,{kes:'mezmun'}),oxuJson(kok,'qayda')) !== iz)
     return dayan(3,'Sınaq zamanı layihə dəyişib. Nəticə köhnəlib.');
  if (yollar) yolBirles(kok,P.S,yollar,{ sil: new Set(izsiz) });
  const subut = { siyahi, hal: tam ? 'tam' : 'seçilmiş', iz, say:net.say, fayl:gozlenen.length, vaxt:new Date().toISOString() };
  if (!tam) {
    yazJson(kok,sonHal,subut);
    yaz('TOR · Seçilmiş sınaqlar keçdi. Tam qəbul və dayağın yenilənməsi üçün yoxla --hamisi');
    return;
  }
  // layihə böyüyübsə, tor özünü yenidən uyğunlaşdırır; uğursuzluğu yoxlamanın nəticəsinə toxunmur
  try { P.tarixceQur(); const u = uygunBax(kok, P); if (u) { if (u.niye) yaz(`TOR · ${u.niye}, özümü yenidən yoxladım`); yaz(uygunYaz(u)); } } catch (e) { process.stderr.write('TOR · özünü yoxlaya bilmədi: ' + e.message + '\n'); }
  dayaqYaz(P,subut);
  yazJson(kok,sonHal,subut);
  yaz('Yeni «düz hal» yadda saxlandı. Tam sınaq keçdi.');
}
