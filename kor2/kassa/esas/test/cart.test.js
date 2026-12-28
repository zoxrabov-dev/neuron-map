'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openShop, hasCode } = require('./helpers/shop');
const Cart = require('../server/sales/cart');

describe('səbət', () => {
  it('eyni mal ikinci dəfə vurulanda say artır', async () => {
    const { goods } = await openShop();
    const cart = new Cart();
    cart.add(goods.sud, 1);
    cart.add(goods.corek, 1);
    cart.add(goods.sud, 1);
    assert.deepEqual(cart.lines.map(l => [l.name, l.qty]), [['Süd 1 l', 2], ['Çörək', 1]]);
    assert.equal(cart.total(), 490);
  });

  it('çəkili malın məbləği qəpiyə yuvarlaqlaşır', async () => {
    const shop = await openShop();
    assert.equal(shop.cart([['pendir', 0.355]]).total(), 458);
    assert.equal(shop.cart([['pendir', 0.352]]).total(), 454);
  });

  it('çəkilər toplananda artıq rəqəm qalmır', async () => {
    const { goods } = await openShop();
    const cart = new Cart();
    cart.add(goods.pendir, 0.1);
    cart.add(goods.pendir, 0.2);
    assert.equal(cart.lines[0].qty, 0.3);
    assert.equal(cart.total(), 387);
  });

  it('say dəyişəndə məbləğ yenilənir, sıfır sətri silir', async () => {
    const shop = await openShop();
    const cart = shop.cart([['sud', 1], ['corek', 1]]);
    cart.setQty(0, 5);
    assert.equal(cart.total(), 1120);
    cart.setQty(0, 0);
    assert.deepEqual(cart.lines.map(l => l.name), ['Çörək']);
  });

  it('ədədlə satılan malın sayı tam olmalıdır', async () => {
    const shop = await openShop();
    const cart = shop.cart([['sud', 1], ['pendir', 1]]);
    assert.throws(() => cart.setQty(0, 1.5), hasCode('BAD_INPUT'));
    cart.setQty(1, 1.5);
    assert.equal(cart.lines[1].qty, 1.5);
  });

  it('olmayan sətir üçün xəta verir', async () => {
    const shop = await openShop();
    assert.throws(() => shop.cart([['sud', 1]]).remove(3), hasCode('NOT_FOUND'));
  });

  it('qiyməti dəyişdirilən sətrin üstünə adi qiymətli mal yazılmır', async () => {
    const shop = await openShop();
    const cart = shop.cart([['sokolad', 1]]);
    cart.setPrice(0, 300);
    cart.add(shop.goods.sokolad, 1);
    assert.deepEqual(cart.lines.map(l => [l.price, l.qty]), [[300, 1], [345, 1]]);
    assert.equal(cart.total(), 645);
  });

  it('təmizlənən səbət boşdur', async () => {
    const shop = await openShop();
    const cart = shop.cart([['sud', 2]]);
    cart.addCoupon({ code: 'K', type: 'percent', value: 10 });
    cart.clear();
    assert.ok(cart.isEmpty());
    assert.equal(cart.total(), 0);
    assert.equal(cart.coupons.length, 0);
  });
});

describe('kənara qoyulan səbət', () => {
  async function counter(options) {
    const shop = await openShop(options);
    return { shop, token: shop.login('Aysel') };
  }

  it('mallar və kupon olduğu kimi qayıdır', async () => {
    const { shop, token } = await counter();
    const coupon = shop.coupon({ code: '9800000000106', type: 'percent', value: 10 });
    await shop.run(token, 'scan', { code: '4760001000022' });
    await shop.run(token, 'scan', { code: '2200123003553' });
    const before = (await shop.run(token, 'cart.coupon', { code: coupon.code })).cart;
    const parked = await shop.run(token, 'cart.park', { title: 'Müştəri' });
    assert.equal(parked.cart.lines.length, 0);

    const [row] = await shop.run(token, 'cart.parked');
    assert.equal(row.title, 'Müştəri');
    assert.equal(row.total, before.total);
    const after = (await shop.run(token, 'cart.restore', { id: row.id })).cart;
    assert.deepEqual(after, before);
    assert.deepEqual(await shop.run(token, 'cart.parked'), []);
  });

  it('bir neçə səbətdən seçilən qayıdır', async () => {
    const { shop, token } = await counter();
    const park = async (code, title) => {
      await shop.run(token, 'scan', { code });
      await shop.run(token, 'cart.park', { title });
    };
    await park('4760001000022', 'Süd alan');
    await park('4760001000015', 'Çörək alan');
    let rows = await shop.run(token, 'cart.parked');
    await shop.run(token, 'cart.restore', { id: rows[0].id });
    await shop.run(token, 'cart.park', { title: 'Yenə süd' });
    rows = await shop.run(token, 'cart.parked');
    const bread = rows.find(r => r.title === 'Çörək alan');
    const { cart } = await shop.run(token, 'cart.restore', { id: bread.id });
    assert.deepEqual(cart.lines.map(l => l.name), ['Çörək']);
  });

  it('adsız qoyulan səbət saatı ilə adlanır', async () => {
    const { shop, token } = await counter({ now: new Date(2026, 11, 27, 14, 25, 0) });
    await shop.run(token, 'scan', { code: '4760001000015' });
    await shop.run(token, 'cart.park');
    assert.equal((await shop.run(token, 'cart.parked'))[0].title, 'Səbət 14:25');
  });

  it('dolu səbətin üstünə başqası qaytarılmır', async () => {
    const { shop, token } = await counter();
    await shop.run(token, 'scan', { code: '4760001000022' });
    await shop.run(token, 'cart.park');
    await shop.run(token, 'scan', { code: '4760001000015' });
    const [row] = await shop.run(token, 'cart.parked');
    await assert.rejects(shop.run(token, 'cart.restore', { id: row.id }), hasCode('BAD_INPUT'));
  });
});
