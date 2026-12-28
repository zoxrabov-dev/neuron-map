import { kodTemizle } from '../bron/kod.ts';
import { smsEmri } from '../emr/emrler.ts';
import { pulYaz } from '../ortaq/pul.ts';
import { tarixYaz, type Dil } from '../ortaq/tarix.ts';
import { yoxla } from '../ortaq/xeta.ts';
import type { Otel } from '../qur.ts';
import { Marsrut, type Cavab, type Kontekst } from './marsrut.ts';
import { imzaDuz } from './webhook.ts';

export const YOLLAR = {
  qiymetler: '/qiymetler',
  bron: '/bron',
  qonaq: '/qonaq/:kod',
  faktura: '/qonaq/:kod/faktura',
  resepsion: '/resepsion/gun',
  bank: '/webhook/odenis',
  kanal: '/webhook/kanal',
  sms: '/webhook/sms',
};

const KANAL = 'kanal-meneceri';

// Kanal menecerinin otaq kodları.
const KANAL_NOVLERI: Record<string, string> = { STD: 'standart', DLX: 'deluks', FAM: 'aile' };

function imzaliOxu({ govde, basliqlar }: Kontekst, acar: string): any {
  yoxla(imzaDuz(govde, basliqlar['x-imza'], acar), 'imza_yanlis');
  return JSON.parse(govde);
}

export function unvanlariQur(otel: Otel): Marsrut {
  const { ayar, anbar, bronlar, folio, odenis, faktura, lugat, saat, tarif } = otel;

  function qiymetler({ sual }: Kontekst): Cavab {
    const dil = (sual.get('dil') ?? 'az') as Dil;
    return { status: 200, govde: tarif.qiymetCedveli(dil, sual.get('gun') ?? saat.bugun()) };
  }

  // Saytdan bron: birinci gecə ödənənə qədər gözləyir.
  function saytdanBron({ govde }: Kontekst): Cavab {
    const { ad, telefon, eposta, dil, nov, giris, cixis, nefer } = JSON.parse(govde);
    const bron = bronlar.yarat({
      ad, telefon, eposta, dil, nov, giris, cixis, nefer, menbe: 'sayt', ilkinOdenis: true,
    });
    return { status: 201, govde: { kod: bron.kod, hal: bron.hal, odenis: odenis.link(bron, bron.yekun) } };
  }

  function qonaqSehifesi({ deyisen }: Kontekst): Cavab {
    const bron = anbar.bronTap(kodTemizle(deyisen.kod));
    const { dil } = bron;
    const qalan = bron.yekun - folio.odenilib(bron.id);
    return {
      status: 200,
      govde: {
        kod: bron.kod,
        ad: bron.ad,
        giris: tarixYaz(bron.giris, dil),
        cixis: tarixYaz(bron.cixis, dil),
        hal: lugat.tap(dil, `hal.${bron.hal}`),
        hesab: pulYaz(folio.qaliq(bron.id), dil),
        odenis: ['gozleyir', 'tesdiq'].includes(bron.hal) && qalan > 0 ? odenis.link(bron, qalan) : null,
      },
    };
  }

  function fakturaSehifesi({ deyisen }: Kontekst): Cavab {
    return { status: 200, govde: faktura.oxu(anbar.bronTap(kodTemizle(deyisen.kod))) };
  }

  // Resepsionun səhər siyahısı.
  function resepsionGunu({ sual }: Kontekst): Cavab {
    const gun = sual.get('gun') ?? anbar.isGunu();
    const gelenler = anbar.gelenler(gun).map((b) => ({ kod: b.kod, ad: b.ad, nov: b.nov, nefer: b.nefer }));
    const gedenler = anbar.gedenler(gun).map((b) => ({ kod: b.kod, ad: b.ad, otaq: b.otaq_nomre }));
    return { status: 200, govde: { gun, gelenler, gedenler } };
  }

  function bankdan(kontekst: Kontekst): Cavab {
    const { tekrar } = odenis.bankdan(imzaliOxu(kontekst, ayar.bank.acar));
    return { status: 200, govde: { qebul: true, tekrar } };
  }

  function kanaldan(kontekst: Kontekst): Cavab {
    const abune = ayar.webhook.abuneler.find((a) => a.ad === KANAL);
    const { emeliyyat, kod, platforma, qonaq, otaq, giris, cixis, nefer } = imzaliOxu(kontekst, abune?.acar ?? '');
    if (emeliyyat === 'legv') {
      const { bron } = bronlar.legvEt(kod);
      return { status: 200, govde: { kod: bron.kod, hal: bron.hal } };
    }
    // Rəhbər bronun hansı saytdan (booking.com, expedia) gəldiyini görmək istəyir.
    const menbe = platforma ?? KANAL;
    const bron = bronlar.yarat({ ...qonaq, nov: KANAL_NOVLERI[otaq], giris, cixis, nefer, menbe });
    return { status: 201, govde: { kod: bron.kod } };
  }

  function smsden({ govde }: Kontekst): Cavab {
    const { kimden, metn } = JSON.parse(govde);
    return { status: 200, govde: { cavab: smsEmri(otel, kimden, metn) } };
  }

  return new Marsrut(lugat)
    .elave('GET', YOLLAR.qiymetler, qiymetler)
    .elave('POST', YOLLAR.bron, saytdanBron)
    .elave('GET', YOLLAR.qonaq, qonaqSehifesi)
    .elave('GET', YOLLAR.faktura, fakturaSehifesi)
    .elave('GET', YOLLAR.resepsion, resepsionGunu)
    .elave('POST', YOLLAR.bank, bankdan)
    .elave('POST', YOLLAR.kanal, kanaldan)
    .elave('POST', YOLLAR.sms, smsden);
}
