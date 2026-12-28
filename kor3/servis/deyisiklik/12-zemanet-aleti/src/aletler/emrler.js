import { t } from '../dil.js';
import { gunluk, ustaYuku } from '../hesabat.js';
import { formatla } from '../ortaq/pul.js';
import { goster, gunYaz } from '../ortaq/tarix.js';
import { telefonGoster } from '../ortaq/metn.js';
import { tapilmadi } from '../ortaq/xeta.js';
import { satisQiymeti } from '../qiymet.js';
import { MERHELE } from '../sifaris.js';
import { sonZemanet } from '../zemanet.js';
import { aletQeyd } from './qeydiyyat.js';

function aciqSifaris(nomre, { musteriler, sifarisler }) {
  const masin = musteriler.masinNomre(nomre);
  const sifaris = masin && sifarisler.masininAcigi(masin.id);
  if (!sifaris) throw tapilmadi('sifaris', nomre);
  return { masin, sifaris };
}

aletQeyd('hisse_yoxla', {
  izah: 'Hissənin qalığını və satış qiymətini deyir',
  parametrler: ['hisse'],
  icra: hisseYoxla,
});

function hisseYoxla({ hisse }, { anbar, axtaris, dil }) {
  const [tapilan] = axtaris.axtar(hisse, { nov: 'hisse', say: 1 });
  if (!tapilan) throw tapilmadi('hisse', hisse);
  const h = anbar.tap(tapilan.id);
  return t(dil, 'sesli.qaliq', { ad: h.ad, qaliq: anbar.bos(h), qiymet: formatla(satisQiymeti(h.alis)) });
}

aletQeyd('sifaris_veziyyeti', {
  izah: 'Maşının açıq sifarişinin mərhələsi və məbləği',
  parametrler: ['nomre'],
  icra: sifarisVeziyyeti,
});

function sifarisVeziyyeti({ nomre }, kontekst) {
  const { masin, sifaris } = aciqSifaris(nomre, kontekst);
  return t(kontekst.dil, 'sesli.veziyyet', {
    nomre: masin.nomre,
    merhele: t(kontekst.dil, `merhele.${sifaris.merhele}`),
    isSay: sifaris.isler.length,
    hisseSay: sifaris.hisseler.length,
    mebleg: formatla(sifaris.mebleg),
  });
}

aletQeyd('sifaris_hazir', {
  izah: 'Təmiri bitmiş maşını hazır edir, faktura yaradır',
  parametrler: ['nomre'],
  icra: sifarisHazir,
});

function sifarisHazir({ nomre }, kontekst) {
  const { masin, sifaris } = aciqSifaris(nomre, kontekst);
  kontekst.sifarisler.merheleDeyis(sifaris.id, MERHELE.HAZIR);
  const { nomre: faktura } = kontekst.faktura.sifarisle(sifaris.id);
  return t(kontekst.dil, 'sesli.hazir', { nomre: masin.nomre, faktura });
}

aletQeyd('zemanet_yoxla', {
  izah: 'Maşının son zəmanətinin müddəti və yürüş həddi',
  parametrler: ['nomre'],
  icra: zemanetYoxla,
});

function zemanetYoxla({ nomre }, { musteriler, baza, dil }) {
  const masin = musteriler.masinNomre(nomre);
  const zemanet = masin && sonZemanet(baza, masin.id);
  if (!zemanet) throw tapilmadi('zemanet', nomre);
  return t(dil, 'sesli.zemanet', { nomre: masin.nomre, tarix: goster(zemanet.bitir), km: zemanet.km });
}

aletQeyd('usta_yuku', {
  izah: 'Hər ustanın açıq sifariş sayı',
  icra(_, { baza, novbe, saat, dil }) {
    const ay = gunYaz(saat()).slice(0, 7);
    return ustaYuku(baza, novbe, ay)
      .filter((u) => !u.izinde)
      .map((u) => t(dil, 'sesli.usta', u))
      .join('; ');
  },
});

aletQeyd('gunluk_hesabat', {
  izah: 'Bu günün faktura sayı və məbləği',
  icra(_, { baza, saat, dil }) {
    const { say, cem } = gunluk(baza, gunYaz(saat()));
    return t(dil, 'sesli.gun', { say, mebleg: formatla(cem) });
  },
});

aletQeyd('musteri_tap', {
  izah: 'Müştərini ad, telefon və ya maşın nömrəsi ilə tapır',
  parametrler: ['sorgu'],
  icra({ sorgu }, { axtaris, musteriler }) {
    const [tapilan] = axtaris.axtar(sorgu).filter((x) => x.nov !== 'hisse');
    if (!tapilan) throw tapilmadi('musteri', sorgu);
    const id = tapilan.nov === 'masin' ? musteriler.masin(tapilan.id).musteri_id : tapilan.id;
    const { ad, telefon, masinlar } = musteriler.kart(id);
    return [ad, telefonGoster(telefon), ...masinlar.map((m) => m.nomre)].join(', ');
  },
});
