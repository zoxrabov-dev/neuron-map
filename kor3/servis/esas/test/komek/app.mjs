import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appQur } from '../../src/app.js';

export function muveqqetiQovluq(t) {
  const qovluq = mkdtempSync(join(tmpdir(), 'avtoservis-'));
  t.after(() => rmSync(qovluq, { recursive: true, force: true }));
  return qovluq;
}

// Hər test öz qovluğu, boş bazası və öz saatı ilə işləyir
export function sinaqAppi(t, { vaxt = '2026-03-05T10:00', kanal, qovluq = muveqqetiQovluq(t) } = {}) {
  let indi = new Date(vaxt);
  const gonderilen = [];
  const app = appQur({
    qovluq,
    bazaYolu: ':memory:',
    saat: () => new Date(indi),
    kanal: kanal ?? (async (mesaj) => { gonderilen.push(mesaj); }),
  });
  t.after(() => app.bagla());
  return { ...app, qovluq, gonderilen, vaxtQoy: (v) => { indi = new Date(v); } };
}

export function musteriVeMasin(app, { dil = 'az', km = 80_000 } = {}) {
  const musteri = app.musteriler.qeydiyyat({ ad: 'Nigar Əliyeva', telefon: '050 211 34 56', dil });
  const masin = app.musteriler.masinElave(musteri.id, { nomre: '10-AA-111', marka: 'Toyota', model: 'Corolla', km });
  return { musteri, masin };
}

export function hisseler(app) {
  app.anbar.hisseYaz({ kod: 'YF-01', ad: 'Yağ filtri', qaliq: 12, alis: 1200 });
  app.anbar.hisseYaz({ kod: 'EB-20', ad: 'Əyləc bəndi', qaliq: 5, alis: 6000 });
  app.anbar.hisseYaz({ kod: 'TK-77', ad: 'Turbo kompressor', qaliq: 1, alis: 125_000 });
}

export function hazirEt(app, id) {
  app.sifarisler.merheleDeyis(id, 'temirde');
  return app.sifarisler.merheleDeyis(id, 'hazir');
}
