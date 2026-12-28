import type { Bron } from '../baza/anbar.ts';
import { emeliyyat } from '../baza/baglanti.ts';
import { bankdanOxu, bankMeblegi, bol, type Qepik } from '../ortaq/pul.ts';
import { yoxla } from '../ortaq/xeta.ts';
import type { Otel } from '../qur.ts';

export type Odenis = { usul: string; mebleg: Qepik; istinad?: string | null };
export type Qebz = { id: number; tekrar: boolean };
export type BankBildirisi = { istinad: string; mebleg: string; teyinat: string };

const USULLAR = ['nagd', 'kart', 'bank'];

// Köçürmənin təyinatında qonaq kodun yanına başqa söz də yazır.
export function teyinatdanKod(teyinat: string): string | null {
  return teyinat.toUpperCase().match(/QL-[A-Z0-9]{5}/)?.[0] ?? null;
}

export class OdenisXidmeti {
  #otel: Otel;

  constructor(otel: Otel) {
    this.#otel = otel;
  }

  al(bronId: number, { usul, mebleg, istinad = null }: Odenis): Qebz {
    const { baza, anbar, hadiseler } = this.#otel;
    yoxla(USULLAR.includes(usul), 'usul_yanlis', { usul });
    yoxla(Number.isInteger(mebleg) && mebleg > 0, 'mebleg_yanlis', { mebleg });

    // Bank eyni bildirişi bir neçə dəfə göndərə bilər.
    if (istinad) {
      const evvelki = baza.prepare('SELECT id FROM odenis WHERE istinad = ?').get(istinad) as { id: number } | undefined;
      if (evvelki) return { id: evvelki.id, tekrar: true };
    }

    // Kassada düymə iki dəfə basılanda ikinci qəbz çıxmasın.
    if (!istinad) {
      const eyni = baza
        .prepare('SELECT id FROM odenis WHERE bron_id = ? AND usul = ? AND mebleg = ? AND vaxt = ? AND istinad IS NULL')
        .get(bronId, usul, mebleg, this.#otel.saat.indi()) as { id: number } | undefined;
      if (eyni) return { id: eyni.id, tekrar: true };
    }

    return emeliyyat(baza, () => {
      const id = this.#yaz(bronId, usul, mebleg, istinad);
      hadiseler.yay('odenis.alindi', { bron: anbar.bronId(bronId), mebleg, usul });
      return { id, tekrar: false };
    });
  }

  // Dostlar hesabı bərabər bölüb ödəyir.
  bolusdur(bronId: number, nefer: number, usul: string): Qebz[] {
    const { baza, folio } = this.#otel;
    return emeliyyat(baza, () =>
      bol(folio.qaliq(bronId), nefer).map((mebleg) => this.al(bronId, { usul, mebleg })),
    );
  }

  qaytar(bronId: number, mebleg: Qepik): number {
    return this.#yaz(bronId, 'qaytarma', -mebleg, null);
  }

  bankdan({ istinad, mebleg, teyinat }: BankBildirisi): Qebz {
    const bron = this.#otel.anbar.bronTap(teyinatdanKod(teyinat) ?? teyinat);
    return this.al(bron.id, { usul: 'bank', mebleg: bankdanOxu(mebleg), istinad });
  }

  // Bankın ödəniş səhifəsi; nəticəni bank bizim ünvana özü yazır.
  link(bron: Bron, mebleg: Qepik): string {
    const { bank, otel } = this.#otel.ayar;
    const deyerler = new URLSearchParams({
      mebleg: bankMeblegi(mebleg),
      teyinat: `${bron.kod} ${otel.ad}`,
      bildiris: `${otel.sayt}/webhook/odenis`,
    });
    return `${bank.unvan}?${deyerler}`;
  }

  #yaz(bronId: number, usul: string, mebleg: Qepik, istinad: string | null): number {
    const { baza, saat } = this.#otel;
    const { lastInsertRowid } = baza
      .prepare('INSERT INTO odenis (bron_id, usul, mebleg, istinad, vaxt) VALUES (?, ?, ?, ?, ?)')
      .run(bronId, usul, mebleg, istinad, saat.indi());
    return Number(lastInsertRowid);
  }
}
