import type { Baza } from '../baza/baglanti.ts';
import type { Lugat } from '../ortaq/metn.ts';
import { pulYaz, type Qepik } from '../ortaq/pul.ts';
import { tarixYaz, type Dil, type Gun } from '../ortaq/tarix.ts';

export type GunHesabati = {
  gun: Gun;
  otaq: number;
  dolu: number;
  doluluq: number;
  gelir: Qepik;
  orta: Qepik;
  legv: number;
  gelmeyen: number;
};

export function gunHesabati(baza: Baza, gun: Gun): GunHesabati {
  const { otaq } = baza.prepare("SELECT COUNT(*) AS otaq FROM otaq WHERE hal <> 'xarab'").get() as { otaq: number };
  const { dolu, otaqGeliri } = baza
    .prepare("SELECT COUNT(*) AS dolu, COALESCE(SUM(mebleg), 0) AS otaqGeliri FROM hesab_setri WHERE gun = ? AND nov = 'otaq'")
    .get(gun) as { dolu: number; otaqGeliri: Qepik };
  const { gelir } = baza
    .prepare('SELECT COALESCE(SUM(mebleg), 0) AS gelir FROM hesab_setri WHERE gun = ?')
    .get(gun) as { gelir: Qepik };
  const { legv, gelmeyen } = baza
    .prepare(
      `SELECT COUNT(*) FILTER (WHERE hadise = 'bron.legv') AS legv,
              COUNT(*) FILTER (WHERE hadise = 'bron.gelmedi') AS gelmeyen
       FROM jurnal WHERE gun = ?`,
    )
    .get(gun) as { legv: number; gelmeyen: number };

  return {
    gun,
    otaq,
    dolu,
    // 0 ilə 1 arası: aylıq qrafik kəsrlə qurulur.
    doluluq: otaq ? Number((dolu / otaq).toFixed(4)) : 0,
    gelir,
    orta: dolu ? Math.round(otaqGeliri / dolu) : 0,
    legv,
    gelmeyen,
  };
}

export function hesabatMetni(hesabat: GunHesabati, lugat: Lugat, dil: Dil = 'az'): string {
  const { gun, otaq, dolu, doluluq, gelir, orta, legv, gelmeyen } = hesabat;
  return [
    lugat.tap(dil, 'hesabat.basliq', { gun: tarixYaz(gun, dil) }),
    lugat.tap(dil, 'hesabat.doluluq', { faiz: doluluq, dolu, otaq }),
    lugat.tap(dil, 'hesabat.gelir', { gelir: pulYaz(gelir, dil) }),
    lugat.tap(dil, 'hesabat.orta', { orta: pulYaz(orta, dil) }),
    lugat.tap(dil, 'hesabat.legv', { say: legv }),
    lugat.tap(dil, 'hesabat.gelmeyen', { say: gelmeyen }),
  ].join('\n');
}
