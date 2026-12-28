import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { anla, sesliIcra } from '../src/aletler/sesli.js';
import { hazirEt, hisseler, musteriVeMasin, sinaqAppi } from './komek/app.mjs';

function dukan(t) {
  const app = sinaqAppi(t);
  hisseler(app);
  const { masin } = musteriVeMasin(app);
  const { id } = app.sifarisler.qebul({ masinId: masin.id });
  const de = async (metn, dil) => (await sesliIcra(metn, { ...app, dil })).metn;
  return { app, id, masin, de };
}

describe('səsli əmr', () => {
  it('anbarda hissə soruşulanda say və qiymət deyilir', async (t) => {
    const { de } = dukan(t);
    assert.equal(await de('Anbarda yağ filtri varmı?'), 'Yağ filtri: 12 ədəd var, qiyməti 17,40 ₼.');
    assert.equal(await de('Əyləc bəndi neçəyədir'), 'Əyləc bəndi: 5 ədəd var, qiyməti 78,00 ₼.');
  });

  it('bitmiş hissə soruşulanda sıfır deyilir', async (t) => {
    const { app, de } = dukan(t);
    app.anbar.hisseYaz({ kod: 'AK-1', ad: 'Akkumulyator', qaliq: 0, alis: 15_000 });
    assert.equal(await de('Anbarda akkumulyator varmı?'), 'Akkumulyator: 0 ədəd var, qiyməti 180,00 ₼.');
  });

  it('rusca suala rusca cavab verilir', async (t) => {
    const { app, de } = dukan(t);
    app.anbar.hisseYaz({ kod: 'SV-1', ad: 'Свеча', qaliq: 8, alis: 900 });
    assert.equal(await de('Есть ли на складе свеча?'), 'Свеча: есть 8 шт., цена 13,10 ₼.');
  });

  it('sadə hərflərlə yazılan əmr də başa düşülür', async (t) => {
    const { de } = dukan(t);
    assert.match(await de('anbarda yag filtri varmi'), /12 ədəd var/);
  });

  it('maşının vəziyyətində mərhələ, iş və hissə sayı deyilir', async (t) => {
    const { app, id, de } = dukan(t);
    app.sifarisler.isElave(id, { ad: 'Diaqnostika', deqiqe: 60 });
    app.sifarisler.hisseElave(id, { kod: 'YF-01' });
    app.sifarisler.merheleDeyis(id, 'diaqnoz');
    assert.equal(await de('10 AA 111 nə vəziyyətdədir'), '10-AA-111: Diaqnostika, 1 iş, 1 hissə, cəmi 84,25 ₼.');
  });

  it('"hazırdır" deyiləndə maşın hazır olur və faktura nömrəsi deyilir', async (t) => {
    const { app, id, de } = dukan(t);
    app.sifarisler.merheleDeyis(id, 'temirde');
    assert.equal(await de('10AA111 hazırdır'), '10-AA-111 hazırdır, faktura 2026-0001.');
    assert.equal(app.sifarisler.tap(id).merhele, 'hazir');
  });

  it('ustaların yükündə izində olan sayılmır', async (t) => {
    const { app, de } = dukan(t);
    app.novbe.izin('Samir');
    const cavab = await de('Kim boşdur?');
    assert.match(cavab, /Elçin: 1 açıq sifariş/);
    assert.doesNotMatch(cavab, /Samir/);
  });

  it('günün qazancı deyilir', async (t) => {
    const { app, id, de } = dukan(t);
    app.sifarisler.isElave(id, { ad: 'Diaqnostika', deqiqe: 60 });
    hazirEt(app, id);
    assert.equal(await de('bu gün nə qazandıq'), 'Bu gün 1 faktura, cəmi 63,72 ₼.');
  });

  it('müştəri maşın nömrəsi ilə də tapılır', async (t) => {
    const { de } = dukan(t);
    assert.equal(await de('10-AA-111 kimdir'), 'Nigar Əliyeva, 050 211 34 56, 10-AA-111');
  });

  it('tapılmayan və olmaz deyilən iş izah olunur', async (t) => {
    const { de } = dukan(t);
    assert.equal(await de('77-ZZ-777 nə vəziyyətdədir'), 'Tapılmadı: 77-zz-777.');
    assert.equal(await de('10-AA-111 bitdi'), 'Sifarişi bu mərhələyə keçirmək olmaz.');
  });

  it('naməlum cümlə alət çağırmır', async (t) => {
    const { de } = dukan(t);
    assert.equal(anla('hava necədir', 'az'), null);
    assert.equal(await de('hava necədir'), 'Başa düşmədim, bir də deyin.');
  });
});
