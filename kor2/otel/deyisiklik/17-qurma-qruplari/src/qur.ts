import { anbarQur, type Anbar } from './baza/anbar.ts';
import { bazaAc, type Baza } from './baza/baglanti.ts';
import { BronXidmeti } from './bron/bronlar.ts';
import { icra } from './emr/emrler.ts';
import { FakturaXidmeti } from './hesab/faktura.ts';
import { folioQur, type Folio } from './hesab/folio.ts';
import { OdenisXidmeti } from './hesab/odenis.ts';
import { Cedvel, IsNovbesi } from './is/novbe.ts';
import { esilKuryer, type Kuryer } from './mesaj/kanallar.ts';
import { mesajlariQur, type Mesajlar } from './mesaj/mesajlar.ts';
import { ayarYukle, jsonOxu, type Ayar } from './ortaq/ayar.ts';
import { Hadiseler } from './ortaq/hadise.ts';
import { Lugat } from './ortaq/metn.ts';
import { Saat } from './ortaq/tarix.ts';
import { bosluqQur, type Bosluq } from './otaq/bosluq.ts';
import { tarifTeqvimi, type Tarif, type TarifCedveli } from './otaq/tarif.ts';
import { TemizlikNovbesi } from './temizlik/novbe.ts';
import type { Marsrut } from './veb/marsrut.ts';
import { unvanlariQur } from './veb/unvanlar.ts';
import { webhookQur } from './veb/webhook.ts';

export type Otel = {
  ayar: Ayar;
  baza: Baza;
  saat: Saat;
  kuryer: Kuryer;
  lugat: Lugat;
  hadiseler: Hadiseler;
  anbar: Anbar;
  tarif: Tarif;
  bosluq: Bosluq;
  novbe: IsNovbesi;
  folio: Folio;
  odenis: OdenisXidmeti;
  bronlar: BronXidmeti;
  faktura: FakturaXidmeti;
  temizlik: TemizlikNovbesi;
  mesajlar: Mesajlar;
  cedvel: Cedvel;
  marsrut: Marsrut;
};

export type Secim = { baza?: string; saat?: Saat; kuryer?: Kuryer; ayar?: object };

export function qur(secim: Secim = {}): Otel {
  const ayar = ayarYukle(secim.ayar);
  const tarifler = jsonOxu<TarifCedveli>('ayar', 'tarif.json');
  const saat = secim.saat ?? new Saat();
  const baza = bazaAc(secim.baza ?? ':memory:', tarifler.otaqlar);
  const otel = {
    ayar,
    baza,
    saat,
    kuryer: secim.kuryer ?? esilKuryer(ayar),
    lugat: new Lugat(),
    hadiseler: new Hadiseler(),
    anbar: anbarQur(baza),
    novbe: new IsNovbesi(baza, saat, ayar.isler),
  } as Otel;

  if (!baza.prepare("SELECT 1 FROM veziyyet WHERE acar = 'is_gunu'").get()) otel.anbar.isGunuQoy(saat.bugun());

  // Satış
  otel.tarif = tarifTeqvimi(baza, tarifler);
  otel.bosluq = bosluqQur(baza, otel.anbar);
  otel.folio = folioQur(otel);
  otel.odenis = new OdenisXidmeti(otel);
  otel.bronlar = new BronXidmeti(otel);

  // Kənarla əlaqə
  otel.mesajlar = mesajlariQur(otel);
  webhookQur(otel);

  // Arxa ofis
  otel.faktura = new FakturaXidmeti(otel);
  otel.temizlik = new TemizlikNovbesi(otel);
  otel.hadiseler.dinle('*', (veri, ad) => jurnalaYaz(otel, ad, veri.bron?.id));

  // Giriş nöqtələri
  otel.cedvel = new Cedvel(ayar.cedvel, saat, (emr) => icra(otel, emr));
  otel.marsrut = unvanlariQur(otel);
  return otel;
}

// Baş verən hər hadisə iş günü ilə bazada qalır.
function jurnalaYaz({ baza, anbar, saat }: Otel, hadise: string, bronId: number | null = null): void {
  baza
    .prepare('INSERT INTO jurnal (gun, vaxt, hadise, bron_id) VALUES (?, ?, ?, ?)')
    .run(anbar.isGunu(), saat.indi(), hadise, bronId);
}
