// Nümunə: dövrə, geri çağırış, sinif
export const VERGI = 0.1;
export function cem(siyahi) {
  let c = 0;
  for (const x of siyahi) c += qiymet(x);
  return c;
}

function qiymet(x) { return x.say * x.pul; }

export const endirim = (c, faiz) =>
  c - c * faiz;

export function hazirla() { return { say: 1, pul: 2 }; }

export class Sebet {
  #mal = [];
  constructor(ad) { this.ad = ad; }
  elave(x) {
    this.#mal.push(x);
    return this;
  }
  get cemi() { return cem(this.#mal); }
  static bos() { return new Sebet('boş'); }
  async gonder(yolla) {
    const c = this.cemi;
    await yolla(c);
    return bitir(c);
  }
  hecvaxt() { return 0; }
}

function bitir(c) { return c > 0; }
const HAZIR = hazirla();
export const hazir = () => HAZIR;
