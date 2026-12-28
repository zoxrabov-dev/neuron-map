import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { sinaqOteli, xetaKodu } from './komek.ts';

describe('tarif', () => {
  const { tarif } = sinaqOteli();

  it('adi gecə növün əsas qiymətidir', () => {
    assert.equal(tarif.geceQiymeti('standart', '2026-03-10'), 9000);
    assert.equal(tarif.geceQiymeti('aile', '2026-03-10'), 19000);
  });

  it('həftəsonu qiymət artır və manata yuvarlanır', () => {
    assert.equal(tarif.geceQiymeti('standart', '2026-03-13'), 10400);
  });

  it('novruzda mövsüm qiyməti işləyir', () => {
    assert.equal(tarif.geceQiymeti('standart', '2026-03-23'), 13500);
    assert.equal(tarif.movsum('2026-03-27'), undefined);
  });

  it('yeni il mövsümü yanvarda da davam edir', () => {
    assert.equal(tarif.movsum('2026-12-30')?.ad, 'yeni-il');
    assert.equal(tarif.movsum('2027-01-04')?.ad, 'yeni-il');
    assert.equal(tarif.movsum('2027-01-05'), undefined);
  });

  it('altı gecəyə endirim yoxdur', () => {
    assert.equal(tarif.qalmaQiymeti('standart', '2026-04-05', '2026-04-11').endirim, 0);
  });

  it('bir həftə qalana 10% endirim olur', () => {
    const { endirim, yekun } = tarif.qalmaQiymeti('standart', '2026-04-05', '2026-04-12');
    assert.equal(endirim, 10);
    assert.equal(yekun, 5 * 8100 + 2 * 9360);
  });

  it('iki həftə qalana endirim 15%-ə qalxır', () => {
    assert.equal(tarif.qalmaQiymeti('standart', '2026-04-05', '2026-04-19').endirim, 15);
  });

  it('bir ay qalana ən böyük endirim düşür', () => {
    assert.equal(tarif.qalmaQiymeti('deluks', '2026-04-05', '2026-05-05').endirim, 25);
  });

  it('gecələrin cəmi yekuna bərabərdir', () => {
    const { gecelik, yekun } = tarif.qalmaQiymeti('deluks', '2026-03-12', '2026-03-24');
    assert.equal(gecelik.length, 12);
    assert.equal(gecelik.reduce((cem, g) => cem + g.qiymet, 0), yekun);
  });

  it('əl ilə qoyulan qiymət mövsümdən üstündür', () => {
    const { tarif, baza } = sinaqOteli();
    baza.prepare("INSERT INTO tarif_istisna (nov, gun, qiymet) VALUES ('deluks', '2026-07-10', 30000)").run();
    assert.equal(tarif.geceQiymeti('deluks', '2026-07-10'), 30000);
    assert.equal(tarif.geceQiymeti('aile', '2026-07-10'), 26200);
  });

  it('olmayan otaq növü xəta verir', () => {
    assert.throws(() => tarif.geceQiymeti('prezident', '2026-03-10'), xetaKodu('nov_yoxdur'));
  });

  it('qiymət səhifəsi qonağın dilində, mövsümün qiyməti ilə gəlir', () => {
    const cedvel = tarif.qiymetCedveli('en', '2026-07-01');
    assert.equal(cedvel.movsum, 'yay');
    assert.deepEqual(cedvel.otaqlar[0], { nov: 'standart', ad: 'Standard room', tutum: 2, qiymet: 10800 });
  });
});
