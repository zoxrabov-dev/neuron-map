import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export type Abune = { ad: string; unvan: string; acar: string; hadiseler: string[] };
export type IsAyari = { cehd: number; fasile: number };

export type Ayar = {
  otel: { ad: string; unvan: string; voen: string; telefon: string; sayt: string };
  gun: { girisSaati: string; cixisSaati: string; gecCixisFaizi: number };
  vergi: { edvFaizi: number; turizmRusumu: number };
  legv: { pulsuzGun: number };
  mesaj: { smsUnvani: string; epostaUnvani: string; susqunluq: { bas: string; son: string } };
  isler: Record<string, IsAyari>;
  webhook: { abuneler: Abune[] };
  bank: { unvan: string; acar: string };
  cedvel: { saat: string; emr: string }[];
  arxiv: { qovluq: string };
};

type Agac = Record<string, any>;

const agacdir = (d: unknown): d is Agac => typeof d === 'object' && d !== null && !Array.isArray(d);

function birlesdir(esas: Agac, ust: Agac): Agac {
  const netice: Agac = { ...esas };
  for (const [acar, deyer] of Object.entries(ust)) {
    const evvelki = netice[acar];
    netice[acar] = agacdir(evvelki) && agacdir(deyer) ? birlesdir(evvelki, deyer) : deyer;
  }
  return netice;
}

export function jsonOxu<T>(...yol: string[]): T {
  return JSON.parse(readFileSync(path.join(KOK, ...yol), 'utf8')) as T;
}

export function ayarYukle(ustluk: Agac = {}): Ayar {
  return birlesdir(jsonOxu<Agac>('ayar', 'otel.json'), ustluk) as Ayar;
}
