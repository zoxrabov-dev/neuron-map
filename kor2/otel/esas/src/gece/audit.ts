import { emeliyyat } from '../baza/baglanti.ts';
import type { Qepik } from '../ortaq/pul.ts';
import { gunEkle, type Gun } from '../ortaq/tarix.ts';
import type { Otel } from '../qur.ts';
import { gunHesabati, type GunHesabati } from './hesabat.ts';

type Addim = (otel: Otel, gun: Gun) => void;

function gelmeyenler({ anbar, bronlar }: Otel, gun: Gun): void {
  for (const bron of anbar.gelenler(gun)) bronlar.gelmedi(bron);
}

function otaqHaqqi({ baza, anbar, tarif, folio }: Otel, gun: Gun): void {
  const gece = baza.prepare('SELECT qiymet FROM bron_gece WHERE bron_id = ? AND gun = ?');
  for (const bron of anbar.icerideOlanlar()) {
    const setir = gece.get(bron.id, gun) as { qiymet: Qepik } | undefined;
    // Çıxış günü keçib, amma qonaq qalırsa — günün adi qiyməti.
    folio.setirYaz(bron.id, gun, 'otaq', setir?.qiymet ?? tarif.geceQiymeti(bron.nov, gun));
  }
}

function turizmRusumu({ anbar, ayar, folio }: Otel, gun: Gun): void {
  for (const bron of anbar.icerideOlanlar()) {
    folio.setirYaz(bron.id, gun, 'rusum', bron.nefer * ayar.vergi.turizmRusumu);
  }
}

const ADDIMLAR: Addim[] = [gelmeyenler, otaqHaqqi, turizmRusumu];

// Günü bağlayır. Keçmiş gün üçün təkrar işlədiləndə yalnız çatmayanı yazır.
export function geceAuditi(otel: Otel, gun: Gun = otel.anbar.isGunu()): GunHesabati {
  const { baza, anbar, hadiseler } = otel;
  for (const addim of ADDIMLAR) emeliyyat(baza, () => addim(otel, gun));

  const hesabat = gunHesabati(baza, gun);
  baza
    .prepare('INSERT INTO gun_hesabati (gun, melumat) VALUES (?, ?) ON CONFLICT (gun) DO UPDATE SET melumat = excluded.melumat')
    .run(gun, JSON.stringify(hesabat));

  if (gun === anbar.isGunu()) {
    emeliyyat(baza, () => {
      anbar.isGunuQoy(gunEkle(gun, 1));
      hadiseler.yay('gun.baglandi', { gun });
    });
  }
  return hesabat;
}
