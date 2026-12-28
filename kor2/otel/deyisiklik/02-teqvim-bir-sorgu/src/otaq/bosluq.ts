import type { Anbar } from '../baza/anbar.ts';
import type { Baza } from '../baza/baglanti.ts';
import { geceler, gunEkle, type Gun } from '../ortaq/tarix.ts';
import { yoxla } from '../ortaq/xeta.ts';

type Otaq = { nomre: string; mertebe: number; hal: string };

export function bosluqQur(baza: Baza, anbar: Anbar) {
  function yararliOtaqlar(nov: string): Otaq[] {
    return baza
      .prepare("SELECT nomre, mertebe, hal FROM otaq WHERE nov = ? AND hal <> 'xarab' ORDER BY mertebe, nomre")
      .all(nov) as Otaq[];
  }

  function tutulanSay(nov: string, gun: Gun, xaric = 0): number {
    const { say } = baza
      .prepare(
        `SELECT COUNT(*) AS say FROM bron
         WHERE nov = ? AND giris <= ? AND cixis > ? AND id <> ?
           AND hal IN ('gozleyir', 'tesdiq', 'iceride')`,
      )
      .get(nov, gun, gun, xaric) as { say: number };
    return say;
  }

  // Bütün qalma boyu eyni vaxtda boş olan otaqların sayı.
  function bosSay(nov: string, giris: Gun, cixis: Gun, xaric = 0): number {
    const cem = yararliOtaqlar(nov).length;
    return Math.min(...geceler(giris, cixis).map((gun) => cem - tutulanSay(nov, gun, xaric)));
  }

  // xaric — tarixi dəyişən bronun özü sayılmasın.
  function yerYoxla(nov: string, giris: Gun, cixis: Gun, xaric = 0): void {
    yoxla(bosSay(nov, giris, cixis, xaric) > 0, 'yer_yoxdur', { nov, giris, cixis });
  }

  // Girişdə verilən otaq: boş və təmiz, aşağı mərtəbədən. Qonaq konkret otaq da istəyə bilər.
  function girisOtagi(nov: string, istenen?: string): string {
    const dolu = new Set(anbar.icerideOlanlar().map((b) => b.otaq_nomre));
    const hazir = yararliOtaqlar(nov).filter((o) => o.hal === 'temiz' && !dolu.has(o.nomre));
    const otaq = istenen ? hazir.find((o) => o.nomre === istenen) : hazir[0];
    yoxla(otaq, 'otaq_hazir_deyil', { nov, otaq: istenen });
    return otaq.nomre;
  }

  // Aylıq təqvim bir sorğu ilə qurulur, hər gün üçün ayrıca soruşulmur.
  function teqvim(novler: string[], bas: Gun, gunSayi: number) {
    const son = gunEkle(bas, gunSayi);
    const tutan = baza
      .prepare(
        `SELECT nov, giris, cixis FROM bron
         WHERE giris < ? AND cixis > ? AND hal IN ('gozleyir', 'tesdiq', 'iceride')`,
      )
      .all(son, bas) as { nov: string; giris: Gun; cixis: Gun }[];
    const cemi = new Map(novler.map((nov) => [nov, yararliOtaqlar(nov).length]));

    return geceler(bas, son).map((gun) => {
      const dolu = tutan.filter((b) => b.giris <= gun && b.cixis > gun);
      const bos = Object.fromEntries(
        novler.map((nov) => [nov, cemi.get(nov)! - dolu.filter((b) => b.nov === nov).length]),
      );
      return { gun, bos };
    });
  }

  return { bosSay, yerYoxla, girisOtagi, teqvim };
}

export type Bosluq = ReturnType<typeof bosluqQur>;
