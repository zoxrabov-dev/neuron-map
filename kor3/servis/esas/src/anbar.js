import { ayar } from './ayar.js';
import { formatla } from './ortaq/pul.js';
import { ServisXetasi, tapilmadi, yanlis } from './ortaq/xeta.js';
import { satisQiymeti } from './qiymet.js';

export function anbarQur({ baza, hadise }) {
  const bos = (hisse) => hisse.qaliq - hisse.rezerv;

  function tap(kod) {
    const hisse = baza.biri('SELECT * FROM hisse WHERE kod = ?', kod);
    if (!hisse) throw tapilmadi('hisse', kod);
    return hisse;
  }

  function hisseYaz({ kod, ad, qaliq = 0, alis }) {
    if (!kod || !ad) throw yanlis('kod');
    if (!Number.isInteger(alis) || alis < 0) throw yanlis('alis');
    baza.icra(
      `INSERT INTO hisse (kod, ad, qaliq, alis) VALUES (?, ?, ?, ?)
       ON CONFLICT (kod) DO UPDATE SET ad = excluded.ad, qaliq = excluded.qaliq, alis = excluded.alis`,
      kod, ad, qaliq, alis);
    hadise.emit('hisse:geldi', { kod });
    return tap(kod);
  }

  function medaxil(kod, say, alis = tap(kod).alis) {
    if (!(say > 0)) throw yanlis('say');
    baza.icra('UPDATE hisse SET qaliq = qaliq + ?, alis = ? WHERE kod = ?', say, alis, kod);
    hadise.emit('hisse:geldi', { kod });
    return tap(kod);
  }

  function rezervEt(sifarisId, kod, say) {
    const hisse = tap(kod);
    if (bos(hisse) < say) throw new ServisXetasi('ANBARDA_YOX', { ad: hisse.ad, var: bos(hisse) });
    baza.icra('UPDATE hisse SET rezerv = rezerv + ? WHERE kod = ?', say, kod);
    return baza.elave('hisse_setri', { sifaris_id: sifarisId, kod, say });
  }

  const rezervdekiler = (sifarisId) =>
    baza.hamisi('SELECT * FROM hisse_setri WHERE sifaris_id = ? AND qiymet IS NULL', sifarisId);

  function rezervBurax({ id }) {
    for (const setir of rezervdekiler(id)) {
      baza.icra('UPDATE hisse SET rezerv = rezerv - ? WHERE kod = ?', setir.say, setir.kod);
      baza.icra('DELETE FROM hisse_setri WHERE id = ?', setir.id);
    }
  }

  // Maşın hazır olanda hissə rəfdən çıxır, satış qiyməti həmin günün qiymətidir
  function serfEt({ id }) {
    for (const setir of rezervdekiler(id)) {
      const hisse = tap(setir.kod);
      baza.icra('UPDATE hisse_setri SET qiymet = ? WHERE id = ?', satisQiymeti(hisse.alis), setir.id);
      baza.icra('UPDATE hisse SET qaliq = qaliq - ?, rezerv = rezerv - ? WHERE kod = ?', setir.say, setir.say, setir.kod);
      const qaliq = hisse.qaliq - setir.say;
      if (qaliq <= ayar('anbar.azHedd', 0)) hadise.emit('hisse:azaldi', { kod: hisse.kod, ad: hisse.ad, qaliq });
    }
  }

  function azalanlar() {
    return baza.hamisi('SELECT * FROM hisse WHERE qaliq - rezerv <= ? ORDER BY qaliq - rezerv, ad', ayar('anbar.azHedd', 0));
  }

  // Sayım üçün siyahı: Excel-də açılır, düzəldilib geri yüklənir
  function csvIxrac() {
    const setirler = baza.hamisi('SELECT * FROM hisse ORDER BY kod')
      .map((h) => [h.kod, h.ad, h.qaliq, formatla(h.alis, { isare: false })].join(';'));
    return ['kod;ad;qaliq;alis', ...setirler].join('\r\n');
  }

  function csvIdxal(metn) {
    const [, ...setirler] = metn.split(/\r?\n/).filter(Boolean);
    const atilan = [];
    let yazilan = 0;
    for (const setir of setirler) {
      const [kod, ad, qaliq, alis] = setir.split(';');
      const qepik = Math.round(Number(alis?.replaceAll(' ', '').replace(',', '.')) * 100);
      if (!kod || !ad || Number.isNaN(qepik) || Number.isNaN(Number(qaliq))) {
        atilan.push(setir);
        continue;
      }
      hisseYaz({ kod, ad, qaliq: Number(qaliq), alis: qepik });
      yazilan += 1;
    }
    return { yazilan, atilan };
  }

  hadise.on('sifaris:hazir', serfEt);
  hadise.on('sifaris:legv', rezervBurax);

  return { tap, bos, hisseYaz, medaxil, rezervEt, azalanlar, csvIxrac, csvIdxal };
}
