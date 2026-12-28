'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openShop, hasCode } = require('./helpers/shop');

describe('qaytarma', () => {
  it('malın bir hissəsi qaytarılır, qalanı yaddadır', async () => {
    const shop = await openShop();
    const sale = shop.sell([['sud', 3], ['corek', 1]]);
    const ret = shop.app.returns.create(sale.no, [{ line: 0, qty: 1 }], shop.staff.Rəşad, 'qabı cırılıb');
    assert.equal(ret.total, 210);
    assert.equal(ret.reason, 'qabı cırılıb');
    assert.deepEqual(shop.app.returns.left(sale).map(l => l.qty), [2, 1]);
    assert.equal(shop.app.store.get('sales', sale.id).status, 'partial');
  });

  it('satılandan çox qaytarmaq olmur', async () => {
    const shop = await openShop();
    const sale = shop.sell([['sud', 2]]);
    const back = qty => shop.app.returns.create(sale.no, [{ line: 0, qty }], shop.staff.Rəşad);
    assert.throws(() => back(3), hasCode('RETURN'));
    back(2);
    assert.throws(() => back(1), hasCode('RETURN'));
    assert.equal(shop.app.store.get('sales', sale.id).status, 'returned');
  });

  it('endirimli maldan müştərinin ödədiyi qədər qaytarılır', async () => {
    const shop = await openShop();
    const cart = shop.cart([['sokolad', 2]]);
    cart.addCoupon(shop.coupon({ code: 'Y20', type: 'percent', value: 20 }));
    const sale = shop.sell(cart);
    const ret = shop.app.returns.create(sale.no, [{ line: 0, qty: 1 }], shop.staff.Rəşad);
    assert.equal(ret.total, 276);
    assert.equal(ret.discount, 69);
  });

  it('tək-tək qaytarılan malların cəmi satışın məbləğinə bərabərdir', async () => {
    const shop = await openShop();
    const cart = shop.cart([['saqqiz', 3]]);
    cart.addCoupon(shop.coupon({ code: 'F50', type: 'fixed', value: 50 }));
    const sale = shop.sell(cart);
    assert.equal(sale.total, 100);
    const parts = [1, 2, 3].map(() => shop.app.returns.create(sale.no, [{ line: 0, qty: 1 }], shop.staff.Rəşad).total);
    assert.equal(parts.reduce((a, b) => a + b), 100);
  });

  it('üç maldan ikisi qaytarılanda məbləğ ən yaxın qəpiyə yuvarlaqlaşır', async () => {
    const shop = await openShop();
    const cart = shop.cart([['saqqiz', 3]]);
    cart.addCoupon(shop.coupon({ code: 'F50', type: 'fixed', value: 50 }));
    const sale = shop.sell(cart);
    const two = shop.app.returns.create(sale.no, [{ line: 0, qty: 2 }], shop.staff.Rəşad);
    const one = shop.app.returns.create(sale.no, [{ line: 0, qty: 1 }], shop.staff.Rəşad);
    assert.deepEqual([two.total, one.total], [67, 33]);
  });

  it('çəkili malın bir hissəsi qaytarılır', async () => {
    const shop = await openShop();
    const sale = shop.sell([['pendir', 0.755]]);
    assert.equal(sale.total, 974);
    const ret = shop.app.returns.create(sale.no, [{ line: 0, qty: 0.355 }], shop.staff.Rəşad);
    assert.equal(ret.total, 458);
    assert.equal(shop.app.returns.left(sale)[0].qty, 0.4);
  });

  it('14 gündən sonra qaytarma olmur', async () => {
    const shop = await openShop();
    const sale = shop.sell([['sud', 2]]);
    shop.wait({ days: 14 });
    shop.app.returns.create(sale.no, [{ line: 0, qty: 1 }], shop.staff.Rəşad);
    shop.wait({ days: 1 });
    assert.throws(() => shop.app.returns.create(sale.no, [{ line: 0, qty: 1 }], shop.staff.Rəşad), hasCode('RETURN'));
  });

  it('gecə yarısından sonra edilən satışın 14 günü öz günündən sayılır', async () => {
    const shop = await openShop({ now: new Date(2026, 11, 1, 1, 30, 0) });
    const sale = shop.sell([['sud', 1]]);
    shop.wait({ days: 14 });
    assert.equal(shop.app.returns.create(sale.no, [{ line: 0, qty: 1 }], shop.staff.Rəşad).total, 210);
  });

  it('olmayan çek və seçilməyən mal xəta verir', async () => {
    const shop = await openShop();
    const sale = shop.sell([['sud', 1]]);
    assert.throws(() => shop.app.returns.create('20261227-0099', [{ line: 0, qty: 1 }], shop.staff.Rəşad), hasCode('NOT_FOUND'));
    assert.throws(() => shop.app.returns.create(sale.no, [], shop.staff.Rəşad), hasCode('BAD_INPUT'));
    assert.throws(() => shop.app.returns.create(sale.no, [{ line: 5, qty: 1 }], shop.staff.Rəşad), hasCode('NOT_FOUND'));
  });

  it('çekin üstündəki nömrə skan ediləndə qalan mallar açılır', async () => {
    const shop = await openShop();
    const token = shop.login('Rəşad');
    const sale = shop.sell([['sud', 2], ['corek', 1]]);
    await shop.run(token, 'return.create', { no: sale.no, items: [{ line: 0, qty: 1 }] });
    const { sale: found } = await shop.run(token, 'scan', { code: sale.no });
    assert.equal(found.no, sale.no);
    assert.deepEqual(found.lines.map(l => l.qty), [1, 1]);
  });
});
