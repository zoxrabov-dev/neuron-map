import { randomInt } from 'node:crypto';

// Oxşar hərflər (0/O, 1/I) yoxdur: kodu telefonda deyirlər.
const HERFLER = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ON = 'QL-';
const UZUNLUQ = 5;

type Tesadufi = (hedd: number) => number;

// Sonuncu hərf yoxlama üçündür, səhv yazılan kodu tutur.
function yoxlamaHerfi(govde: string): string {
  let cem = 0;
  for (const [i, herf] of [...govde].entries()) cem += (i + 1) * HERFLER.indexOf(herf);
  return HERFLER[cem % HERFLER.length];
}

export function kodYarat(tesadufi: Tesadufi = (hedd) => randomInt(hedd)): string {
  let govde = '';
  while (govde.length < UZUNLUQ - 1) govde += HERFLER[tesadufi(HERFLER.length)];
  return ON + govde + yoxlamaHerfi(govde);
}

export function kodDuzgun(kod: string): boolean {
  const govde = kod.slice(ON.length);
  if (!kod.startsWith(ON) || govde.length !== UZUNLUQ) return false;
  return yoxlamaHerfi(govde.slice(0, -1)) === govde.at(-1);
}

// Qonaq kodu istədiyi kimi yazır: 'ql 7k2m9', 'QL7K2M9'.
export function kodTemizle(yazi: string): string {
  const sade = yazi.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return sade.startsWith('QL') ? ON + sade.slice(2) : ON + sade;
}
