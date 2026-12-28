import { join } from 'node:path';
import { ayar } from './ayar.js';
import { t } from './dil.js';
import { metnYaz, siyahi } from './ortaq/fayl.js';
import { telefonGoster } from './ortaq/metn.js';
import { vaxtYaz } from './ortaq/tarix.js';
import { tapilmadi } from './ortaq/xeta.js';
import { hesabla } from './qiymet.js';
import { sablonla } from './sablon.js';
import { zemanetMuddeti } from './zemanet.js';

export class FakturaXidmeti {
  constructor({ baza, hadise, musteriler, saat, qovluq }) {
    this.baza = baza;
    this.hadise = hadise;
    this.musteriler = musteriler;
    this.saat = saat;
    this.qovluq = qovluq;
    hadise.on('sifaris:hazir', ({ id }) => this.yarat(id));
  }

  #setirler(sifarisId) {
    return {
      isler: this.baza.hamisi(
        'SELECT ad, deqiqe, qiymet FROM is_setri WHERE sifaris_id = ? ORDER BY id', sifarisId),
      hisseler: this.baza.hamisi(
        `SELECT h.ad, x.say, x.qiymet FROM hisse_setri x JOIN hisse h ON h.kod = x.kod
         WHERE x.sifaris_id = ? ORDER BY x.id`, sifarisId),
    };
  }

  #sifaris(id) {
    return this.baza.biri(
      `SELECT s.id, s.usta, s.gelis_km, m.nomre, m.marka, m.model, m.musteri_id
       FROM sifaris s JOIN masin m ON m.id = s.masin_id WHERE s.id = ?`, id);
  }

  // Baza yenidən qurulsa da nömrə təkrar olmasın deyə son nömrə arxivdən götürülür
  nomreVer() {
    const il = String(this.saat().getFullYear());
    const sonuncu = siyahi(this.qovluq, new RegExp(`^faktura-${il}-\\d{4}\\.html$`)).at(-1);
    const sira = sonuncu ? Number(sonuncu.slice(13, 17)) + 1 : 1;
    return `${il}-${String(sira).padStart(4, '0')}`;
  }

  faylYolu(nomre) {
    return join(this.qovluq, `faktura-${nomre}.html`);
  }

  // Maşın təmirə qaytarılıb yenidən hazır olanda həmin faktura təzələnir
  yarat(sifarisId) {
    const sifaris = this.#sifaris(sifarisId);
    const evvelki = this.baza.biri('SELECT nomre FROM faktura WHERE sifaris_id = ?', sifarisId);
    const nomre = evvelki?.nomre ?? this.nomreVer();
    const guzestFaizi = this.musteriler.guzestFaizi(sifaris.musteri_id);
    const { guzest, edv, cem } = hesabla({ ...this.#setirler(sifarisId), guzestFaizi });
    const tarix = vaxtYaz(this.saat());
    const { bitir, km } = zemanetMuddeti(tarix, sifaris.gelis_km);
    this.baza.icra('DELETE FROM faktura WHERE sifaris_id = ?', sifarisId);
    this.baza.elave('faktura', {
      nomre, sifaris_id: sifarisId, tarix, guzest, edv, cem, zemanet_bitir: bitir, zemanet_km: km,
    });
    metnYaz(this.faylYolu(nomre), this.html(nomre));
    this.hadise.emit('faktura:yarandi', { nomre, sifarisId, cem });
    return this.tap(nomre);
  }

  tap(nomre) {
    const faktura = this.baza.biri('SELECT * FROM faktura WHERE nomre = ?', nomre);
    if (!faktura) throw tapilmadi('faktura', nomre);
    return faktura;
  }

  sifarisle(sifarisId) {
    return this.baza.biri('SELECT * FROM faktura WHERE sifaris_id = ?', sifarisId) ?? null;
  }

  melumat(nomre) {
    const faktura = this.tap(nomre);
    const sifaris = this.#sifaris(faktura.sifaris_id);
    const musteri = this.musteriler.tap(sifaris.musteri_id);
    const { isler, hisseler } = this.#setirler(faktura.sifaris_id);
    return {
      basliq: t(musteri.dil, 'faktura.basliq', { nomre }),
      servis: ayar('servis'),
      tarix: faktura.tarix,
      usta: sifaris.usta,
      musteri: { ad: musteri.ad, telefon: telefonGoster(musteri.telefon) },
      masin: { nomre: sifaris.nomre, ad: `${sifaris.marka} ${sifaris.model}`.trim(), km: sifaris.gelis_km },
      isler: isler.map((i) => ({ ...i, pulsuz: i.qiymet === 0 })),
      hisseler: hisseler.map((h) => ({ ...h, cem: h.qiymet * h.say })),
      guzest: faktura.guzest,
      edv: faktura.edv,
      yekun: faktura.cem,
      zemanet: t(musteri.dil, 'faktura.zemanet', {
        ay: ayar('zemanet.ay', 6), km: ayar('zemanet.km', 10000),
      }),
    };
  }

  html(nomre) {
    return sablonla('faktura', this.melumat(nomre));
  }

  // Kassa printeri üçün qısa variant
  cek(nomre) {
    return sablonla('cek', this.melumat(nomre));
  }
}
