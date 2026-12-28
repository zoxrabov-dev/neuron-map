import { ayar } from './ayar.js';
import { t } from './dil.js';
import { formatla } from './ortaq/pul.js';
import { ayElave, goster, gunYaz, vaxtYaz } from './ortaq/tarix.js';

// Hadisə → mesaj. Yeni mesaj növü bura bir sətir kimi əlavə olunur
const HADISELER = {
  'faktura:yarandi': hazirMesaji,
  'hisse:azaldi': anbarMesaji,
};

// Müştəriyə öz dilində yazılır, mətn novun adı ilə tapılır
function musteriMesaji(nov, musteri, deyerler) {
  return { nov, unvan: musteri.telefon, metn: t(musteri.dil, `mesaj.${nov}`, { ad: musteri.ad, ...deyerler }) };
}

function hazirMesaji({ sifarisId, cem }, { baza, musteriler }) {
  const masin = baza.biri(
    'SELECT m.nomre, m.musteri_id FROM sifaris s JOIN masin m ON m.id = s.masin_id WHERE s.id = ?', sifarisId);
  const musteri = musteriler.tap(masin.musteri_id);
  return musteriMesaji('hazir', musteri, { nomre: masin.nomre, mebleg: formatla(cem) });
}

function anbarMesaji({ ad, qaliq }) {
  return {
    nov: 'anbar',
    unvan: ayar('servis.anbardar'),
    metn: t('az', 'mesaj.azaldi', { hisse: ad, qaliq }),
  };
}

export function xatirlatmaQur({ baza, hadise, musteriler, saat, kanal }) {
  // Axşam və səhər tezdən mesaj getmir, səhərə saxlanır
  function gonderilecek(indi) {
    const bitir = ayar('xatirlatma.sakitBitir', 9);
    const d = new Date(indi);
    if (d.getHours() >= ayar('xatirlatma.sakitBaslayir', 21)) d.setDate(d.getDate() + 1);
    else if (d.getHours() >= bitir) return d;
    d.setHours(bitir, 0, 0, 0);
    return d;
  }

  // acar verilibsə, eyni mesaj ikinci dəfə yazılmır
  function yaz({ nov, unvan, metn, acar = null }) {
    if (acar && baza.biri('SELECT id FROM xatirlatma WHERE nov = ? AND acar = ?', nov, acar)) return false;
    baza.elave('xatirlatma', { nov, unvan, metn, acar, vaxt: vaxtYaz(gonderilecek(saat())) });
    return true;
  }

  function yagPlanla() {
    const masinlar = baza.hamisi(
      'SELECT id, nomre, musteri_id, son_km, yag_km FROM masin WHERE son_km - yag_km >= ?',
      ayar('xatirlatma.yagKm', 10000));
    return masinlar.filter((m) => {
      const mesaj = musteriMesaji('yag', musteriler.tap(m.musteri_id), { nomre: m.nomre, km: m.son_km - m.yag_km });
      return yaz({ ...mesaj, acar: `${m.id}:${m.yag_km}` });
    }).length;
  }

  function baxisPlanla() {
    const bugun = gunYaz(saat());
    const masinlar = baza.hamisi(
      `SELECT m.id, m.nomre, m.musteri_id, MAX(s.acilib) AS son_gelis
       FROM masin m JOIN sifaris s ON s.masin_id = m.id GROUP BY m.id`);
    return masinlar.filter((m) => {
      const tarix = ayElave(m.son_gelis, ayar('xatirlatma.baxisAy', 12));
      if (tarix > bugun) return false;
      const mesaj = musteriMesaji('baxis', musteriler.tap(m.musteri_id), { nomre: m.nomre, tarix: goster(tarix) });
      return yaz({ ...mesaj, acar: `${m.id}:${tarix}` });
    }).length;
  }

  const gozleyenler = () =>
    baza.hamisi("SELECT * FROM xatirlatma WHERE veziyyet = 'gozleyir' ORDER BY id");

  // Kanal alınmasa, mesaj növbədə qalır və sonrakı dəfə yenə yoxlanır
  async function gonder() {
    const indi = vaxtYaz(saat());
    let say = 0;
    for (const x of gozleyenler().filter((g) => g.vaxt <= indi)) {
      try {
        await kanal({ unvan: `https://wa.me/${x.unvan.slice(1)}`, metn: x.metn });
      } catch {
        continue;
      }
      baza.icra("UPDATE xatirlatma SET veziyyet = 'gonderildi' WHERE id = ?", x.id);
      say += 1;
    }
    return say;
  }

  for (const [ad, hazirla] of Object.entries(HADISELER)) {
    hadise.on(ad, (melumat) => yaz(hazirla(melumat, { baza, musteriler })));
  }

  return { yaz, yagPlanla, baxisPlanla, gozleyenler, gonder };
}
