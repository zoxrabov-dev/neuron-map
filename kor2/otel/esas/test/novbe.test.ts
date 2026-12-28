import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bazaAc } from '../src/baza/baglanti.ts';
import { Cedvel, IsNovbesi } from '../src/is/novbe.ts';
import { Saat } from '../src/ortaq/tarix.ts';
import { sinaqOteli, yerlesdir } from './komek.ts';

function novbeQur(ayarlar: object = {}) {
  const saat = new Saat('2026-03-10T14:00');
  const novbe = new IsNovbesi(bazaAc(':memory:', []), saat, { varsayilan: { cehd: 3, fasile: 5 }, ...ayarlar });
  return { saat, novbe };
}

describe('iş növbəsi', () => {
  it('iş verilən məlumatla bir dəfə görülür', async () => {
    const { novbe } = novbeQur();
    const gorulen: unknown[] = [];
    novbe.tanit('yaz', (veri) => gorulen.push(veri));
    novbe.qoy('yaz', { otaq: '101', adlar: ['a', 'ə'] });
    assert.deepEqual(await novbe.isle(), { bitdi: 1, alinmadi: 0 });
    assert.deepEqual(await novbe.isle(), { bitdi: 0, alinmadi: 0 });
    assert.deepEqual(gorulen, [{ otaq: '101', adlar: ['a', 'ə'] }]);
  });

  it('vaxtı çatmayan iş gözləyir', async () => {
    const { novbe, saat } = novbeQur();
    novbe.tanit('yaz', () => {});
    novbe.qoy('yaz', {}, '2026-03-10T16:00');
    assert.equal((await novbe.isle()).bitdi, 0);
    saat.irelile(120);
    assert.equal((await novbe.isle()).bitdi, 1);
  });

  it('işlər vaxt sırası ilə görülür', async () => {
    const { novbe, saat } = novbeQur();
    const sira: string[] = [];
    novbe.tanit('yaz', ({ ad }) => sira.push(ad));
    novbe.qoy('yaz', { ad: 'sonra' }, '2026-03-10T15:00');
    novbe.qoy('yaz', { ad: 'əvvəl' }, '2026-03-10T14:30');
    novbe.qoy('yaz', { ad: 'indi' });
    saat.irelile(90);
    await novbe.isle();
    assert.deepEqual(sira, ['indi', 'əvvəl', 'sonra']);
  });

  it('alınmayan iş bir azdan təkrarlanır', async () => {
    const { novbe, saat } = novbeQur();
    let cehd = 0;
    novbe.tanit('yaz', () => {
      if (++cehd < 2) throw new Error('şəbəkə yoxdur');
    });
    novbe.qoy('yaz', {});
    assert.deepEqual(await novbe.isle(), { bitdi: 0, alinmadi: 1 });
    assert.equal((await novbe.isle()).bitdi, 0);
    saat.irelile(5);
    assert.equal((await novbe.isle()).bitdi, 1);
  });

  it('hər uğursuz cəhddən sonra fasilə uzanır', async () => {
    const { novbe, saat } = novbeQur();
    novbe.tanit('yaz', () => Promise.reject(new Error('şəbəkə yoxdur')));
    novbe.qoy('yaz', {});
    await novbe.isle();
    assert.equal(novbe.gozleyenler()[0].vaxt, '2026-03-10T14:05');
    saat.irelile(5);
    await novbe.isle();
    assert.equal(novbe.gozleyenler()[0].vaxt, '2026-03-10T14:15');
  });

  it('cəhdlər bitəndə iş dayanır', async () => {
    const { novbe, saat } = novbeQur({ 'tez-dayan': { cehd: 2, fasile: 1 } });
    let cehd = 0;
    novbe.tanit('tez-dayan', () => {
      cehd++;
      throw new Error('alınmadı');
    });
    novbe.qoy('tez-dayan', {});
    for (let i = 0; i < 5; i++) {
      await novbe.isle();
      saat.irelile(60);
    }
    assert.equal(cehd, 2);
    assert.equal(novbe.gozleyenler().length, 0);
  });

  it('bir işin xətası o birilərini saxlamır', async () => {
    const { novbe } = novbeQur();
    let goruldu = false;
    novbe.tanit('pis', () => JSON.parse('{'));
    novbe.tanit('yaxsi', () => {
      goruldu = true;
    });
    novbe.qoy('pis', {});
    novbe.qoy('tanınmayan', {});
    novbe.qoy('yaxsi', {});
    assert.deepEqual(await novbe.isle(), { bitdi: 1, alinmadi: 2 });
    assert.ok(goruldu);
  });
});

describe('cədvəl', () => {
  it('gecə saat üçdə audit özü işləyir', async () => {
    const otel = sinaqOteli('2026-03-10T14:00');
    const bron = yerlesdir(otel);
    otel.saat.qoy('2026-03-11T02:59');
    await otel.cedvel.yoxla();
    assert.equal(otel.anbar.isGunu(), '2026-03-10');
    otel.saat.qoy('2026-03-11T03:00');
    await otel.cedvel.yoxla();
    assert.equal(otel.anbar.isGunu(), '2026-03-11');
    assert.equal(otel.folio.cemi(bron.id), 9200);
  });

  it('eyni gün əmr ikinci dəfə işləmir', async () => {
    const otel = sinaqOteli('2026-03-11T02:50');
    otel.anbar.isGunuQoy('2026-03-10');
    for (let i = 0; i < 6; i++) {
      otel.saat.irelile(10);
      await otel.cedvel.yoxla();
    }
    assert.equal(otel.anbar.isGunu(), '2026-03-11');
  });

  it('alınmayan əmr o birilərini saxlamır və təkrarlanmır', async (t) => {
    t.mock.method(console, 'error', () => {});
    const saat = new Saat('2026-03-10T02:00');
    const isleyen: string[] = [];
    const cedvel = new Cedvel([{ saat: '04:00', emr: 'hesabat' }, { saat: '03:00', emr: 'audit' }], saat, (emr) => {
      isleyen.push(emr);
      if (emr === 'audit') throw new Error('baza bağlıdır');
    });
    saat.irelile(180);
    await cedvel.yoxla();
    await cedvel.yoxla();
    assert.deepEqual(isleyen, ['audit', 'hesabat']);
  });

  it('proqram sönülü qalanda ötürülən auditlər sonra işləyir', async () => {
    const otel = sinaqOteli('2026-03-10T23:00');
    otel.saat.qoy('2026-03-13T08:00');
    const isleyen = await otel.cedvel.yoxla();
    assert.equal(isleyen.length, 5);
    assert.equal(otel.anbar.isGunu(), '2026-03-13');
  });
});
