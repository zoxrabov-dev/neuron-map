import type { Bron } from '../baza/anbar.ts';
import type { Faktura } from '../hesab/faktura.ts';
import { pulYaz, type Qepik } from '../ortaq/pul.ts';
import { gunEkle, gunHissesi, saatHissesi, tarixYaz, type Gun, type Vaxt } from '../ortaq/tarix.ts';
import type { Otel } from '../qur.ts';
import { htmlMetne, smsHazirla } from './kanallar.ts';

type Elave = { cerime?: Qepik; mebleg?: Qepik };

// Hansı hadisədə qonağa nə yazılır. dehal — gecə sakitliyində də gedir.
const XEBERLER: Record<string, { nov: string; dehal: boolean }> = {
  'bron.yaradildi': { nov: 'tesdiq', dehal: true },
  'bron.tesdiqlendi': { nov: 'tesdiq', dehal: true },
  'bron.deyisdi': { nov: 'deyisdi', dehal: true },
  'bron.legvEdildi': { nov: 'legv', dehal: true },
  'odenis.alindi': { nov: 'qebz', dehal: true },
  'qonaq.girdi': { nov: 'xos_geldin', dehal: true },
  'qonaq.cixdi': { nov: 'tesekkur', dehal: false },
};

// Gecə sakitliyində mesaj səhərə qalır.
export function gondermeVaxti(indi: Vaxt, sakitlik: { bas: string; son: string }): Vaxt {
  const gun = gunHissesi(indi);
  const saat = saatHissesi(indi);
  if (saat >= sakitlik.bas) return `${gunEkle(gun, 1)}T${sakitlik.son}`;
  if (saat < sakitlik.son) return `${gun}T${sakitlik.son}`;
  return indi;
}

export function mesajlariQur(otel: Otel) {
  const { baza, anbar, ayar, saat, lugat, hadiseler, novbe, kuryer, folio } = otel;

  function deyerler(bron: Bron, { cerime = 0, mebleg = 0 }: Elave): Record<string, unknown> {
    const pul = (qepik: Qepik) => pulYaz(qepik, bron.dil);
    const faktura = baza.prepare('SELECT nomre FROM faktura WHERE bron_id = ?').get(bron.id);
    return {
      ad: bron.ad,
      kod: bron.kod,
      giris: tarixYaz(bron.giris, bron.dil),
      cixis: tarixYaz(bron.cixis, bron.dil),
      otaq: bron.otaq_nomre,
      cem: pul(bron.yekun),
      cerime: pul(cerime),
      mebleg: pul(mebleg),
      qaliq: pul(folio.qaliq(bron.id)),
      faktura: faktura?.nomre ?? '—',
      sayt: ayar.otel.sayt,
      girisSaati: ayar.gun.girisSaati,
      cixisSaati: ayar.gun.cixisSaati,
    };
  }

  function xeberVer(bron: Bron, nov: string, dehal: boolean, elave: Elave = {}): void {
    const metn = lugat.tap(bron.dil, `mesaj.${nov}`, deyerler(bron, elave));
    const { lastInsertRowid } = baza
      .prepare("INSERT INTO mesaj (bron_id, nov, kanal, metn, vaxt) VALUES (?, ?, 'sms', ?, ?)")
      .run(bron.id, nov, metn, saat.indi());
    const vaxt = dehal ? saat.indi() : gondermeVaxti(saat.indi(), ayar.mesaj.susqunluq);
    novbe.qoy('mesaj-gonder', { mesajId: Number(lastInsertRowid) }, vaxt);
  }

  // Sabah gələnlərə bir gün əvvəl xatırladılır.
  function xatirlat(gun: Gun): number {
    const gelenler = anbar.gelenler(gun);
    for (const bron of gelenler) xeberVer(bron, 'xatirlatma', false);
    return gelenler.length;
  }

  async function smsGonder({ mesajId }: { mesajId: number }): Promise<void> {
    const mesaj = baza.prepare('SELECT * FROM mesaj WHERE id = ?').get(mesajId) as { bron_id: number; metn: string };
    const { telefon } = anbar.bronId(mesaj.bron_id);
    await kuryer.sms({ kime: telefon, ...smsHazirla(mesaj.metn) });
    baza.prepare("UPDATE mesaj SET hal = 'gedib' WHERE id = ?").run(mesajId);
  }

  function fakturaKesildi({ bron, faktura }: { bron: Bron; faktura: Faktura }): void {
    if (bron.eposta) novbe.qoy('faktura-gonder', { bronId: bron.id, nomre: faktura.nomre });
  }

  async function fakturaGonder({ bronId, nomre }: { bronId: number; nomre: number }): Promise<void> {
    const bron = anbar.bronId(bronId);
    const html = otel.faktura.oxu(bron);
    const movzu = lugat.tap(bron.dil, 'eposta.faktura', { otel: ayar.otel.ad, nomre });
    await kuryer.eposta({ kime: bron.eposta!, movzu, html, metn: htmlMetne(html) });
  }

  for (const [hadise, { nov, dehal }] of Object.entries(XEBERLER)) {
    hadiseler.dinle(hadise, ({ bron, ...elave }) => {
      xeberVer(bron, bron.hal === 'gozleyir' && nov === 'tesdiq' ? 'gozleyir' : nov, dehal, elave);
    });
  }
  hadiseler.dinle('faktura.kesildi', fakturaKesildi);
  novbe.tanit('mesaj-gonder', smsGonder);
  novbe.tanit('faktura-gonder', fakturaGonder);

  return { xeberVer, xatirlat };
}

export type Mesajlar = ReturnType<typeof mesajlariQur>;
