import { EventEmitter } from 'node:events';
import { join } from 'node:path';
import { anbarQur } from './anbar.js';
import { Axtaris } from './axtaris.js';
import { Baza } from './baza/baza.js';
import { FakturaXidmeti } from './faktura.js';
import { MusteriXidmeti } from './musteri.js';
import { novbeQur } from './novbe.js';
import { SifarisXidmeti } from './sifaris.js';
import { xatirlatmaQur } from './xatirlatma.js';

// Proqramın hissələrini bir yerə yığır; server və əmr sətri bunu işlədir
export function appQur({ qovluq, bazaYolu = join(qovluq, 'servis.db'), saat = () => new Date(), kanal }) {
  const hadise = new EventEmitter();
  const baza = new Baza(bazaYolu);
  const fakturaQovlugu = join(qovluq, 'faktura');

  // Müştəri tərəfi
  const musteriler = new MusteriXidmeti({ baza, hadise, saat });
  const faktura = new FakturaXidmeti({ baza, hadise, musteriler, saat, qovluq: fakturaQovlugu });
  const xatirlatma = xatirlatmaQur({ baza, hadise, musteriler, saat, kanal });
  const axtaris = new Axtaris({ baza, hadise });

  // Sex tərəfi
  const anbar = anbarQur({ baza, hadise });
  const novbe = novbeQur({ fayl: join(qovluq, 'novbe.json') });
  const sifarisler = new SifarisXidmeti({ baza, hadise, musteriler, anbar, novbe, saat });

  hadise.on('sifaris:hazir', ({ usta }) => novbe.burax(usta));
  hadise.on('sifaris:legv', ({ usta }) => novbe.burax(usta));

  return {
    baza, hadise, saat, fakturaQovlugu,
    musteriler, novbe, anbar, faktura, xatirlatma, sifarisler, axtaris,
    bagla: () => baza.bagla(),
  };
}
