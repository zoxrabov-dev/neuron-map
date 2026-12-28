import type { Dil } from './tarix.ts';

// Məbləğlər hər yerdə qəpiklə, tam ədəddir.
export type Qepik = number;

export function pulYaz(qepik: Qepik, dil: Dil = 'az'): string {
  const isare = qepik < 0 ? '-' : '';
  const mutleq = Math.abs(qepik);
  // Qırılmaz boşluq: dar ekranda məbləğ iki sətrə bölünmür.
  const ayirici = dil === 'en' ? ',' : '\u00A0';
  const manat = String(Math.floor(mutleq / 100)).replace(/\B(?=(\d{3})+$)/g, ayirici);
  const qalan = String(mutleq % 100).padStart(2, '0');
  return dil === 'en' ? `${isare}AZN ${manat}.${qalan}` : `${isare}${manat},${qalan} ₼`;
}

// Bankın yazılışı: 150.00
export function bankMeblegi(qepik: Qepik): string {
  return (qepik / 100).toFixed(2);
}

export function bankdanOxu(metn: string): Qepik {
  if (!/^\d+(\.\d{1,2})?$/.test(metn)) return NaN;
  return Math.round(Number(metn) * 100);
}

export function faiz(mebleg: Qepik, derece: number): Qepik {
  return Math.round((mebleg * derece) / 100);
}

export function cemle(meblegler: Iterable<Qepik>): Qepik {
  let cem = 0;
  for (const mebleg of meblegler) cem += mebleg;
  return cem;
}

// Qiymətin içindəki ƏDV.
export function edvAyir(cem: Qepik, derece: number): Qepik {
  return Math.round((cem * derece) / (100 + derece));
}

// Bərabər hissələr; bölünməyən qəpiklər ilk hissələrə düşür.
export function bol(mebleg: Qepik, hisse: number): Qepik[] {
  const alt = Math.floor(mebleg / hisse);
  const artiq = mebleg - alt * hisse;
  return Array.from({ length: hisse }, (_, i) => alt + (i < artiq ? 1 : 0));
}
