import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { hazirEt, musteriVeMasin, sinaqAppi } from './komek/app.mjs';

describe('müştəri', () => {
  it('telefon bir şəklə salınıb yazılır', (t) => {
    const { musteriler } = sinaqAppi(t);
    const m = musteriler.qeydiyyat({ ad: ' Kamal ', telefon: '055-700-10-20' });
    assert.equal(m.telefon, '+994557001020');
    assert.equal(m.ad, 'Kamal');
  });

  it('eyni telefon ikinci müştəri açmır', (t) => {
    const { musteriler } = sinaqAppi(t);
    const a = musteriler.qeydiyyat({ ad: 'Kamal', telefon: '0557001020' });
    const b = musteriler.qeydiyyat({ ad: 'Kamal Q.', telefon: '+994 55 700 10 20' });
    assert.equal(b.id, a.id);
    assert.equal(b.ad, 'Kamal');
  });

  it('ad və telefon yoxlanır', (t) => {
    const { musteriler } = sinaqAppi(t);
    assert.throws(() => musteriler.qeydiyyat({ ad: '', telefon: '0557001020' }), { melumat: { sahe: 'ad' } });
    assert.throws(() => musteriler.qeydiyyat({ ad: 'Kamal', telefon: '55' }), { melumat: { sahe: 'telefon' } });
  });

  it('telefonun yazılışından asılı olmadan tapılır', (t) => {
    const app = sinaqAppi(t);
    const { musteri } = musteriVeMasin(app);
    assert.equal(app.musteriler.telefonla('0502113456').id, musteri.id);
  });

  it('olmayan müştəri xətadır', (t) => {
    assert.throws(() => sinaqAppi(t).musteriler.tap(99), { kod: 'TAPILMADI' });
  });
});

describe('maşın və kart', () => {
  it('maşın nömrə ilə tapılır', (t) => {
    const app = sinaqAppi(t);
    const { masin } = musteriVeMasin(app);
    assert.equal(app.musteriler.masinNomre('10aa111').id, masin.id);
    assert.equal(app.musteriler.masinNomre('99-ZZ-999'), null);
  });

  it('pozuq nömrə və markasız maşın yazılmır', (t) => {
    const app = sinaqAppi(t);
    const { musteri } = musteriVeMasin(app);
    assert.throws(() => app.musteriler.masinElave(musteri.id, { nomre: 'abc', marka: 'Kia' }), { melumat: { sahe: 'nomre' } });
    assert.throws(() => app.musteriler.masinElave(musteri.id, { nomre: '11-BB-222' }), { melumat: { sahe: 'marka' } });
  });

  it('kartda maşınlar və təzədən köhnəyə tarixçə var', (t) => {
    const app = sinaqAppi(t);
    const { musteri, masin } = musteriVeMasin(app);
    app.sifarisler.qebul({ masinId: masin.id, sikayet: 'səs gəlir' });
    app.vaxtQoy('2026-03-20T12:00');
    app.sifarisler.qebul({ masinId: masin.id, sikayet: 'işıq yanır' });
    const kart = app.musteriler.kart(musteri.id);
    assert.deepEqual(kart.masinlar.map((m) => m.nomre), ['10-AA-111']);
    assert.deepEqual(kart.tarixce.map((s) => s.sikayet), ['işıq yanır', 'səs gəlir']);
  });

  it('üç dəfə maşın götürən müştəri işdən 5 faiz güzəşt alır', (t) => {
    const app = sinaqAppi(t);
    const { musteri, masin } = musteriVeMasin(app);
    for (let i = 0; i < 3; i += 1) {
      assert.equal(app.musteriler.guzestFaizi(musteri.id), 0);
      const { id } = app.sifarisler.qebul({ masinId: masin.id });
      hazirEt(app, id);
      app.sifarisler.merheleDeyis(id, 'verildi');
    }
    assert.equal(app.musteriler.kart(musteri.id).guzest, 5);
  });
});
