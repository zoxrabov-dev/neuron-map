import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ustaYuku } from '../src/hesabat.js';
import { hazirEt, hisseler, musteriVeMasin, sinaqAppi } from './komek/app.mjs';

const FORMA = { ad: 'Orxan', telefon: '070 300 20 10', nomre: '90 OK 555', marka: 'Kia', model: 'Rio', sikayet: 'əyləc cırıldayır', novu: 'eylec', km: 42_000 };

describe('qəbul', () => {
  it('sifariş açılır və işi bilən ustaya düşür', (t) => {
    const app = sinaqAppi(t);
    const { masin } = musteriVeMasin(app);
    const s = app.sifarisler.qebul({ masinId: masin.id, novu: 'eylec', km: 81_000 });
    assert.equal(s.merhele, 'qebul');
    assert.equal(s.usta, 'Rauf');
    assert.equal(s.gelis_km, 81_000);
  });

  it('forma ilə yeni müştəri və maşın açılır', (t) => {
    const app = sinaqAppi(t);
    const s = app.sifarisler.tezQebul(FORMA);
    const masin = app.musteriler.masinNomre('90-OK-555');
    assert.equal(s.masin_id, masin.id);
    assert.equal(app.musteriler.tap(masin.musteri_id).ad, 'Orxan');
  });

  it('forma tanış müştərini və maşını təkrar açmır', (t) => {
    const app = sinaqAppi(t);
    const { musteri, masin } = musteriVeMasin(app);
    const s = app.sifarisler.tezQebul({ ...FORMA, telefon: '+994502113456', nomre: '10AA111' });
    assert.equal(s.masin_id, masin.id);
    assert.equal(app.musteriler.kart(musteri.id).masinlar.length, 1);
  });

  it('forma yarımçıqdırsa, müştəri də yazılmır', (t) => {
    const app = sinaqAppi(t);
    assert.throws(() => app.sifarisler.tezQebul({ ...FORMA, nomre: 'yoxdur' }), { melumat: { sahe: 'nomre' } });
    assert.deepEqual(app.baza.hamisi('SELECT id FROM musteri'), []);
  });

  it('aylıq yük hesabatına baxılsa da, növbə öz sırası ilə gedir', (t) => {
    const app = sinaqAppi(t);
    const { masin } = musteriVeMasin(app);
    const s = app.sifarisler.qebul({ masinId: masin.id, novu: 'eylec' });
    app.sifarisler.isElave(s.id, { ad: 'Əyləc bəndi dəyişmə', deqiqe: 60 });
    ustaYuku(app.baza, app.novbe, '2026-03');
    assert.equal(app.sifarisler.qebul({ masinId: masin.id, novu: 'yag' }).usta, 'Vüqar');
  });
});

describe('iş və hissə sətirləri', () => {
  it('iş ustanın dərəcəsi ilə, hissə satış qiyməti ilə hesablanır', (t) => {
    const app = sinaqAppi(t);
    hisseler(app);
    const { masin } = musteriVeMasin(app);
    const { id } = app.sifarisler.qebul({ masinId: masin.id, novu: 'yag' });
    app.sifarisler.isElave(id, { ad: 'Yağ dəyişmə', deqiqe: 30 });
    const s = app.sifarisler.hisseElave(id, { kod: 'YF-01' });
    assert.equal(s.usta, 'Elçin');
    assert.equal(s.isler[0].qiymet, 2700);
    assert.equal(s.hisseler[0].qiymet, 1740);
    assert.equal(s.mebleg, 5239);
  });

  it('zəmanət müddətində eyni iş pulsuzdur, bitəndən sonra pulludur', (t) => {
    const app = sinaqAppi(t);
    const { masin } = musteriVeMasin(app);
    const birinci = app.sifarisler.qebul({ masinId: masin.id, km: 80_000 });
    app.sifarisler.isElave(birinci.id, { ad: 'Generator təmiri', deqiqe: 60 });
    hazirEt(app, birinci.id);

    app.vaxtQoy('2026-11-10T10:00');
    const ikinci = app.sifarisler.qebul({ masinId: masin.id, km: 88_000 });
    assert.equal(app.sifarisler.isElave(ikinci.id, { ad: 'Generator təmiri', deqiqe: 60 }).isler[0].qiymet, 0);
    assert.ok(app.sifarisler.isElave(ikinci.id, { ad: 'Kəmər dəyişmə', deqiqe: 60 }).isler[1].qiymet > 0);

    app.vaxtQoy('2027-03-06T10:00');
    const ucuncu = app.sifarisler.qebul({ masinId: masin.id, km: 95_000 });
    assert.ok(app.sifarisler.isElave(ucuncu.id, { ad: 'Generator təmiri', deqiqe: 60 }).isler[0].qiymet > 0);
  });

  it('yürüş həddi keçilibsə, zəmanət işləmir', (t) => {
    const app = sinaqAppi(t);
    const { masin } = musteriVeMasin(app);
    const birinci = app.sifarisler.qebul({ masinId: masin.id, km: 80_000 });
    app.sifarisler.isElave(birinci.id, { ad: 'Generator təmiri', deqiqe: 60 });
    hazirEt(app, birinci.id);
    const ikinci = app.sifarisler.qebul({ masinId: masin.id, km: 100_500 });
    assert.ok(app.sifarisler.isElave(ikinci.id, { ad: 'Generator təmiri', deqiqe: 60 }).isler[0].qiymet > 0);
  });

  it('hazır maşına yeni iş yazılmır', (t) => {
    const app = sinaqAppi(t);
    const { masin } = musteriVeMasin(app);
    const { id } = app.sifarisler.qebul({ masinId: masin.id });
    hazirEt(app, id);
    assert.throws(() => app.sifarisler.isElave(id, { ad: 'Yuma', deqiqe: 20 }), { kod: 'KECID_OLMAZ' });
  });
});

