import { setTimeout as gozle } from 'node:timers/promises';
import { kodTemizle } from '../bron/kod.ts';
import { geceAuditi } from '../gece/audit.ts';
import { gunHesabati, hesabatMetni } from '../gece/hesabat.ts';
import { ayliqPaket, gelirIxraci, kassaIxraci } from '../hesab/muhasibat.ts';
import { pulYaz, type Qepik } from '../ortaq/pul.ts';
import { gunDuzgun, gunEkle, tarixYaz, type Dil } from '../ortaq/tarix.ts';
import { xetaMetni, yoxla } from '../ortaq/xeta.ts';
import { cixisEt, girisEt } from '../qebul/qebul.ts';
import { qur, type Otel } from '../qur.ts';

type Emr = { istifade: string; enAz: number; icra(otel: Otel, args: string[]): string };

// Resepsionun terminalda yazdığı əmrlər.
const EMRLER: Record<string, Emr> = {
  bron: { istifade: 'bron "<ad>" <telefon> <növ> <giriş> <çıxış> [nəfər]', enAz: 5, icra: bronEmri },
  uzat: { istifade: 'uzat <kod> <yeni çıxış>', enAz: 2, icra: uzatEmri },
  legv: { istifade: 'legv <kod>', enAz: 1, icra: legvEmri },
  giris: { istifade: 'giris <kod> [otaq]', enAz: 1, icra: girisEmri },
  cixis: { istifade: 'cixis <kod>', enAz: 1, icra: cixisEmri },
  qaliq: { istifade: 'qaliq <kod>', enAz: 1, icra: qaliqEmri },
  odenis: { istifade: 'odenis <kod> <məbləğ> [nagd|kart]', enAz: 2, icra: odenisEmri },
  bolusdur: { istifade: 'bolusdur <kod> <nəfər> [nagd|kart]', enAz: 2, icra: bolusdurEmri },
  minibar: { istifade: 'minibar <kod> <məbləğ> "<nə>"', enAz: 3, icra: minibarEmri },
  qiymet: { istifade: 'qiymet <növ> <gün> <məbləğ>', enAz: 3, icra: qiymetEmri },
  teqvim: { istifade: 'teqvim [gün] [neçə gün]', enAz: 0, icra: teqvimEmri },
  temizlik: { istifade: 'temizlik [təcili otaq]', enAz: 0, icra: temizlikEmri },
  xatirlat: { istifade: 'xatirlat', enAz: 0, icra: xatirlatEmri },
  audit: { istifade: 'audit [gün]', enAz: 0, icra: auditEmri },
  hesabat: { istifade: 'hesabat [gün]', enAz: 0, icra: hesabatEmri },
  ixrac: { istifade: 'ixrac gelir|kassa|paket <gün və ya ay>', enAz: 2, icra: ixracEmri },
};

// Boşluqla ayrılır, dırnaq içindəki bir hissə sayılır.
function hisselere(setir: string): string[] {
  return [...setir.matchAll(/"([^"]*)"|(\S+)/g)].map(([, dirnaq, soz]) => dirnaq ?? soz);
}

// '150', '150,50', '1 250.50' → qəpik
function meblegOxu(yazi: string): Qepik {
  const sade = yazi.replace(/\s/g, '').replace(',', '.');
  yoxla(/^\d+(\.\d{1,2})?$/.test(sade), 'mebleg_yanlis', { yazi });
  return Math.round(Number(sade) * 100);
}

export function icra(otel: Otel, setir: string): string {
  const [ad = '', ...args] = hisselere(setir);
  const emr = Object.hasOwn(EMRLER, ad) ? EMRLER[ad] : undefined;
  yoxla(emr, 'emr_yoxdur', { emr: ad });
  yoxla(args.length >= emr.enAz, 'emr_yanlis', { istifade: emr.istifade });
  return emr.icra(otel, args);
}

function bronEmri({ bronlar }: Otel, [ad, telefon, nov, giris, cixis, nefer = '1']: string[]): string {
  const bron = bronlar.yarat({ ad, telefon, nov, giris, cixis, nefer: Number(nefer) });
  return `${bron.kod} — ${bron.ad}, ${tarixYaz(giris)} – ${tarixYaz(cixis)}, ${pulYaz(bron.yekun)}`;
}

function uzatEmri({ bronlar }: Otel, [kod, cixis]: string[]): string {
  const bron = bronlar.uzat(kodTemizle(kod), cixis);
  return `${bron.kod}: çıxış ${tarixYaz(bron.cixis)}, cəmi ${pulYaz(bron.yekun)}`;
}

function legvEmri({ bronlar, lugat }: Otel, [kod]: string[]): string {
  const { bron, cerime } = bronlar.legvEt(kodTemizle(kod));
  return lugat.tap(bron.dil, 'sms.legv_oldu', { kod: bron.kod, cerime: pulYaz(cerime, bron.dil) });
}

function girisEmri(otel: Otel, [kod, otaq]: string[]): string {
  const bron = girisEt(otel, kodTemizle(kod), otaq);
  return `${bron.ad}: otaq ${bron.otaq_nomre}`;
}

function cixisEmri(otel: Otel, [kod]: string[]): string {
  const { bron, faktura, geri } = cixisEt(otel, kodTemizle(kod));
  return `${bron.ad}: faktura № ${faktura}${geri ? `, qaytarıldı ${pulYaz(geri)}` : ''}`;
}

function qaliqEmri({ anbar, folio, lugat }: Otel, [kod]: string[]): string {
  const bron = anbar.bronTap(kodTemizle(kod));
  return lugat.tap(bron.dil, 'sms.qaliq', { kod: bron.kod, qaliq: pulYaz(folio.qaliq(bron.id), bron.dil) });
}

