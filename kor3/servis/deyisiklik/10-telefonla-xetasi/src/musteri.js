import { ayar } from './ayar.js';
import { nomreDuzelt, telefonDuzelt } from './ortaq/metn.js';
import { vaxtYaz } from './ortaq/tarix.js';
import { tapilmadi, yanlis } from './ortaq/xeta.js';

export class MusteriXidmeti {
  constructor({ baza, hadise, saat }) {
    this.baza = baza;
    this.hadise = hadise;
    this.saat = saat;
  }

  qeydiyyat({ ad, telefon, dil = 'az', qeyd = '' }) {
    if (!ad?.trim()) throw yanlis('ad');
    const duz = telefonDuzelt(telefon);
    if (!duz) throw yanlis('telefon');
    const movcud = this.baza.biri('SELECT * FROM musteri WHERE telefon = ?', duz);
    if (movcud) return movcud;
    const id = this.baza.elave('musteri', {
      ad: ad.trim(), telefon: duz, dil, qeyd, yaradilib: vaxtYaz(this.saat()),
    });
    this.hadise.emit('musteri:deyisdi', { id });
    return this.tap(id);
  }

  tap(id) {
    const musteri = this.baza.biri('SELECT * FROM musteri WHERE id = ?', id);
    if (!musteri) throw tapilmadi('musteri', id);
    return musteri;
  }

  telefonla(telefon) {
    const musteri = this.baza.biri('SELECT * FROM musteri WHERE telefon = ?', telefonDuzelt(telefon));
    if (!musteri) throw tapilmadi('musteri', telefon);
    return musteri;
  }

  masinElave(musteriId, { nomre, marka, model = '', km = 0 }) {
    const duz = nomreDuzelt(nomre);
    if (!duz) throw yanlis('nomre');
    if (!marka?.trim()) throw yanlis('marka');
    const id = this.baza.elave('masin', {
      musteri_id: musteriId, nomre: duz, marka: marka.trim(), model, son_km: km, yag_km: km,
    });
    this.hadise.emit('musteri:deyisdi', { id: musteriId });
    return this.masin(id);
  }

  masin(id) {
    const masin = this.baza.biri('SELECT * FROM masin WHERE id = ?', id);
    if (!masin) throw tapilmadi('masin', id);
    return masin;
  }

  masinNomre(nomre) {
    return this.baza.biri('SELECT * FROM masin WHERE nomre = ?', nomreDuzelt(nomre)) ?? null;
  }

  // Verilmiş sifarişi həddi keçən müştəri işdən güzəşt alır
  guzestFaizi(id) {
    const { say } = this.baza.biri(
      `SELECT COUNT(*) AS say FROM sifaris s JOIN masin m ON m.id = s.masin_id
       WHERE m.musteri_id = ? AND s.merhele = 'verildi'`, id);
    return say >= ayar('qiymet.daimiSay', 3) ? ayar('qiymet.daimiGuzest', 0) : 0;
  }

  kart(id) {
    const musteri = this.tap(id);
    const masinlar = this.baza.hamisi('SELECT * FROM masin WHERE musteri_id = ? ORDER BY nomre', id);
    const tarixce = this.baza.hamisi(
      `SELECT s.id, s.acilib, s.merhele, s.sikayet, m.nomre, f.nomre AS faktura, f.cem
       FROM sifaris s JOIN masin m ON m.id = s.masin_id LEFT JOIN faktura f ON f.sifaris_id = s.id
       WHERE m.musteri_id = ? ORDER BY s.acilib DESC, s.id DESC`, id);
    return { ...musteri, masinlar, tarixce, guzest: this.guzestFaizi(id) };
  }
}
