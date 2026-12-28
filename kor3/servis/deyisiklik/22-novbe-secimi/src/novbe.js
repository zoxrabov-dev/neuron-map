import { ayar } from './ayar.js';
import { jsonOxu, jsonYaz } from './ortaq/fayl.js';
import { tapilmadi } from './ortaq/xeta.js';

export function novbeQur({ fayl, siyahi = ayar('ustalar') }) {
  const ustalar = siyahi.map((u) => ({ ...u }));
  const hal = { sonuncu: null, izinli: [], yuk: {}, ...jsonOxu(fayl, {}) };

  const yadda = () => jsonYaz(fayl, hal);
  const yuk = (ad) => hal.yuk[ad] ?? 0;

  function tap(ad) {
    const usta = ustalar.find((u) => u.ad === ad);
    if (!usta) throw tapilmadi('usta', ad);
    return usta;
  }

  // İşi bilən izindədirsə, iş boş qalmasın: işdə olan hər kəs uyğundur
  function uygunlar(novu) {
    const isdekiler = ustalar.filter((u) => !hal.izinli.includes(u.ad));
    const bilenler = isdekiler.filter((u) => u.bacariq.includes(novu));
    return bilenler.length ? bilenler : isdekiler;
  }

  // Dövrə sonuncu ustadan sonra başlayır, yükü ən az olan götürülür
  function ver(novu) {
    const bas = ustalar.findIndex((u) => u.ad === hal.sonuncu) + 1;
    const uygun = uygunlar(novu);
    if (uygun.length === 0) return null;
    const dovre = [...ustalar.slice(bas), ...ustalar.slice(0, bas)].filter((u) => uygun.includes(u));
    const enAz = Math.min(...dovre.map((u) => yuk(u.ad)));
    const secilen = dovre.find((u) => yuk(u.ad) === enAz);
    hal.sonuncu = secilen.ad;
    hal.yuk[secilen.ad] = yuk(secilen.ad) + 1;
    yadda();
    return secilen;
  }

  function burax(ad) {
    if (!ad || !yuk(ad)) return;
    hal.yuk[ad] -= 1;
    yadda();
  }

  function izin(ad, izinde = true) {
    tap(ad);
    hal.izinli = hal.izinli.filter((x) => x !== ad);
    if (izinde) hal.izinli.push(ad);
    yadda();
  }

  return {
    ver,
    burax,
    izin,
    yuk,
    tap,
    ustalar: () => ustalar,
    izindedir: (ad) => hal.izinli.includes(ad),
  };
}
