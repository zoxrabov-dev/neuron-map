import { randomUUID } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Bron } from '../src/baza/anbar.ts';
import type { BronSorgusu } from '../src/bron/bronlar.ts';
import type { Kuryer, Mektub, Sms } from '../src/mesaj/kanallar.ts';
import { Saat } from '../src/ortaq/tarix.ts';
import { cixisEt, girisEt, type CixisNeticesi } from '../src/qebul/qebul.ts';
import { qur, type Otel } from '../src/qur.ts';
import { imzala } from '../src/veb/webhook.ts';

const QOVLUQ = path.join(tmpdir(), `qala-otel-${process.pid}`);
process.on('exit', () => rmSync(QOVLUQ, { recursive: true, force: true }));

// Yerində fayl duran yol: ora qovluq açmaq olmur.
export function yazilmayanQovluq(): string {
  mkdirSync(QOVLUQ, { recursive: true });
  const yol = path.join(QOVLUQ, randomUUID());
  writeFileSync(yol, '');
  return yol;
}

type Sorgu = { unvan: string; govde: any; basliqlar: Record<string, string> };

export class SaxtaKuryer implements Kuryer {
  smsler: Sms[] = [];
  mektublar: Mektub[] = [];
  sorgular: Sorgu[] = [];
  // Kənar sistem neçə dəfə cavab verməyəcək.
  susur = 0;

  async sms(mesaj: Sms): Promise<void> {
    this.smsler.push(mesaj);
  }

  async eposta(mektub: Mektub): Promise<void> {
    this.mektublar.push(mektub);
  }

  async http(unvan: string, govde: string, basliqlar: Record<string, string>): Promise<void> {
    if (this.susur > 0) {
      this.susur--;
      throw new Error('cavab yoxdur');
    }
    this.sorgular.push({ unvan, govde: JSON.parse(govde), basliqlar });
  }
}

export type SinaqOteli = Otel & { kuryer: SaxtaKuryer };

// 2026-03-10 — çərşənbə axşamı, mövsümsüz adi gün.
export function sinaqOteli(vaxt = '2026-03-10T14:05', ayar: object = {}): SinaqOteli {
  return qur({
    saat: new Saat(vaxt),
    kuryer: new SaxtaKuryer(),
    ayar: { arxiv: { qovluq: path.join(QOVLUQ, randomUUID()) }, ...ayar },
  }) as SinaqOteli;
}

let nomre = 0;

export function bronVer(otel: Otel, sorgu: Partial<BronSorgusu> = {}): Bron {
  return otel.bronlar.yarat({
    ad: 'Aysel Məmmədova',
    telefon: `+99450${String(++nomre).padStart(7, '0')}`,
    nov: 'standart',
    giris: '2026-03-10',
    cixis: '2026-03-12',
    ...sorgu,
  });
}

export function yerlesdir(otel: Otel, sorgu: Partial<BronSorgusu> = {}): Bron {
  return girisEt(otel, bronVer(otel, sorgu).kod);
}

export function hesabiBagla(otel: Otel, bron: Bron): void {
  const borc = otel.folio.qaliq(bron.id);
  if (borc > 0) otel.odenis.al(bron.id, { usul: 'nagd', mebleg: borc });
}

export function yolaSal(otel: Otel, bron: Bron): CixisNeticesi {
  hesabiBagla(otel, bron);
  return cixisEt(otel, bron.kod);
}

export function imzali(yol: string, govde: object, acar: string) {
  const metn = JSON.stringify(govde);
  return { metod: 'POST', yol, govde: metn, basliqlar: { 'x-imza': imzala(metn, acar) } };
}

export const xetaKodu = (kod: string) => (xeta: any) => xeta.kod === kod;
