import type { Bron, Qonaq } from '../baza/anbar.ts';
import { emeliyyat } from '../baza/baglanti.ts';
import type { QalmaQiymeti } from '../otaq/tarif.ts';
import type { Qepik } from '../ortaq/pul.ts';
import { gunDuzgun, gunFerqi, type Gun } from '../ortaq/tarix.ts';
import { yoxla } from '../ortaq/xeta.ts';
import type { Otel } from '../qur.ts';
import { kodYarat } from './kod.ts';

export type BronHali = 'gozleyir' | 'tesdiq' | 'iceride' | 'uzadilib' | 'cixib' | 'legv' | 'gelmedi';

export type BronSorgusu = Qonaq & {
  nov: string;
  giris: Gun;
  cixis: Gun;
  nefer?: number;
  menbe?: string;
  ilkinOdenis?: boolean;
};

const AKTIV = ['gozleyir', 'tesdiq'];

// Qonaq otaqdadır: adi qalma və ya uzadılmış.
export const oteldedir = (bron: Bron): boolean => bron.hal === 'iceride' || bron.hal === 'uzadilib';

export class BronXidmeti {
  #otel: Otel;

  constructor(otel: Otel) {
    this.#otel = otel;
    otel.hadiseler.dinle('odenis.alindi', ({ bron }) => this.odenisGeldi(bron));
  }

