'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openShop, hasCode } = require('./helpers/shop');
const barcode = require('../server/catalog/barcode');

describe('barkod', () => {
  it('13 rəqəmli barkodun son rəqəmi yoxlanır', () => {
    assert.ok(barcode.isValid('4006381333931'));
    assert.ok(barcode.isValid('5901234123457'));
    assert.ok(!barcode.isValid('4006381333932'));
    assert.ok(!barcode.isValid('4006381333'));
  });

  it('8 rəqəmli barkod da tanınır', () => {
    assert.ok(barcode.isValid('96385074'));
    assert.ok(barcode.isValid('73513537'));
    assert.ok(!barcode.isValid('96385075'));
  });

  it('tərəzi etiketindən mal kodu və çəki çıxır', () => {
    assert.deepEqual(barcode.parse('2200123003553'), { kind: 'weight', plu: '00123', qty: 0.355 });
  });

  it('kupon, çek və adi mal bir-birindən ayrılır', () => {
    assert.equal(barcode.parse('9800000000106').kind, 'coupon');
    assert.deepEqual(barcode.parse(' 20261227-0004 '), { kind: 'receipt', no: '20261227-0004' });
    assert.equal(barcode.parse('4760001000022').kind, 'item');
    assert.equal(barcode.parse('salam').kind, 'unknown');
  });
});

describe('kataloq', () => {
  it('mal barkodu ilə tapılır', async () => {
    const { app } = await openShop();
    app.catalog.add({ name: 'Kibrit', barcode: '73513537', price: 10 });
    assert.equal(app.catalog.byBarcode('4760001000022').name, 'Süd 1 l');
    assert.equal(app.catalog.byBarcode('73513537').name, 'Kibrit');
  });

  it('eyni barkodla ikinci mal yazılmır', async () => {
    const { app } = await openShop();
    assert.throws(() => app.catalog.add({ name: 'Başqa süd', barcode: '4760001000022', price: 100 }), hasCode('BAD_INPUT'));
  });

  it('səhv barkod, adsız və qiymətsiz mal qəbul edilmir', async () => {
    const { app } = await openShop();
    assert.throws(() => app.catalog.add({ name: 'Çay', barcode: '4760001000021', price: 100 }), hasCode('BAD_INPUT'));
    assert.throws(() => app.catalog.add({ name: ' ', barcode: '4006381333931', price: 100 }), hasCode('BAD_INPUT'));
    assert.throws(() => app.catalog.add({ name: 'Çay', barcode: '4006381333931', price: 0 }), hasCode('BAD_INPUT'));
  });

  it('axtarış Azərbaycan hərfləri olmadan da tapır', async () => {
    const { app } = await openShop();
    assert.deepEqual(app.catalog.search('sokolad').map(p => p.name), ['Şokolad südlü']);
    assert.deepEqual(app.catalog.search('QƏHVƏ').map(p => p.name), ['Qəhvə maşını']);
  });

  it('axtarışda bütün sözlər olmalıdır, nəticə əlifba sırası ilədir', async () => {
    const { app } = await openShop();
    assert.deepEqual(app.catalog.search('süd').map(p => p.name), ['Pendir ağ', 'Süd 1 l', 'Şokolad südlü']);
    assert.deepEqual(app.catalog.search('süd pendir').map(p => p.name), ['Pendir ağ']);
  });

  it('satışdan çıxarılan mal tapılmır, barkodu yenidən işlənir', async () => {
    const { app, goods } = await openShop();
    app.catalog.retire(goods.sud.id);
    assert.ok(!app.catalog.search('süd').some(p => p.name === 'Süd 1 l'));
    app.catalog.add({ name: 'Süd 2 l', barcode: goods.sud.barcode, price: 390 });
    assert.equal(app.catalog.byBarcode(goods.sud.barcode).name, 'Süd 2 l');
  });
});
