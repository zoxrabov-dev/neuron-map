import { createServer, type Server } from 'node:http';
import type { Lugat } from '../ortaq/metn.ts';
import type { Dil } from '../ortaq/tarix.ts';
import { OtelXetasi, xetaMetni } from '../ortaq/xeta.ts';

type Basliqlar = Record<string, string | undefined>;

export type Sorgu = { metod: string; yol: string; basliqlar?: Basliqlar; govde?: string };
export type Cavab = { status: number; govde: unknown };
export type Kontekst = {
  deyisen: Record<string, string>;
  sual: URLSearchParams;
  basliqlar: Basliqlar;
  govde: string;
};
type Isleyici = (kontekst: Kontekst) => Cavab | Promise<Cavab>;

// Siyahıda olmayan otel xətası 400-dür.
const XETA_STATUSU: Record<string, number> = {
  bron_tapilmadi: 404,
  unvan_yoxdur: 404,
  yer_yoxdur: 409,
  hal_uygun_deyil: 409,
  imza_yanlis: 401,
};

export class Marsrut {
  #yollar: { metod: string; qelib: RegExp; isleyici: Isleyici }[] = [];
  #lugat: Lugat;

  constructor(lugat: Lugat) {
    this.#lugat = lugat;
  }

  // '/qonaq/:kod' → { kod: '…' }
  elave(metod: string, yol: string, isleyici: Isleyici): this {
    const qelib = new RegExp(`^${yol.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`);
    this.#yollar.push({ metod, qelib, isleyici });
    return this;
  }

  async sorgu({ metod, yol, basliqlar = {}, govde = '' }: Sorgu): Promise<Cavab> {
    try {
      const { pathname, searchParams } = new URL(yol, 'http://otel');
      for (const { metod: m, qelib, isleyici } of this.#yollar) {
        const uygun = m === metod ? qelib.exec(pathname) : null;
        if (uygun) return await isleyici({ deyisen: { ...uygun.groups }, sual: searchParams, basliqlar, govde });
      }
      throw new OtelXetasi('unvan_yoxdur', { yol });
    } catch (xeta) {
      return this.#xetaCavabi(xeta, basliqlar['accept-language'] ?? '');
    }
  }

  #xetaCavabi(xeta: unknown, istenenDil: string): Cavab {
    if (!(xeta instanceof OtelXetasi)) return { status: 500, govde: { xeta: 'daxili_xeta' } };
    const dil: Dil = istenenDil.startsWith('en') ? 'en' : 'az';
    return {
      status: XETA_STATUSU[xeta.kod] ?? 400,
      govde: { xeta: xeta.kod, metn: xetaMetni(xeta, this.#lugat, dil) },
    };
  }

  server(): Server {
    return createServer(async (sorgu, cavab) => {
      const hisseler: Buffer[] = [];
      for await (const hisse of sorgu) hisseler.push(hisse as Buffer);
      const { status, govde } = await this.sorgu({
        metod: sorgu.method ?? 'GET',
        yol: sorgu.url ?? '/',
        basliqlar: sorgu.headers as Basliqlar,
        govde: Buffer.concat(hisseler).toString('utf8'),
      });
      const metndir = typeof govde === 'string';
      cavab.writeHead(status, { 'content-type': `${metndir ? 'text/html' : 'application/json'}; charset=utf-8` });
      cavab.end(metndir ? govde : JSON.stringify(govde));
    });
  }
}
