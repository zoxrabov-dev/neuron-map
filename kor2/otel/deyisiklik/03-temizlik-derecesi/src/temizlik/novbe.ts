import { emeliyyat } from '../baza/baglanti.ts';
import { yoxla } from '../ortaq/xeta.ts';
import type { Otel } from '../qur.ts';

export type TemizlikIsi = {
  id: number;
  otaq_nomre: string;
  sebeb: string;
  oncelik: number;
  hal: 'gozleyir' | 'gedir' | 'bitdi';
  xadime: string | null;
  yaradildi: string;
  bitdi: string | null;
};

// Xadimələrin cədvəlindəki kimi: 1 — ən təcili.
const ONCELIK: Record<string, number> = { tecili: 1, cixis: 2, gundelik: 3 };

export class TemizlikNovbesi {
  #otel: Otel;

  constructor(otel: Otel) {
    this.#otel = otel;
    otel.hadiseler.dinle('qonaq.cixdi', ({ bron }) => this.otaqBosaldi(bron.otaq_nomre));
    otel.hadiseler.dinle('gun.baglandi', () => this.gundelikIsler());
  }

  otaqBosaldi(otaq: string): void {
    this.#otaqHali(otaq, 'cirkli');
    this.elaveEt(otaq, 'cixis');
  }

  // Qalan qonaqların otağı hər səhər yığışdırılır.
  gundelikIsler(): void {
    for (const bron of this.#otel.anbar.icerideOlanlar()) this.elaveEt(bron.otaq_nomre!, 'gundelik');
  }

  // Otaq onsuz da növbədədirsə, ikinci iş açılmır, yalnız təcililiyi artır.
  elaveEt(otaq: string, sebeb: string): number {
    const { baza, saat } = this.#otel;
    const oncelik = ONCELIK[sebeb];
    const evvelki = baza
      .prepare("SELECT id, oncelik FROM temizlik WHERE otaq_nomre = ? AND hal = 'gozleyir'")
      .get(otaq) as { id: number; oncelik: number } | undefined;
    if (evvelki) {
      if (oncelik < evvelki.oncelik) {
        baza.prepare('UPDATE temizlik SET oncelik = ?, sebeb = ? WHERE id = ?').run(oncelik, sebeb, evvelki.id);
      }
      return evvelki.id;
    }
    const { lastInsertRowid } = baza
      .prepare('INSERT INTO temizlik (otaq_nomre, sebeb, oncelik, yaradildi) VALUES (?, ?, ?, ?)')
      .run(otaq, sebeb, oncelik, saat.indi());
    return Number(lastInsertRowid);
  }

  siyahi(): TemizlikIsi[] {
    return this.#otel.baza
      .prepare("SELECT * FROM temizlik WHERE hal = 'gozleyir' ORDER BY oncelik DESC, id")
      .all() as TemizlikIsi[];
  }

  // Xadimə növbədəki birinci otağı götürür.
  gotur(xadime: string): TemizlikIsi | null {
    const { baza } = this.#otel;
    const [is] = this.siyahi();
    if (!is) return null;
    return emeliyyat(baza, () => {
      baza.prepare("UPDATE temizlik SET hal = 'gedir', xadime = ? WHERE id = ?").run(xadime, is.id);
      if (is.sebeb !== 'gundelik') this.#otaqHali(is.otaq_nomre, 'temizlenir');
      return this.#tap(is.id);
    });
  }

  bitir(id: number): TemizlikIsi {
    const { baza, saat, hadiseler } = this.#otel;
    const is = this.#tap(id);
    yoxla(is?.hal === 'gedir', 'hal_uygun_deyil', { hal: is?.hal });
    return emeliyyat(baza, () => {
      baza.prepare("UPDATE temizlik SET hal = 'bitdi', bitdi = ? WHERE id = ?").run(saat.indi(), id);
      this.#otaqHali(is.otaq_nomre, 'temiz');
      hadiseler.yay('otaq.hazirdir', { otaq: is.otaq_nomre });
      return this.#tap(id);
    });
  }

  #tap(id: number): TemizlikIsi {
    return this.#otel.baza.prepare('SELECT * FROM temizlik WHERE id = ?').get(id) as TemizlikIsi;
  }

  #otaqHali(otaq: string, hal: string): void {
    this.#otel.baza.prepare('UPDATE otaq SET hal = ? WHERE nomre = ?').run(hal, otaq);
  }
}
