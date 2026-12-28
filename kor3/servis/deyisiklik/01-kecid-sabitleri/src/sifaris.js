import { ayar } from './ayar.js';
import { ferqGun, vaxtYaz } from './ortaq/tarix.js';
import { ServisXetasi, tapilmadi, yanlis } from './ortaq/xeta.js';
import { hesabla, isQiymeti, satisQiymeti } from './qiymet.js';
import { zemanetTap } from './zemanet.js';

export const MERHELE = Object.freeze({
  QEBUL: 'qebul',
  DIAQNOZ: 'diaqnoz',
  GOZLEYIR: 'hisse_gozleyir',
  TEMIRDE: 'temirde',
  HAZIR: 'hazir',
  VERILDI: 'verildi',
  LEGV: 'legv',
});

const KECIDLER = {
  [MERHELE.QEBUL]: [MERHELE.DIAQNOZ, MERHELE.TEMIRDE, MERHELE.LEGV],
  [MERHELE.DIAQNOZ]: [MERHELE.GOZLEYIR, MERHELE.TEMIRDE, MERHELE.LEGV],
  [MERHELE.GOZLEYIR]: [MERHELE.TEMIRDE, MERHELE.LEGV],
  [MERHELE.TEMIRDE]: [MERHELE.HAZIR, MERHELE.LEGV],
  [MERHELE.HAZIR]: [MERHELE.TEMIRDE, MERHELE.VERILDI],
  [MERHELE.VERILDI]: [],
  [MERHELE.LEGV]: [],
};

const BAGLI = [MERHELE.VERILDI, MERHELE.LEGV];

export class SifarisXidmeti {
  constructor({ baza, hadise, musteriler, anbar, novbe, saat }) {
    this.baza = baza;
    this.hadise = hadise;
    this.musteriler = musteriler;
    this.anbar = anbar;
    this.novbe = novbe;
    this.saat = saat;
  }

