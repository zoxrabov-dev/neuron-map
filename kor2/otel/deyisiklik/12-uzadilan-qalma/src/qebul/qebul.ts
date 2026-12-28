import type { Bron } from '../baza/anbar.ts';
import { emeliyyat } from '../baza/baglanti.ts';
import { oteldedir } from '../bron/bronlar.ts';
import { faiz, type Qepik } from '../ortaq/pul.ts';
import { saatHissesi } from '../ortaq/tarix.ts';
import { yoxla } from '../ortaq/xeta.ts';
import type { Otel } from '../qur.ts';

export type CixisNeticesi = { bron: Bron; faktura: number; geri: Qepik };

export function girisEt(otel: Otel, kod: string, istenen?: string): Bron {
  const { baza, anbar, bosluq, hadiseler } = otel;
  const evvelki = anbar.bronTap(kod);
  yoxla(evvelki.hal === 'tesdiq', 'hal_uygun_deyil', { hal: evvelki.hal });
  yoxla(evvelki.giris === anbar.isGunu(), 'gun_uygun_deyil', { giris: evvelki.giris });

  return emeliyyat(baza, () => {
    const otaq = bosluq.girisOtagi(evvelki.nov, istenen);
    baza.prepare('UPDATE bron SET otaq_nomre = ? WHERE id = ?').run(otaq, evvelki.id);
    const bron = anbar.halQoy(evvelki.id, 'iceride');
    hadiseler.yay('qonaq.girdi', { bron });
    return bron;
  });
}

export function cixisEt(otel: Otel, kod: string): CixisNeticesi {
  const { baza, anbar, folio, odenis, faktura, hadiseler } = otel;
  const evvelki = anbar.bronTap(kod);
  yoxla(oteldedir(evvelki), 'hal_uygun_deyil', { hal: evvelki.hal });

  return emeliyyat(baza, () => {
    gecCixisHaqqi(otel, evvelki);
    hadiseler.yay('qonaq.cixir', { bron: evvelki });

    // Əvvəlcədən ödəyib tez gedən qonağa qalan pul qaytarılır.
    const geri = Math.max(0, -folio.qaliq(evvelki.id));
    if (geri > 0) odenis.qaytar(evvelki.id, geri);

    const bron = anbar.halQoy(evvelki.id, 'cixib');
    hadiseler.yay('qonaq.cixdi', { bron });
    return { bron, faktura: faktura.tap(bron.id)?.nomre ?? 0, geri };
  });
}

function gecCixisHaqqi({ baza, anbar, ayar, folio, saat }: Otel, bron: Bron): void {
  const bugun = anbar.isGunu();
  if (bugun < bron.cixis || saatHissesi(saat.indi()) <= ayar.gun.cixisSaati) return;
  const sonGece = baza
    .prepare('SELECT qiymet FROM bron_gece WHERE bron_id = ? ORDER BY gun DESC LIMIT 1')
    .get(bron.id) as { qiymet: Qepik };
  folio.setirYaz(bron.id, bugun, 'gec_cixis', faiz(sonGece.qiymet, ayar.gun.gecCixisFaizi));
}
