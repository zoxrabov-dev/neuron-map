'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openShop, hasCode } = require('./helpers/shop');
const discounts = require('../server/sales/discounts');

const percent = (value, extra) => ({ code: 'P' + value, type: 'percent', value, ...extra });
const fixed = (value, extra) => ({ code: 'F' + value, type: 'fixed', value, ...extra });
const nplus = (value, extra) => ({ code: 'N' + value, type: 'nplus', value, ...extra });

async function priced(items, ...coupons) {
  const shop = await openShop();
  const cart = shop.cart(items);
  coupons.forEach(c => cart.addCoupon(c));
  return cart;
}

describe('endirim', () => {
  it('faiz bütün səbətə tətbiq olunur', async () => {
    const cart = await priced([['sud', 2], ['corek', 1]], percent(10));
    assert.equal(cart.discount(), 49);
    assert.equal(cart.total(), 441);
  });

  it('kateqoriya kuponu yalnız öz mallarına düşür', async () => {
    const cart = await priced([['sud', 2], ['corek', 1]], percent(50, { category: 'Çörək' }));
    assert.deepEqual(cart.lines.map(l => l.sum), [420, 35]);
  });

  it('sabit məbləğ sətirlərə bölünür, bir qəpik də itmir', async () => {
    const shop = await openShop();
    for (let amount = 1; amount < 330; amount += 7) {
      const cart = shop.cart([['sud', 1], ['corek', 1], ['saqqiz', 1]]);
      cart.addCoupon(fixed(amount));
      assert.equal(cart.discount(), amount);
      assert.equal(cart.total(), 330 - amount);
    }
  });

  it('sabit endirim səbətin məbləğindən çox ola bilmir', async () => {
    const cart = await priced([['corek', 2]], fixed(500));
    assert.equal(cart.total(), 0);
    assert.equal(cart.discount(), 140);
  });

  it('iki alana biri pulsuzdur', async () => {
    const cart = await priced([['sokolad', 7]], nplus(2));
    assert.equal(cart.discount(), 690);
    const two = await priced([['sokolad', 2], ['pendir', 4]], nplus(2));
    assert.equal(two.discount(), 0);
  });

  it('pulsuz mal faizdən əvvəl çıxılır, kuponun vurulma sırası fərq etmir', async () => {
    const a = await priced([['sokolad', 3]], percent(10), nplus(2));
    const b = await priced([['sokolad', 3]], nplus(2), percent(10));
    assert.equal(a.total(), 621);
    assert.equal(b.total(), 621);
  });

  it('say dəyişəndə endirim yenidən hesablanır', async () => {
    const cart = await priced([['sud', 1]], percent(10));
    cart.setQty(0, 10);
    assert.equal(cart.discount(), 210);
    cart.remove(0);
    assert.equal(cart.discount(), 0);
  });

  it('eyni kupon iki dəfə vurulmur', async () => {
    const cart = await priced([['sud', 1]], percent(10));
    assert.throws(() => cart.addCoupon(percent(10)), hasCode('COUPON'));
  });
});

describe('kuponun şərtləri', () => {
  const day = '2026-12-27';

  it('son gün hələ keçir, ertəsi gün keçmir', () => {
    discounts.check(percent(10, { until: day }), 1000, day);
    assert.throws(() => discounts.check(percent(10, { until: '2026-12-26' }), 1000, day), hasCode('COUPON'));
  });

  it('ən az məbləğ və limit yoxlanır', () => {
    discounts.check(percent(10, { min: 1000, limit: 2, used: 1 }), 1000, day);
    assert.throws(() => discounts.check(percent(10, { min: 1000 }), 999, day), hasCode('COUPON'));
    assert.throws(() => discounts.check(percent(10, { limit: 2, used: 2 }), 1000, day), hasCode('COUPON'));
  });

  it('olmayan və növü tanınmayan kupon rədd edilir', () => {
    assert.throws(() => discounts.check(null, 1000, day), hasCode('COUPON'));
    assert.throws(() => discounts.check({ code: 'X', type: 'hədiyyə' }, 1000, day), hasCode('COUPON'));
  });
});
