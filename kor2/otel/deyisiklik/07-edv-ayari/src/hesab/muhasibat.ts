import { readdirSync } from 'node:fs';
import path from 'node:path';
import { KOK } from '../ortaq/ayar.ts';
import { edvAyir, type Qepik } from '../ortaq/pul.ts';
import { tarixYaz, type Gun } from '../ortaq/tarix.ts';
import type { Otel } from '../qur.ts';
import { edvDusur } from './folio.ts';

// Mühasibat proqramına (1C) gedən fayllar: ayırıcı «;», kəsr vergüllə.

const kesr = (qepik: Qepik): string => (qepik / 100).toFixed(2).replace('.', ',');

function xana(deyer: unknown): string {
  const metn = String(deyer ?? '');
  return /[;"\n]/.test(metn) ? `"${metn.replaceAll('"', '""')}"` : metn;
}

function csv(basliq: string[], setirler: unknown[][]): string {
  return [basliq, ...setirler].map((setir) => setir.map(xana).join(';')).join('\r\n') + '\r\n';
}

// Günün gəliri xidmət növü üzrə.
export function gelirIxraci({ baza, ayar, lugat }: Otel, gun: Gun): string {
  const cemler = baza
    .prepare('SELECT nov, SUM(mebleg) AS mebleg FROM hesab_setri WHERE gun = ? GROUP BY nov ORDER BY nov')
    .all(gun) as { nov: string; mebleg: Qepik }[];
  const setirler = cemler.map(({ nov, mebleg }) => {
    const edv = edvDusur(nov) ? edvAyir(mebleg, ayar.vergi.edvFaizi) : 0;
    return [tarixYaz(gun), lugat.tap('az', `setir.${nov}`), kesr(mebleg), kesr(edv)];
  });
  return csv(['Tarix', 'Xidmət', 'Məbləğ', 'ƏDV'], setirler);
}

// Günün kassası: hər ödəniş ayrı sətir.
export function kassaIxraci({ baza }: Otel, gun: Gun): string {
  const odenisler = baza
    .prepare(
      `SELECT odenis.vaxt, bron.kod, odenis.usul, odenis.mebleg, odenis.istinad
       FROM odenis JOIN bron ON bron.id = odenis.bron_id
       WHERE substr(odenis.vaxt, 1, 10) = ? ORDER BY odenis.id`,
    )
    .all(gun) as { vaxt: string; kod: string; usul: string; mebleg: Qepik; istinad: string | null }[];
  return csv(
    ['Tarix', 'Saat', 'Bron', 'Üsul', 'Məbləğ', 'İstinad'],
    odenisler.map((o) => [tarixYaz(o.vaxt), o.vaxt.slice(11), o.kod, o.usul, kesr(o.mebleg), o.istinad]),
  );
}

// Ayın faktura faylları və nömrə sırasında çatmayanlar.
export function ayliqPaket({ ayar }: Otel, ay: string): { fayllar: string[]; itkin: number[] } {
  const fayllar: string[] = [];
  const nomreler: number[] = [];
  for (const fayl of readdirSync(path.resolve(KOK, ayar.arxiv.qovluq)).sort()) {
    const uygun = /^faktura-(\d{4}-\d{2})-(\d{6})\.html$/.exec(fayl);
    if (uygun?.[1] !== ay) continue;
    fayllar.push(fayl);
    nomreler.push(Number(uygun[2]));
  }
  const itkin: number[] = [];
  for (let n = nomreler[0]; n < (nomreler.at(-1) ?? 0); n++) {
    if (!nomreler.includes(n)) itkin.push(n);
  }
  return { fayllar, itkin };
}