  #setir(id) {
    const setir = this.baza.biri('SELECT * FROM sifaris WHERE id = ?', id);
    if (!setir) throw tapilmadi('sifaris', id);
    return setir;
  }

  // Hazır və ya bağlanmış sifarişə sətir yazılmır
  #isleyen(id) {
    const setir = this.#setir(id);
    if (setir.merhele === MERHELE.HAZIR || BAGLI.includes(setir.merhele)) {
      throw new ServisXetasi('KECID_OLMAZ', { indi: setir.merhele });
    }
    return setir;
  }

  qebul({ masinId, sikayet = '', novu = 'muherrik', km = 0 }) {
    const masin = this.musteriler.masin(masinId);
    const usta = this.novbe.ver(novu);
    const vaxt = vaxtYaz(this.saat());
    const id = this.baza.elave('sifaris', {
      masin_id: masin.id,
      usta: usta?.ad ?? null,
      novu,
      sikayet,
      gelis_km: km,
      acilib: vaxt,
      deyisib: vaxt,
    });
    if (km > masin.son_km) {
      this.baza.icra('UPDATE masin SET son_km = ? WHERE id = ?', km, masin.id);
    }
    this.hadise.emit('sifaris:qebul', { id, masinId: masin.id, usta: usta?.ad });
    return this.tap(id);
  }

  // Qapıdakı forma: müştəri və maşın tanışdırsa, yenisi açılmır
  tezQebul({ ad, telefon, dil, nomre, marka, model, sikayet, novu, km = 0 }) {
    return this.baza.emeliyyat(() => {
      const musteri = this.musteriler.telefonla(telefon)
        ?? this.musteriler.qeydiyyat({ ad, telefon, dil });
      const masin = this.musteriler.masinNomre(nomre)
        ?? this.musteriler.masinElave(musteri.id, { nomre, marka, model, km });
      return this.qebul({ masinId: masin.id, sikayet, novu, km });
    });
  }

  isElave(id, { ad, deqiqe }) {
    if (!ad?.trim()) throw yanlis('ad');
    if (!(deqiqe > 0)) throw yanlis('deqiqe');
    const sifaris = this.#isleyen(id);
    const zemanet = zemanetTap(this.baza, {
      masinId: sifaris.masin_id, is: ad.trim(), tarix: sifaris.acilib, km: sifaris.gelis_km,
    });
    const derece = sifaris.usta ? this.novbe.tap(sifaris.usta).derece : 1;
    this.baza.elave('is_setri', {
      sifaris_id: id, ad: ad.trim(), deqiqe, qiymet: zemanet ? 0 : isQiymeti(deqiqe, derece),
    });
    return this.tap(id);
  }

  hisseElave(id, { kod, say = 1 }) {
    this.#isleyen(id);
    this.baza.emeliyyat(() => this.anbar.rezervEt(id, kod, say));
    return this.tap(id);
  }

  merheleDeyis(id, yeni, { versiya } = {}) {
    const sifaris = this.#setir(id);
    if (versiya !== undefined && versiya !== sifaris.versiya) {
      throw new ServisXetasi('KOHNELIB', { id, versiya: sifaris.versiya });
    }
    if (!KECIDLER[sifaris.merhele].includes(yeni)) {
      throw new ServisXetasi('KECID_OLMAZ', { indi: sifaris.merhele, yeni });
    }
    const vaxt = vaxtYaz(this.saat());
    this.baza.emeliyyat(() => {
      this.baza.icra(
        'UPDATE sifaris SET merhele = ?, deyisib = ?, versiya = versiya + 1, baglanib = ? WHERE id = ?',
        yeni, vaxt, BAGLI.includes(yeni) ? vaxt : null, id);
      if (yeni === MERHELE.HAZIR && sifaris.novu === 'yag') {
        this.baza.icra('UPDATE masin SET yag_km = ? WHERE id = ?', sifaris.gelis_km, sifaris.masin_id);
      }
      this.hadise.emit(`sifaris:${yeni}`, { id, masinId: sifaris.masin_id, usta: sifaris.usta });
    });
    return this.tap(id);
  }

  tap(id) {
    const setir = this.#setir(id);
    const { musteri_id: musteriId } = this.musteriler.masin(setir.masin_id);
    const isler = this.baza.hamisi(
      'SELECT id, ad, deqiqe, qiymet FROM is_setri WHERE sifaris_id = ? ORDER BY id', id);
    const hisseler = this.baza.hamisi(
      `SELECT x.id, x.kod, h.ad, x.say, x.qiymet, h.alis
       FROM hisse_setri x JOIN hisse h ON h.kod = x.kod WHERE x.sifaris_id = ? ORDER BY x.id`, id)
      .map(({ alis, ...x }) => ({ ...x, qiymet: x.qiymet ?? satisQiymeti(alis) }));
    const guzestFaizi = this.musteriler.guzestFaizi(musteriId);
    return { ...setir, isler, hisseler, mebleg: hesabla({ isler, hisseler, guzestFaizi }).cem };
  }

  masininAcigi(masinId) {
    const setir = this.baza.biri(
      'SELECT id FROM sifaris WHERE masin_id = ? AND baglanib IS NULL ORDER BY id DESC', masinId);
    return setir ? this.tap(setir.id) : null;
  }

  lovhe() {
    const indi = vaxtYaz(this.saat());
    const hedd = ayar('lovhe.gecikmeGun', 3);
    return this.baza.hamisi(
      `SELECT s.id, s.merhele, s.usta, s.sikayet, s.acilib, s.versiya,
              m.nomre, m.marka, m.model, c.ad AS musteri
       FROM sifaris s JOIN masin m ON m.id = s.masin_id JOIN musteri c ON c.id = m.musteri_id
       WHERE s.baglanib IS NULL ORDER BY s.acilib, s.id`)
      .map((s) => {
        const gun = ferqGun(s.acilib, indi);
        return { ...s, gun, gecikir: gun >= hedd && s.merhele !== MERHELE.HAZIR };
      });
  }
}
