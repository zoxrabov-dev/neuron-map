import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Bron } from '../baza/anbar.ts';
import { KOK } from '../ortaq/ayar.ts';
import { doldur } from '../ortaq/metn.ts';
import { cemle, edvAyir, pulYaz, type Qepik } from '../ortaq/pul.ts';
import { tarixYaz, type Gun } from '../ortaq/tarix.ts';
import { yoxla } from '../ortaq/xeta.ts';
import type { Otel } from '../qur.ts';
import { edvDusur } from './folio.ts';

export type Faktura = { nomre: number; bron_id: number; tarix: Gun; cem: Qepik; edv: Qepik; fayl: string };

let sablon: string | undefined;

// Səhər çıxışlarında onlarla faktura kəsilir, şablon diskdən bir dəfə oxunur.
function sablonOxu(): string {
  sablon ??= readFileSync(path.join(KOK, 'sablon', 'faktura.html'), 'utf8');
  return sablon;
}

function faylAdi(nomre: number, tarix: Gun): string {
  return `faktura-${tarix.slice(0, 7)}-${String(nomre).padStart(6, '0')}.html`;
}

export class FakturaXidmeti {
  #otel: Otel;
  #qovluq: string;

  constructor(otel: Otel) {
    this.#otel = otel;
    this.#qovluq = path.resolve(KOK, otel.ayar.arxiv.qovluq);
    otel.hadiseler.dinle('qonaq.cixdi', ({ bron }) => this.kes(bron));
  }

  kes(bron: Bron): Faktura {
    const { baza, anbar, ayar, folio, hadiseler } = this.#otel;
    const setirler = folio.novUzre(bron.id);
    const edvli = setirler.filter((s) => edvDusur(s.nov));
    const nomre = anbar.novbetiNomre('faktura');
    const tarix = anbar.isGunu();
    const faktura: Faktura = {
      nomre,
      bron_id: bron.id,
      tarix,
      cem: cemle(setirler.map((s) => s.mebleg)),
      edv: edvAyir(cemle(edvli.map((s) => s.mebleg)), ayar.vergi.edv),
      fayl: faylAdi(nomre, tarix),
    };

    const html = this.html(bron, faktura);
    mkdirSync(this.#qovluq, { recursive: true });
    writeFileSync(path.join(this.#qovluq, faktura.fayl), html);
    baza
      .prepare('INSERT INTO faktura (nomre, bron_id, tarix, cem, edv, fayl) VALUES (?, ?, ?, ?, ?, ?)')
      .run(nomre, bron.id, tarix, faktura.cem, faktura.edv, faktura.fayl);
    hadiseler.yay('faktura.kesildi', { bron, faktura });
    return faktura;
  }

  html(bron: Bron, faktura: Faktura): string {
    const { ayar, lugat, folio } = this.#otel;
    const { dil } = bron;
    const ad = (acar: string) => lugat.tap(dil, `faktura.${acar}`);
    const pul = (qepik: Qepik) => pulYaz(qepik, dil);
    const { ad: otel, unvan, voen, telefon, sayt } = ayar.otel;

    return doldur(sablonOxu(), {
      dil,
      otel,
      unvan,
      voen,
      telefon,
      sayt,
      nomre: faktura.nomre,
      tarix: tarixYaz(faktura.tarix, dil),
      qonaq: bron.ad,
      giris: tarixYaz(bron.giris, dil),
      cixis: tarixYaz(bron.cixis, dil),
      otaq: bron.otaq_nomre,
      setirler: folio.novUzre(bron.id).map(({ nov, say, mebleg }) => ({
        ad: lugat.tap(dil, `setir.${nov}`),
        say,
        mebleg: pul(mebleg),
      })),
      cem: pul(faktura.cem),
      edv: pul(faktura.edv),
      odenilib: pul(folio.odenilib(bron.id)),
      basliq: ad('basliq'),
      tarixAdi: ad('tarix'),
      qonaqAdi: ad('qonaq'),
      qalmaAdi: ad('qalma'),
      adAdi: ad('ad'),
      sayAdi: ad('say'),
      meblegAdi: ad('mebleg'),
      cemAdi: ad('cem'),
      edvAdi: ad('edv'),
      odenilibAdi: ad('odenilib'),
    });
  }

  tap(bronId: number): Faktura | undefined {
    return this.#otel.baza.prepare('SELECT * FROM faktura WHERE bron_id = ?').get(bronId) as Faktura | undefined;
  }

  // Arxivdəki HTML, qonağa verilən kimi.
  oxu(bron: Bron): string {
    const faktura = this.tap(bron.id);
    yoxla(faktura, 'hal_uygun_deyil', { hal: bron.hal });
    return readFileSync(path.join(this.#qovluq, faktura.fayl), 'utf8');
  }
}