describe('mərhələlər', () => {
  const ac = (t) => {
    const app = sinaqAppi(t);
    const { masin } = musteriVeMasin(app);
    return { app, id: app.sifarisler.qebul({ masinId: masin.id }).id };
  };

  it('sifariş qəbuldan verilənə qədər gedir', (t) => {
    const { app, id } = ac(t);
    for (const m of ['diaqnoz', 'hisse_gozleyir', 'temirde', 'hazir', 'verildi']) {
      assert.equal(app.sifarisler.merheleDeyis(id, m).merhele, m);
    }
    const s = app.sifarisler.tap(id);
    assert.equal(s.baglanib, s.acilib);
  });

  it('mərhələ ataraq keçmək olmur', (t) => {
    const { app, id } = ac(t);
    assert.throws(() => app.sifarisler.merheleDeyis(id, 'hazir'), { kod: 'KECID_OLMAZ' });
    assert.throws(() => app.sifarisler.merheleDeyis(id, 'yoxdur'), { kod: 'KECID_OLMAZ' });
  });

  it('təmirdə hissə çatmasa, sifariş gözləməyə keçir', (t) => {
    const { app, id } = ac(t);
    app.sifarisler.merheleDeyis(id, 'temirde');
    assert.equal(app.sifarisler.merheleDeyis(id, 'hisse_gozleyir').merhele, 'hisse_gozleyir');
  });

  it('hazır maşın iradla təmirə qayıda bilir', (t) => {
    const { app, id } = ac(t);
    hazirEt(app, id);
    assert.equal(app.sifarisler.merheleDeyis(id, 'temirde').merhele, 'temirde');
  });

  it('köhnə versiya ilə dəyişmək olmur', (t) => {
    const { app, id } = ac(t);
    app.sifarisler.merheleDeyis(id, 'diaqnoz', { versiya: 1 });
    assert.throws(() => app.sifarisler.merheleDeyis(id, 'temirde', { versiya: 1 }), { kod: 'KOHNELIB' });
  });

  it('lövhədə üç gündən çox qalan maşın gecikən sayılır, hazır olan yox', (t) => {
    const { app, id } = ac(t);
    assert.equal(app.sifarisler.lovhe()[0].gecikir, false);
    app.vaxtQoy('2026-03-08T09:00');
    assert.deepEqual(app.sifarisler.lovhe().map((k) => [k.gun, k.gecikir]), [[3, true]]);
    hazirEt(app, id);
    assert.equal(app.sifarisler.lovhe()[0].gecikir, false);
  });

  it('verilən və ləğv olunan sifariş lövhədən çıxır', (t) => {
    const { app, id } = ac(t);
    app.sifarisler.merheleDeyis(id, 'legv');
    assert.deepEqual(app.sifarisler.lovhe(), []);
  });
});
