import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { appQur } from '../src/app.js';
import { esas } from '../src/emr.mjs';
import { hazirEt, hisseler, musteriVeMasin, muveqqetiQovluq } from './komek/app.mjs';

const EMR = fileURLToPath(new URL('../src/emr.mjs', import.meta.url));
const saat = () => new Date('2026-03-05T10:00');

async function isle(qovluq, ...arqumentler) {
  const setirler = [];
  const kod = await esas(['--qovluq', qovluq, ...arqumentler], { yaz: (x) => setirler.push(x), saat });
  return { kod, setirler };
}

// Diskdəki baza hazırlanır və bağlanır, əmr onu özü açır
function dolu(t, hazirla) {
  const qovluq = muveqqetiQovluq(t);
  const app = appQur({ qovluq, saat, kanal: async () => {} });
  hazirla(app);
  app.bagla();
  return qovluq;
}

describe('əmr sətri', () => {
  it('günün hesabatı ekrana yazılır', async (t) => {
    const qovluq = dolu(t, (app) => {
      const { id } = app.sifarisler.qebul({ masinId: musteriVeMasin(app).masin.id });
      app.sifarisler.isElave(id, { ad: 'Diaqnostika', deqiqe: 60 });
      hazirEt(app, id);
    });
    const { kod, setirler } = await isle(qovluq, 'gunluk');
    assert.equal(kod, 0);
    assert.deepEqual(setirler, ['05.03.2026: 1 qəbul, 1 faktura, cəmi 63,72 ₼', '  Diaqnostika x1  54,00 ₼']);
  });

  it('anbar faylı yazılır, düzəldilib geri yüklənir', async (t) => {
    const qovluq = dolu(t, hisseler);
    const fayl = join(qovluq, 'sayim.csv');
    assert.deepEqual((await isle(qovluq, 'anbar-ixrac', fayl)).setirler, ['3 hissə yazıldı']);
    writeFileSync(fayl, `${readFileSync(fayl, 'utf8')}\r\nSA-1;Salon filtri;7;14,50`);
    assert.deepEqual((await isle(qovluq, 'anbar-idxal', fayl)).setirler, ['4 hissə yükləndi']);
    assert.deepEqual((await isle(qovluq, 'axtar', 'salon')).setirler, ['hisse    SA-1  Salon filtri']);
  });

  it('xatırlatma əmri vaxtı çatan mesajı göndərir', async (t) => {
    const qovluq = dolu(t, (app) => {
      const { masin } = musteriVeMasin(app, { km: 80_000 });
      app.sifarisler.qebul({ masinId: masin.id, km: 92_000 });
    });
    const { setirler } = await isle(qovluq, 'xatirlat');
    assert.match(setirler[0], /^https:\/\/wa\.me\/994502113456 {2}Nigar Əliyeva, 10-AA-111/);
    assert.equal(setirler[1], '1 yeni xatırlatma, 1 mesaj getdi');
  });

  it('izinə yazılan usta sonrakı əmrdə izindədir', (t) => {
    const qovluq = muveqqetiQovluq(t);
    const cagir = (...a) => spawnSync(process.execPath, [EMR, '--qovluq', qovluq, ...a], { encoding: 'utf8' }).stdout;
    assert.equal(cagir('usta-izin', 'Elçin').trim(), 'Elçin: izində');
    assert.match(cagir('usta-siyahi'), /Elçin {2}izində/);
  });

  it('naməlum əmrdə kömək, tanınmayan ustada səbəb yazılır', async (t) => {
    const qovluq = muveqqetiQovluq(t);
    const bos = await isle(qovluq, 'uçur');
    assert.equal(bos.kod, 1);
    assert.ok(bos.setirler.some((s) => s.includes('anbar-idxal')));
    const usta = await isle(qovluq, 'usta-izin', 'Kamran');
    assert.equal(usta.kod, 1);
    assert.match(usta.setirler[0], /Alınmadı: TAPILMADI/);
  });
});
