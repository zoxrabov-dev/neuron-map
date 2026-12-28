import type { BronHali } from '../bron/bronlar.ts';
import type { Dil, Gun } from '../ortaq/tarix.ts';
import { yoxla } from '../ortaq/xeta.ts';
import type { Baza } from './baglanti.ts';

export type Bron = {
  id: number;
  kod: string;
  qonaq_id: number;
  nov: string;
  otaq_nomre: string | null;
  giris: Gun;
  cixis: Gun;
  nefer: number;
  hal: BronHali;
  menbe: string;
  yekun: number;
  yaradildi: string;
  ad: string;
  telefon: string;
  eposta: string | null;
  dil: Dil;
};

export type Qonaq = { ad: string; telefon: string; eposta?: string | null; dil?: Dil };

// Bron həmişə qonağın məlumatı ilə birlikdə oxunur.
export function anbarQur(baza: Baza) {
  function bronlar(sert: string, ...deyerler: (string | number)[]): Bron[] {
    return baza
      .prepare(
        `SELECT bron.*, qonaq.ad, qonaq.telefon, qonaq.eposta, qonaq.dil
         FROM bron JOIN qonaq ON qonaq.id = bron.qonaq_id
         WHERE ${sert}`,
      )
      .all(...deyerler) as Bron[];
  }

  function bronTap(kod: string): Bron {
    const [bron] = bronlar('bron.kod = ?', kod);
    yoxla(bron, 'bron_tapilmadi', { kod });
    return bron;
  }

  function bronId(id: number): Bron {
    const [bron] = bronlar('bron.id = ?', id);
    yoxla(bron, 'bron_tapilmadi', { kod: `#${id}` });
    return bron;
  }

  // Ödəniş gözləyənlər də görünür: resepsion onlara səhərdən zəng edir.
  function gelenler(gun: Gun): Bron[] {
    return bronlar("bron.giris = ? AND bron.hal IN ('gozleyir', 'tesdiq') ORDER BY bron.id", gun);
  }

  function gedenler(gun: Gun): Bron[] {
    return bronlar("bron.cixis = ? AND bron.hal = 'iceride' ORDER BY bron.otaq_nomre", gun);
  }

  function icerideOlanlar(): Bron[] {
    return bronlar("bron.hal = 'iceride' ORDER BY bron.otaq_nomre");
  }

  function halQoy(id: number, hal: BronHali): Bron {
    baza.prepare('UPDATE bron SET hal = ? WHERE id = ?').run(hal, id);
    return bronId(id);
  }

  // Telefon qonağı tanıdır: təkrar gələndə adı və e-poçtu təzələnir.
  function qonaqYaz({ ad, telefon, eposta = null, dil = 'az' }: Qonaq): number {
    const setir = baza
      .prepare(
        `INSERT INTO qonaq (ad, telefon, eposta, dil) VALUES (?, ?, ?, ?)
         ON CONFLICT (telefon) DO UPDATE SET ad = excluded.ad, eposta = COALESCE(excluded.eposta, eposta), dil = excluded.dil
         RETURNING id`,
      )
      .get(ad, telefon, eposta, dil) as { id: number };
    return setir.id;
  }

  // İş günü gecə auditində dəyişir, gecə saat 12-də yox.
  function isGunu(): Gun {
    const setir = baza.prepare("SELECT deyer FROM veziyyet WHERE acar = 'is_gunu'").get() as { deyer: Gun };
    return setir.deyer;
  }

  function isGunuQoy(gun: Gun): void {
    baza
      .prepare("INSERT INTO veziyyet (acar, deyer) VALUES ('is_gunu', ?) ON CONFLICT (acar) DO UPDATE SET deyer = excluded.deyer")
      .run(gun);
  }

  function novbetiNomre(ad: string): number {
    const setir = baza
      .prepare('INSERT INTO saygac (ad, deyer) VALUES (?, 1) ON CONFLICT (ad) DO UPDATE SET deyer = deyer + 1 RETURNING deyer')
      .get(ad) as { deyer: number };
    return setir.deyer;
  }

  return { bronTap, bronId, gelenler, gedenler, icerideOlanlar, halQoy, qonaqYaz, isGunu, isGunuQoy, novbetiNomre };
}

export type Anbar = ReturnType<typeof anbarQur>;
