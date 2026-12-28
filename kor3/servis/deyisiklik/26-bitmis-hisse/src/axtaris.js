import { sade, telefonGoster } from './ortaq/metn.js';

const SOZ_ARASI = /[\s-]+/;

// Tam söz > sözün əvvəli > sözün içi
function xalVer(soz, parca) {
  if (soz === parca) return 10;
  if (soz.startsWith(parca)) return 5;
  return parca.length >= 3 && soz.includes(parca) ? 1 : 0;
}

export class Axtaris {
  #yazilar = new Map();

  constructor({ baza, hadise }) {
    this.baza = baza;
    this.qur();
    hadise.on('musteri:deyisdi', ({ id }) => this.musteriOxu(id));
    hadise.on('hisse:geldi', ({ kod }) => this.hisseOxu(kod));
  }

  qur() {
    this.#yazilar.clear();
    for (const { id } of this.baza.hamisi('SELECT id FROM musteri')) this.musteriOxu(id);
    for (const { kod } of this.baza.hamisi('SELECT kod FROM hisse')) this.hisseOxu(kod);
  }

  musteriOxu(id) {
    const m = this.baza.biri('SELECT id, ad, telefon, qeyd FROM musteri WHERE id = ?', id);
    this.yaz('musteri', id, m.ad, [m.ad, m.telefon, telefonGoster(m.telefon), m.qeyd]);
    for (const x of this.baza.hamisi('SELECT id, nomre, marka, model FROM masin WHERE musteri_id = ?', id)) {
      const basliq = `${x.nomre} ${x.marka} ${x.model}`.trim();
      this.yaz('masin', x.id, basliq, [basliq, x.nomre.replaceAll('-', '')]);
    }
  }

  hisseOxu(kod) {
    const h = this.baza.biri('SELECT kod, ad, qaliq FROM hisse WHERE kod = ?', kod);
    // Bitmiş hissə nəticələri doldurmasın
    if (h.qaliq > 0) this.yaz('hisse', kod, h.ad, [h.ad, h.kod]);
    else this.#yazilar.delete(`hisse:${kod}`);
  }

  yaz(nov, id, basliq, metnler) {
    const sozler = new Set(metnler.flatMap((m) => sade(m).split(SOZ_ARASI)).filter(Boolean));
    this.#yazilar.set(`${nov}:${id}`, { nov, id, basliq, sozler: [...sozler] });
  }

  // Sorğunun hər sözü tapılmalıdır; nəticə xala görə, bərabərdirsə ada görə düzülür
  axtar(sorgu, { nov, say = 10 } = {}) {
    const parcalar = sade(sorgu).split(SOZ_ARASI).filter(Boolean);
    if (parcalar.length === 0) return [];
    const tapilan = [];
    for (const yazi of this.#yazilar.values()) {
      if (nov && yazi.nov !== nov) continue;
      const xallar = parcalar.map((p) => Math.max(0, ...yazi.sozler.map((s) => xalVer(s, p))));
      if (xallar.includes(0)) continue;
      const xal = xallar.reduce((a, b) => a + b, 0);
      tapilan.push({ nov: yazi.nov, id: yazi.id, basliq: yazi.basliq, xal });
    }
    tapilan.sort((a, b) => b.xal - a.xal || a.basliq.localeCompare(b.basliq, 'az'));
    return tapilan.slice(0, say).map(({ xal, ...qalan }) => qalan);
  }
}
