#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { appQur } from './app.js';
import { gunluk, gunlukCsv, ustaYuku } from './hesabat.js';
import { formatla } from './ortaq/pul.js';
import { goster, gunYaz } from './ortaq/tarix.js';
import { ServisXetasi } from './ortaq/xeta.js';

const EMRLER = {
  gunluk: {
    izah: '[gün]            günün hesabatı, --csv ilə cədvəl',
    icra(app, [gun = gunYaz(app.saat())], { yaz, csv }) {
      const h = gunluk(app.baza, gun);
      if (csv) return yaz(gunlukCsv(h));
      yaz(`${goster(gun)}: ${h.acilan} qəbul, ${h.say} faktura, cəmi ${formatla(h.cem)}`);
      for (const i of h.isler) yaz(`  ${i.ad} x${i.say}  ${formatla(i.cem)}`);
    },
  },
  axtar: {
    izah: '<söz>            müştəri, maşın və hissə axtarışı',
    icra(app, sozler, { yaz }) {
      const tapilan = app.axtaris.axtar(sozler.join(' '));
      if (!tapilan.length) yaz('Heç nə tapılmadı');
      for (const x of tapilan) yaz(`${x.nov.padEnd(8)} ${x.id}  ${x.basliq}`);
    },
  },
  'anbar-ixrac': {
    izah: '<fayl>           anbar siyahısını CSV faylına yazır',
    icra(app, [fayl], { yaz }) {
      const metn = app.anbar.csvIxrac();
      writeFileSync(fayl, metn);
      yaz(`${metn.split('\r\n').length - 1} hissə yazıldı`);
    },
  },
  'anbar-idxal': {
    izah: '<fayl>           sayımdan sonra siyahını geri yükləyir',
    icra(app, [fayl], { yaz }) {
      const { yazilan, atilan } = app.anbar.csvIdxal(readFileSync(fayl, 'utf8'));
      yaz(`${yazilan} hissə yükləndi`);
      for (const setir of atilan) yaz(`oxunmadı: ${setir}`);
    },
  },
  'usta-siyahi': {
    izah: '                 ustalar və yükləri',
    icra(app, _, { yaz }) {
      const ay = gunYaz(app.saat()).slice(0, 7);
      for (const u of ustaYuku(app.baza, app.novbe, ay)) {
        yaz(`${u.ad}  ${u.izinde ? 'izində' : `${u.aciq} açıq`}  ${Math.round(u.deqiqe / 60)} saat`);
      }
    },
  },
  'usta-izin': {
    izah: '<ad> [qayitdi]   ustanı izinə yazır və ya qaytarır',
    icra(app, [ad, qayitdi], { yaz }) {
      app.novbe.izin(ad, qayitdi !== 'qayitdi');
      yaz(`${ad}: ${app.novbe.izindedir(ad) ? 'izində' : 'işdə'}`);
    },
  },
  xatirlat: {
    izah: '                 yağ və baxış mesajlarını hazırlayıb göndərir',
    async icra(app, _, { yaz }) {
      const yeni = app.xatirlatma.yagPlanla() + app.xatirlatma.baxisPlanla();
      yaz(`${yeni} yeni xatırlatma, ${await app.xatirlatma.gonder()} mesaj getdi`);
    },
  },
};

function komek(yaz) {
  yaz('İstifadə: node src/emr.mjs [--qovluq <yol>] <əmr>');
  for (const [ad, { izah }] of Object.entries(EMRLER)) yaz(`  ${ad.padEnd(12)} ${izah}`);
}

export async function esas(arqumentler, { yaz = console.log, saat, kanal } = {}) {
  const { values, positionals: [ad, ...qalan] } = parseArgs({
    args: arqumentler,
    allowPositionals: true,
    options: { qovluq: { type: 'string' }, csv: { type: 'boolean' } },
  });
  if (!Object.hasOwn(EMRLER, ad ?? '')) {
    komek(yaz);
    return ad ? 1 : 0;
  }
  const app = appQur({
    qovluq: values.qovluq ?? process.env.AVTOSERVIS_QOVLUQ ?? 'melumat',
    saat,
    kanal: kanal ?? (async ({ unvan, metn }) => yaz(`${unvan}  ${metn}`)),
  });
  try {
    await EMRLER[ad].icra(app, qalan, { yaz, csv: values.csv });
    return 0;
  } catch (xeta) {
    if (!(xeta instanceof ServisXetasi)) throw xeta;
    yaz(`Alınmadı: ${xeta.message}`);
    return 1;
  } finally {
    app.bagla();
  }
}

if (import.meta.main) process.exitCode = await esas(process.argv.slice(2));