function odenisEmri({ anbar, folio, odenis }: Otel, [kod, mebleg, usul = 'nagd']: string[]): string {
  const bron = anbar.bronTap(kodTemizle(kod));
  odenis.al(bron.id, { usul, mebleg: meblegOxu(mebleg) });
  return `${bron.kod}: qalıq ${pulYaz(folio.qaliq(bron.id))}`;
}

function bolusdurEmri({ anbar, odenis }: Otel, [kod, nefer, usul = 'nagd']: string[]): string {
  const bron = anbar.bronTap(kodTemizle(kod));
  return `${bron.kod}: ${odenis.bolusdur(bron.id, Number(nefer), usul).length} ödəniş yazıldı`;
}

function minibarEmri({ folio }: Otel, [kod, mebleg, ne]: string[]): string {
  const bron = folio.xidmetYaz(kodTemizle(kod), 'minibar', meblegOxu(mebleg), ne);
  return `${bron.kod}: ${ne}, ${mebleg} ₼`;
}

// Bayram və tədbir günləri üçün əl ilə qiymət.
function qiymetEmri({ baza, tarif }: Otel, [nov, gun, mebleg]: string[]): string {
  tarif.novTap(nov);
  yoxla(gunDuzgun(gun), 'tarix_yanlis', { gun });
  const qiymet = meblegOxu(mebleg);
  baza
    .prepare('INSERT INTO tarif_istisna (nov, gun, qiymet) VALUES (?, ?, ?) ON CONFLICT (nov, gun) DO UPDATE SET qiymet = excluded.qiymet')
    .run(nov, gun, qiymet);
  return `${nov}, ${tarixYaz(gun)}: ${pulYaz(qiymet)}`;
}

function teqvimEmri({ anbar, bosluq }: Otel, [bas, gunSayi = '7']: string[]): string {
  const setirler = bosluq.teqvim(['standart', 'deluks', 'aile'], bas ?? anbar.isGunu(), Number(gunSayi));
  return setirler.map(({ gun, bos }) => `${tarixYaz(gun)}  ${Object.values(bos).join('  ')}`).join('\n');
}

function temizlikEmri({ temizlik }: Otel, [tecili]: string[]): string {
  if (tecili) temizlik.elaveEt(tecili, 'tecili');
  return temizlik.siyahi().map((is, i) => `${i + 1}. otaq ${is.otaq_nomre} (${is.sebeb})`).join('\n');
}

function xatirlatEmri({ anbar, mesajlar }: Otel): string {
  return `${mesajlar.xatirlat(gunEkle(anbar.isGunu(), 1))} xatırlatma`;
}

function auditEmri(otel: Otel, [gun]: string[]): string {
  return hesabatMetni(geceAuditi(otel, gun), otel.lugat);
}

function hesabatEmri({ baza, anbar, lugat }: Otel, [gun]: string[]): string {
  return hesabatMetni(gunHesabati(baza, gun ?? anbar.isGunu()), lugat);
}

function ixracEmri(otel: Otel, [ne, dovr]: string[]): string {
  if (ne === 'gelir') return gelirIxraci(otel, dovr);
  if (ne === 'kassa') return kassaIxraci(otel, dovr);
  const { fayllar, itkin } = ayliqPaket(otel, dovr);
  return [`${fayllar.length} faktura`, ...(itkin.length ? [`çatmır: ${itkin.join(', ')}`] : [])].join(', ');
}

const SMS_EMRLERI: Record<string, string> = { 'LƏĞV': 'legv', LEGV: 'legv', CANCEL: 'legv', QALIQ: 'qaliq', BALANCE: 'qaliq' };

// Qonağın SMS-i: 'LEGV QL-7K2M9'. Yalnız bronu olan nömrədən qəbul edilir.
export function smsEmri(otel: Otel, kimden: string, metn: string): string {
  const { baza, lugat } = otel;
  const qonaq = baza.prepare('SELECT id, dil FROM qonaq WHERE telefon = ?').get(kimden) as { id: number; dil: Dil } | undefined;
  const [soz = '', ...qalan] = metn.trim().split(/\s+/);
  const emr = SMS_EMRLERI[soz.toLocaleUpperCase('az')] ?? SMS_EMRLERI[soz.toUpperCase()];
  const bron = baza.prepare('SELECT kod FROM bron WHERE kod = ? AND qonaq_id = ?').get(kodTemizle(qalan.join('')), qonaq?.id ?? 0);
  if (!emr || !bron) return lugat.tap(qonaq?.dil ?? 'az', 'sms.anlasilmadi');
  try {
    return icra(otel, `${emr} ${bron.kod}`);
  } catch (xeta) {
    return xetaMetni(xeta, lugat, qonaq!.dil);
  }
}

// Server işlədikcə cədvəl və növbə yarım dəqiqədən bir yoxlanır.
async function arxaPlan({ cedvel, novbe }: Otel): Promise<never> {
  for (;;) {
    await cedvel.yoxla();
    await novbe.isle();
    await gozle(30_000);
  }
}

if (import.meta.main) {
  const otel = qur({ baza: process.env.OTEL_BAZA ?? 'otel.db' });
  const [emr, ...args] = process.argv.slice(2);
  if (emr === 'server') {
    otel.marsrut.server().listen(Number(process.env.PORT ?? 8080), '127.0.0.1');
    void arxaPlan(otel);
  } else {
    try {
      console.log(icra(otel, [emr, ...args.map((a) => `"${a}"`)].join(' ')));
    } catch (xeta) {
      console.error(xetaMetni(xeta, otel.lugat, 'az'));
      process.exitCode = 1;
    }
  }
}
