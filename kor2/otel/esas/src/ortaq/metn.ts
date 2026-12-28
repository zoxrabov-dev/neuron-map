import { jsonOxu } from './ayar.ts';
import type { Dil } from './tarix.ts';

type Agac = { [acar: string]: string | Agac };
type Deyerler = Record<string, unknown>;

function yastila(agac: Agac, on = ''): Map<string, string> {
  const yasti = new Map<string, string>();
  for (const [acar, deyer] of Object.entries(agac)) {
    const tam = on ? `${on}.${acar}` : acar;
    if (typeof deyer === 'string') yasti.set(tam, deyer);
    else for (const [a, d] of yastila(deyer, tam)) yasti.set(a, d);
  }
  return yasti;
}

// Mətnlər metn/<dil>.json faylındadır; tərcümə yoxdursa, azərbaycancası götürülür.
export class Lugat {
  #diller = new Map<string, Map<string, string>>();

  #dil(dil: string): Map<string, string> {
    let metnler = this.#diller.get(dil);
    if (!metnler) {
      metnler = yastila(jsonOxu<Agac>('metn', `${dil}.json`));
      this.#diller.set(dil, metnler);
    }
    return metnler;
  }

  tap(dil: Dil, acar: string, deyerler: Deyerler = {}): string {
    const xam = this.#dil(dil).get(acar) ?? this.#dil('az').get(acar);
    if (xam === undefined) return acar;
    return xam.replace(/\{(\w+)\}/g, (tam, ad) => (ad in deyerler ? String(deyerler[ad]) : tam));
  }

  acarlar(dil: Dil): string[] {
    return [...this.#dil(dil).keys()];
  }
}

const HTML_ISARELERI: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

export function qacir(deyer: unknown): string {
  return String(deyer ?? '').replace(/[&<>"]/g, (h) => HTML_ISARELERI[h]);
}

// {{ad}} — dəyər, {{#siyahi}} … {{/siyahi}} — hər element üçün təkrar.
export function doldur(sablon: string, veri: Deyerler): string {
  const acilmis = sablon.replace(/\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (_tam, ad, ic) => {
    const siyahi = (veri[ad] ?? []) as Deyerler[];
    return siyahi.map((element) => doldur(ic, { ...veri, ...element }).trim()).join('\n    ');
  });
  return acilmis.replace(/\{\{(\w+)\}\}/g, (_tam, ad) => qacir(veri[ad]));
}
