import type { Ayar } from '../ortaq/ayar.ts';

export type Sms = { kime: string; metn: string; hisse: number };
export type Mektub = { kime: string; movzu: string; html: string; metn: string };

// Kənara çıxan hər şey buradan keçir; sınaqda saxta kuryer qoyulur.
export type Kuryer = {
  sms(mesaj: Sms): Promise<void>;
  eposta(mektub: Mektub): Promise<void>;
  http(unvan: string, govde: string, basliqlar: Record<string, string>): Promise<void>;
};

const SADE_HERF: Record<string, string> = {
  ə: 'e', Ə: 'E', ı: 'i', İ: 'I', ş: 's', Ş: 'S', ç: 'c', Ç: 'C', ğ: 'g', Ğ: 'G',
  ö: 'o', Ö: 'O', ü: 'u', Ü: 'U', '₼': 'AZN', '–': '-', '—': '-', '№': 'No',
};

// Sadə hərflərlə bir SMS 160 işarədir, bircə yad işarə olsa — 70.
export function smsHazirla(metn: string): { metn: string; hisse: number } {
  const sade = metn.replace(/[^\x00-\x7F]/g, (h) => SADE_HERF[h] ?? h);
  const tutum = /[^\x00-\x7F]/.test(sade) ? 70 : 160;
  return { metn: sade, hisse: Math.ceil(sade.length / tutum) };
}

const HTML_HERF: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"' };

const sadeMetn = (html: string): string =>
  html.replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot);/g, (h) => HTML_HERF[h]).trim();

// Məktubun mətn variantı: HTML göstərməyən poçt proqramı üçün.
export function htmlMetne(html: string): string {
  const basliq = sadeMetn(html.match(/<title>(.*?)<\/title>/)?.[1] ?? '');
  const setirler = [...html.matchAll(/<tr class="(?:setir|cem)">(.*?)<\/tr>/gs)].map(([, setir]) =>
    [...setir.matchAll(/<td[^>]*>(.*?)<\/td>/gs)].map(([, xana]) => sadeMetn(xana)).join('  '),
  );
  return [basliq, '', ...setirler].join('\n');
}

export function esilKuryer(ayar: Ayar): Kuryer {
  async function gonder(unvan: string, govde: string, basliqlar: Record<string, string>): Promise<void> {
    const cavab = await fetch(unvan, { method: 'POST', body: govde, headers: basliqlar });
    if (!cavab.ok) throw new Error(`${unvan}: ${cavab.status}`);
  }
  const json = { 'content-type': 'application/json' };
  return {
    sms: (mesaj) => gonder(ayar.mesaj.smsUnvani, JSON.stringify(mesaj), json),
    eposta: (mektub) => gonder(ayar.mesaj.epostaUnvani, JSON.stringify(mektub), json),
    http: gonder,
  };
}
