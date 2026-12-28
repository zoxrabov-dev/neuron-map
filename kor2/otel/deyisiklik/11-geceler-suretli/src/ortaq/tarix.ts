// Gün hər yerdə 'YYYY-MM-DD', vaxt 'YYYY-MM-DDTHH:MM' sətridir (otelin yerli saatı).

export type Gun = string;
export type Vaxt = string;
export type Dil = 'az' | 'en';

const GUN_MS = 86_400_000;
const AYLAR_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function gunMs(gun: Gun): number {
  const [il, ay, g] = gun.split('-').map(Number);
  return Date.UTC(il, ay - 1, g);
}

export function gunDuzgun(metn: unknown): metn is Gun {
  if (typeof metn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(metn)) return false;
  const ms = gunMs(metn);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === metn;
}

export function gunEkle(gun: Gun, say: number): Gun {
  return new Date(gunMs(gun) + say * GUN_MS).toISOString().slice(0, 10);
}

export function gunFerqi(bas: Gun, son: Gun): number {
  return Math.round((gunMs(son) - gunMs(bas)) / GUN_MS);
}

// Qalınan gecələr; çıxış günü gecə sayılmır.
export function geceler(giris: Gun, cixis: Gun): Gun[] {
  const bas = gunMs(giris);
  const say = Math.max(0, gunFerqi(giris, cixis));
  return Array.from({ length: say }, (_, i) => new Date(bas + i * GUN_MS).toISOString().slice(0, 10));
}

// Cümə və şənbə gecələri.
export function heftesonu(gun: Gun): boolean {
  const heftGunu = new Date(gunMs(gun)).getUTCDay();
  return heftGunu === 5 || heftGunu === 6;
}

export function tarixYaz(gun: Gun, dil: Dil = 'az'): string {
  const [il, ay, g] = gun.slice(0, 10).split('-');
  if (dil === 'en') return `${Number(g)} ${AYLAR_EN[Number(ay) - 1]} ${il}`;
  return `${g}.${ay}.${il}`;
}

export const gunHissesi = (vaxt: Vaxt): Gun => vaxt.slice(0, 10);
export const saatHissesi = (vaxt: Vaxt): string => vaxt.slice(11, 16);

export function deqiqeEkle(vaxt: Vaxt, deqiqe: number): Vaxt {
  return new Date(Date.parse(`${vaxt}Z`) + deqiqe * 60_000).toISOString().slice(0, 16);
}

export class Saat {
  #sabit: Vaxt | null;
  #qursaq: string;

  constructor(sabit: Vaxt | null = null, qursaq = 'Asia/Baku') {
    this.#sabit = sabit;
    this.#qursaq = qursaq;
  }

  indi(): Vaxt {
    if (this.#sabit) return this.#sabit;
    // sv-SE yazılışı: 2026-03-10 14:05
    const yerli = new Intl.DateTimeFormat('sv-SE', {
      timeZone: this.#qursaq,
      dateStyle: 'short',
      timeStyle: 'short',
    });
    return yerli.format(new Date()).replace(' ', 'T');
  }

  bugun(): Gun {
    return gunHissesi(this.indi());
  }

  // Sınaq və nümayiş üçün: saat bu vaxtda dayanır.
  qoy(vaxt: Vaxt): void {
    this.#sabit = vaxt;
  }

  irelile(deqiqe: number): void {
    this.#sabit = deqiqeEkle(this.indi(), deqiqe);
  }
}
