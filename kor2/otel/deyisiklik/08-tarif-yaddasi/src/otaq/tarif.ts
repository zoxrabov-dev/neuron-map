import type { Baza } from '../baza/baglanti.ts';
import { cemle, faiz, type Qepik } from '../ortaq/pul.ts';
import { geceler, heftesonu, type Dil, type Gun } from '../ortaq/tarix.ts';
import { yoxla } from '../ortaq/xeta.ts';

export type Movsum = { ad: string; bas: string; son: string; emsal: number };
export type OtaqNovu = { ad: Record<Dil, string>; tutum: number; qiymet: Qepik };
export type Pille = { gece: number; endirim: number };

export type TarifCedveli = {
  novler: Record<string, OtaqNovu>;
  movsumler: Movsum[];
  heftesonu: number;
  uzunMuddet: Pille[];
  otaqlar: { nomre: string; nov: string; mertebe: number }[];
};

export type QalmaQiymeti = {
  gecelik: { gun: Gun; qiymet: Qepik }[];
  endirim: number;
  yekun: Qepik;
};

const manataYuvarla = (qepik: number): Qepik => Math.round(qepik / 100) * 100;

export function tarifTeqvimi(baza: Baza, cedvel: TarifCedveli) {
  const elQiymeti = baza.prepare('SELECT qiymet FROM tarif_istisna WHERE nov = ? AND gun = ?');

  function novTap(nov: string): OtaqNovu {
    const tapilan = cedvel.novler[nov];
    yoxla(tapilan, 'nov_yoxdur', { nov });
    return tapilan;
  }

  // Yeni il mövsümü ilin sonundan o biri ilin əvvəlinə keçir.
  function movsum(gun: Gun): Movsum | undefined {
    const ay = gun.slice(5);
    return cedvel.movsumler.find((m) =>
      m.bas <= m.son ? ay >= m.bas && ay <= m.son : ay >= m.bas || ay <= m.son,
    );
  }

  // Qiymət səhifəsi və bronlar eyni gecələri təkrar-təkrar soruşur, bir dəfə hesablayırıq.
  const hesablanan = new Map<string, Qepik>();

  function geceQiymeti(nov: string, gun: Gun): Qepik {
    const acar = `${nov} ${gun}`;
    const hazir = hesablanan.get(acar);
    if (hazir !== undefined) return hazir;

    const el = elQiymeti.get(nov, gun) as { qiymet: Qepik } | undefined;
    const emsal = (movsum(gun)?.emsal ?? 1) * (heftesonu(gun) ? cedvel.heftesonu : 1);
    const qiymet = el ? el.qiymet : manataYuvarla(novTap(nov).qiymet * emsal);
    hesablanan.set(acar, qiymet);
    return qiymet;
  }

  function endirimPilleleri(): Pille[] {
    return [...cedvel.uzunMuddet].sort((a, b) => a.gece - b.gece);
  }

  function uygunEndirim(geceSayi: number): number {
    let endirim = 0;
    for (const pille of endirimPilleleri()) {
      if (geceSayi >= pille.gece) endirim = pille.endirim;
    }
    return endirim;
  }

  function qalmaQiymeti(nov: string, giris: Gun, cixis: Gun): QalmaQiymeti {
    const gunler = geceler(giris, cixis);
    const endirim = uygunEndirim(gunler.length);
    const gecelik = gunler.map((gun) => {
      const tam = geceQiymeti(nov, gun);
      return { gun, qiymet: tam - faiz(tam, endirim) };
    });
    return { gecelik, endirim, yekun: cemle(gecelik.map((g) => g.qiymet)) };
  }

  // Saytdakı qiymət səhifəsi üçün.
  function qiymetCedveli(dil: Dil, gun: Gun) {
    return {
      otaqlar: Object.entries(cedvel.novler).map(([nov, { ad, tutum }]) => ({
        nov,
        ad: ad[dil],
        tutum,
        qiymet: geceQiymeti(nov, gun),
      })),
      movsum: movsum(gun)?.ad ?? null,
      endirimler: endirimPilleleri(),
    };
  }

  return { novTap, movsum, geceQiymeti, endirimPilleleri, uygunEndirim, qalmaQiymeti, qiymetCedveli };
}

export type Tarif = ReturnType<typeof tarifTeqvimi>;
