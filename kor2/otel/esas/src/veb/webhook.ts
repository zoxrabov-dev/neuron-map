import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Bron } from '../baza/anbar.ts';
import type { Abune } from '../ortaq/ayar.ts';
import type { Otel } from '../qur.ts';

export function imzala(govde: string, acar: string): string {
  return createHmac('sha256', acar).update(govde).digest('hex');
}

export function imzaDuz(govde: string, imza: string | undefined, acar: string): boolean {
  const gozlenen = Buffer.from(imzala(govde, acar));
  const gelen = Buffer.from(imza ?? '');
  return gelen.length === gozlenen.length && timingSafeEqual(gelen, gozlenen);
}

// Kənar sistemlərə bildiriş: kim hansı hadisəni istəyir, ayarda yazılıb.
export function webhookQur({ ayar, saat, hadiseler, novbe, kuryer }: Otel): void {
  const { abuneler } = ayar.webhook;

  function bildir(abune: Abune, hadise: string, bron: Bron): void {
    // Öz göndərdiyi bronu ona qaytarmırıq, yoxsa ikinci dəfə yazır.
    if (hadise === 'bron.yaradildi' && bron.menbe === abune.ad) return;
    const { kod, nov, giris, cixis, hal, otaq_nomre: otaq } = bron;
    const govde = JSON.stringify({ hadise, vaxt: saat.indi(), bron: { kod, nov, giris, cixis, hal, otaq } });
    novbe.qoy('webhook-gonder', { abune: abune.ad, govde });
  }

  async function gonder({ abune: ad, govde }: { abune: string; govde: string }): Promise<void> {
    const abune = abuneler.find((a) => a.ad === ad);
    if (!abune) throw new Error(`abunə silinib: ${ad}`);
    await kuryer.http(abune.unvan, govde, {
      'content-type': 'application/json',
      'x-imza': imzala(govde, abune.acar),
    });
  }

  for (const abune of abuneler) {
    for (const hadise of abune.hadiseler) {
      hadiseler.dinle(hadise, ({ bron }) => bildir(abune, hadise, bron));
    }
  }
  novbe.tanit('webhook-gonder', gonder);
}
