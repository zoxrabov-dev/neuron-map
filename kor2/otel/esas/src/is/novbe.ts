import type { Baza } from '../baza/baglanti.ts';
import type { IsAyari } from '../ortaq/ayar.ts';
import { deqiqeEkle, gunEkle, gunHissesi, type Saat, type Vaxt } from '../ortaq/tarix.ts';

type Isci = (veri: any) => unknown;
type IsSetri = { id: number; ad: string; veri: string; vaxt: Vaxt; cehd: number; hal: string; xeta: string | null };

// Arxa planda görülən işlər. Bazada qalır: proqram sönsə də itmir.
export class IsNovbesi {
  #baza: Baza;
  #saat: Saat;
  #ayarlar: Record<string, IsAyari>;
  #isciler = new Map<string, Isci>();

  constructor(baza: Baza, saat: Saat, ayarlar: Record<string, IsAyari>) {
    this.#baza = baza;
    this.#saat = saat;
    this.#ayarlar = ayarlar;
  }

  tanit(ad: string, isci: Isci): void {
    this.#isciler.set(ad, isci);
  }

  qoy(ad: string, veri: object, vaxt: Vaxt = this.#saat.indi()): number {
    const { lastInsertRowid } = this.#baza
      .prepare('INSERT INTO is_novbesi (ad, veri, vaxt) VALUES (?, ?, ?)')
      .run(ad, JSON.stringify(veri), vaxt);
    return Number(lastInsertRowid);
  }

  gozleyenler(): IsSetri[] {
    return this.#baza.prepare("SELECT * FROM is_novbesi WHERE hal = 'gozleyir' ORDER BY vaxt, id").all() as IsSetri[];
  }

  // Vaxtı çatan işləri sıra ilə görür.
  async isle(): Promise<{ bitdi: number; alinmadi: number }> {
    const say = { bitdi: 0, alinmadi: 0 };
    const indi = this.#saat.indi();
    for (const is of this.gozleyenler()) {
      if (is.vaxt > indi) break;
      try {
        const isci = this.#isciler.get(is.ad);
        if (!isci) throw new Error(`tanınmayan iş: ${is.ad}`);
        await isci(JSON.parse(is.veri));
        this.#baza.prepare("UPDATE is_novbesi SET hal = 'bitdi' WHERE id = ?").run(is.id);
        say.bitdi++;
      } catch (xeta) {
        this.#alinmadi(is, xeta);
        say.alinmadi++;
      }
    }
    return say;
  }

  // Hər uğursuz cəhddən sonra fasilə iki dəfə uzanır.
  #alinmadi(is: IsSetri, xeta: unknown): void {
    const { cehd, fasile } = this.#ayarlar[is.ad] ?? this.#ayarlar.varsayilan;
    const say = is.cehd + 1;
    const novbeti = deqiqeEkle(this.#saat.indi(), fasile * 2 ** (say - 1));
    this.#baza
      .prepare('UPDATE is_novbesi SET cehd = ?, hal = ?, vaxt = ?, xeta = ? WHERE id = ?')
      .run(say, say >= cehd ? 'dayandi' : 'gozleyir', novbeti, String(xeta), is.id);
  }
}

// Hər gün eyni saatda işləyən əmrlər.
export class Cedvel {
  #setirler: { saat: string; emr: string }[];
  #icra: (emr: string) => unknown;
  #saat: Saat;
  #son: Vaxt;

  constructor(setirler: { saat: string; emr: string }[], saat: Saat, icra: (emr: string) => unknown) {
    this.#setirler = [...setirler].sort((a, b) => a.saat.localeCompare(b.saat));
    this.#icra = icra;
    this.#saat = saat;
    this.#son = saat.indi();
  }

  // Son baxışdan bəri vaxtı çatanlar; proqram bir müddət sönülü qalsa da ötürülmür.
  async yoxla(): Promise<string[]> {
    const indi = this.#saat.indi();
    const catan: string[] = [];
    for (let gun = gunHissesi(this.#son); gun <= gunHissesi(indi); gun = gunEkle(gun, 1)) {
      for (const { saat, emr } of this.#setirler) {
        const vaxt = `${gun}T${saat}`;
        if (vaxt > this.#son && vaxt <= indi) catan.push(emr);
      }
    }
    this.#son = indi;

    for (const emr of catan) {
      try {
        await this.#icra(emr);
      } catch (xeta) {
        console.error(`cədvəl, «${emr}»:`, xeta);
      }
    }
    return catan;
  }
}
