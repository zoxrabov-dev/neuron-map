// Tiplər silinəndə sətir sürüşməməlidir — «ə, ş, ğ» də
interface Mal {
  ad: string; // malın adı: «çörək»
  pul: number;
}
type Cem = (m: Mal[]) => number;

export const topla: Cem = (m: Mal[]): number => m.reduce((a: number, x: Mal) => a + pul(x), 0);

function pul(x: Mal): number { return x.pul; }

export class Anbar<T extends Mal> {
  private mal: T[] = [];
  qoy(x: T): this { this.mal.push(x); return this; }
  say(): number { return this.mal.length; }
}