  yarat(sorgu: BronSorgusu): Bron {
    const { baza, anbar, tarif, bosluq, saat, hadiseler } = this.#otel;
    const { nov, giris, cixis, nefer = 1, menbe = 'resepsion' } = sorgu;
    this.#tarixYoxla(giris, cixis);
    const { tutum } = tarif.novTap(nov);
    yoxla(nefer >= 1 && nefer <= tutum, 'tutum_asilib', { tutum });

    return emeliyyat(baza, () => {
      bosluq.yerYoxla(nov, giris, cixis);
      const qiymet = tarif.qalmaQiymeti(nov, giris, cixis);
      const { lastInsertRowid } = baza
        .prepare(
          `INSERT INTO bron (kod, qonaq_id, nov, giris, cixis, nefer, hal, menbe, yekun, yaradildi)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          this.#yeniKod(),
          anbar.qonaqYaz(sorgu),
          nov,
          giris,
          cixis,
          nefer,
          sorgu.ilkinOdenis ? 'gozleyir' : 'tesdiq',
          menbe,
          qiymet.yekun,
          saat.indi(),
        );
      const bron = anbar.bronId(Number(lastInsertRowid));
      this.#geceleriYaz(bron.id, qiymet);
      hadiseler.yay('bron.yaradildi', { bron });
      return bron;
    });
  }

  tarixDeyis(kod: string, giris: Gun, cixis: Gun): Bron {
    const { anbar } = this.#otel;
    const bron = anbar.bronTap(kod);
    yoxla(AKTIV.includes(bron.hal), 'hal_uygun_deyil', { hal: bron.hal });
    this.#tarixYoxla(giris, cixis);
    return this.#qalmaniDeyis(bron, giris, cixis);
  }

  // Qonaq oteldə ikən çıxış gününü irəli çəkir. Resepsion uzadılan qalmanı ayrıca görür.
  uzat(kod: string, yeniCixis: Gun): Bron {
    const { baza, anbar } = this.#otel;
    const bron = anbar.bronTap(kod);
    yoxla(oteldedir(bron), 'hal_uygun_deyil', { hal: bron.hal });
    yoxla(gunDuzgun(yeniCixis) && yeniCixis > bron.cixis, 'tarix_yanlis', { yeniCixis });
    return emeliyyat(baza, () => {
      this.#qalmaniDeyis(bron, bron.giris, yeniCixis);
      return anbar.halQoy(bron.id, 'uzadilib');
    });
  }

  legvEt(kod: string): { bron: Bron; cerime: Qepik } {
    const { baza, anbar, folio, hadiseler } = this.#otel;
    const evvelki = anbar.bronTap(kod);
    yoxla(AKTIV.includes(evvelki.hal), 'hal_uygun_deyil', { hal: evvelki.hal });
    const cerime = evvelki.hal === 'gozleyir' ? 0 : this.legvCerimesi(evvelki);

    return emeliyyat(baza, () => {
      const bron = anbar.halQoy(evvelki.id, 'legv');
      if (cerime > 0) folio.setirYaz(bron.id, anbar.isGunu(), 'cerime', cerime);
      hadiseler.yay('bron.legv', { bron, cerime });
      return { bron, cerime };
    });
  }

  // Girişə az qalmış ləğvdə birinci gecənin haqqı tutulur.
  legvCerimesi(bron: Bron): Qepik {
    const { anbar, ayar } = this.#otel;
    const qalanGun = gunFerqi(anbar.isGunu(), bron.giris);
    return qalanGun >= ayar.legv.pulsuzGun ? 0 : this.#birinciGece(bron.id);
  }

  gelmedi(evvelki: Bron): Bron {
    const { baza, anbar, folio, hadiseler } = this.#otel;
    return emeliyyat(baza, () => {
      const bron = anbar.halQoy(evvelki.id, 'gelmedi');
      folio.setirYaz(bron.id, bron.giris, 'cerime', this.#birinciGece(bron.id));
      hadiseler.yay('bron.gelmedi', { bron });
      return bron;
    });
  }

  odenisGeldi(bron: Bron): void {
    const { anbar, folio, hadiseler } = this.#otel;
    if (bron.hal !== 'gozleyir') return;
    if (folio.odenilib(bron.id) < this.#birinciGece(bron.id)) return;
    hadiseler.yay('bron.tesdiqlendi', { bron: anbar.halQoy(bron.id, 'tesdiq') });
  }

  #qalmaniDeyis(evvelki: Bron, giris: Gun, cixis: Gun): Bron {
    const { baza, anbar, bosluq, tarif, hadiseler } = this.#otel;
    return emeliyyat(baza, () => {
      bosluq.yerYoxla(evvelki.nov, giris, cixis, evvelki.id);
      const qiymet = tarif.qalmaQiymeti(evvelki.nov, giris, cixis);
      baza
        .prepare('UPDATE bron SET giris = ?, cixis = ?, yekun = ? WHERE id = ?')
        .run(giris, cixis, qiymet.yekun, evvelki.id);
      this.#geceleriYaz(evvelki.id, qiymet);
      const bron = anbar.bronId(evvelki.id);
      hadiseler.yay('bron.deyisdi', { bron });
      return bron;
    });
  }

  #geceleriYaz(bronId: number, qiymet: QalmaQiymeti): void {
    const { baza } = this.#otel;
    baza.prepare('DELETE FROM bron_gece WHERE bron_id = ?').run(bronId);
    const yaz = baza.prepare('INSERT INTO bron_gece (bron_id, gun, qiymet) VALUES (?, ?, ?)');
    for (const gece of qiymet.gecelik) yaz.run(bronId, gece.gun, gece.qiymet);
  }

  #birinciGece(bronId: number): Qepik {
    const setir = this.#otel.baza
      .prepare('SELECT qiymet FROM bron_gece WHERE bron_id = ? ORDER BY gun LIMIT 1')
      .get(bronId) as { qiymet: Qepik };
    return setir.qiymet;
  }

  #tarixYoxla(giris: Gun, cixis: Gun): void {
    const duz = gunDuzgun(giris) && gunDuzgun(cixis) && giris < cixis && giris >= this.#otel.anbar.isGunu();
    yoxla(duz, 'tarix_yanlis', { giris, cixis });
  }

  #yeniKod(): string {
    const varmi = this.#otel.baza.prepare('SELECT 1 FROM bron WHERE kod = ?');
    let kod = kodYarat();
    while (varmi.get(kod)) kod = kodYarat();
    return kod;
  }
}
