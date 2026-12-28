'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openShop, hasCode } = require('./helpers/shop');

const cash = amount => ({ type: 'cash', amount });
const card = amount => ({ type: 'card', amount });

describe('ödəniş', () => {
  it('nağd ödənişin qalığı hesablanır', async () => {
    const shop = await openShop();
    const sale = shop.sell([['sud', 2]], [cash(1000)]);
    assert.equal(sale.total, 420);
    assert.equal(sale.change, 580);
  });

  it('ödəniş nağd və karta bölünə bilir', async () => {
    const shop = await openShop();
    const sale = shop.sell([['qehve', 1]], [cash(5000), card(59550)]);
    assert.equal(sale.change, 0);
    assert.deepEqual(sale.payments.map(p => p.type), ['cash', 'card']);
  });

  it('ödəniş çatmayanda satış olmur, səbət qalır', async () => {
    const shop = await openShop();
    const cart = shop.cart([['sud', 2]]);
    assert.throws(() => shop.sell(cart, [cash(400)]), hasCode('LOW_PAYMENT'));
    assert.equal(cart.lines.length, 1);
    assert.equal(shop.app.store.find('sales').length, 0);
  });

  it('kartdan artıq pul çıxılıb nağd qaytarılmır', async () => {
    const shop = await openShop();
    assert.throws(() => shop.sell([['sud', 1]], [card(500)]), hasCode('BAD_INPUT'));
  });

  it('naməlum ödəniş növü və boş səbət rədd edilir', async () => {
    const shop = await openShop();
    assert.throws(() => shop.sell([['sud', 1]], [{ type: 'borc', amount: 210 }]), hasCode('BAD_INPUT'));
    assert.throws(() => shop.sell([], [cash(100)]), hasCode('EMPTY_CART'));
  });

  it('növbə açılmayıbsa satış olmur', async () => {
    const shop = await openShop({ shift: false });
    assert.throws(() => shop.sell([['sud', 1]]), hasCode('NO_SHIFT'));
  });
});

describe('satış yazısı', () => {
  it('satılan mallar və endirim yazıda qalır, səbət növbəti müştəriyə boşalır', async () => {
    const shop = await openShop();
    const cart = shop.cart([['sud', 2], ['corek', 1]]);
    cart.addCoupon(shop.coupon({ code: 'Y10', type: 'percent', value: 10 }));
    const { id } = shop.sell(cart);
    const sale = shop.app.store.get('sales', id);
    assert.deepEqual(sale.lines.map(l => [l.name, l.qty, l.sum]), [['Süd 1 l', 2, 378], ['Çörək', 1, 63]]);
    assert.equal(sale.discount, 49);
    assert.equal(sale.total, 441);
    assert.ok(cart.isEmpty());
  });

  it('çeklər gün ərzində ardıcıl nömrələnir', async () => {
    const shop = await openShop();
    const nos = [1, 2, 3].map(() => shop.sell([['corek', 1]]).no);
    assert.deepEqual(nos.map(no => Number(no.split('-').pop())), [1, 2, 3]);
    assert.equal(new Set(nos).size, 3);
  });

  it('yeni gündə nömrə yenidən birdən başlayır və təkrarlanmır', async () => {
    const shop = await openShop();
    const today = [1, 2].map(() => shop.sell([['corek', 1]]).no);
    shop.wait({ days: 1 });
    const next = shop.sell([['corek', 1]]).no;
    assert.equal(Number(next.split('-').pop()), 1);
    assert.ok(!today.includes(next));
  });

  it('kupon satışdan sonra işlənmiş sayılır', async () => {
    const shop = await openShop();
    const token = shop.login('Aysel');
    shop.coupon({ code: '9800000000205', type: 'fixed', value: 50, limit: 1 });
    await shop.run(token, 'scan', { code: '4760001000022' });
    await shop.run(token, 'scan', { code: '9800000000205' });
    const done = await shop.run(token, 'sale.pay', { payments: [cash(160)] });
    assert.equal(done.change, '0.00');
    await shop.run(token, 'scan', { code: '4760001000022' });
    await assert.rejects(shop.run(token, 'scan', { code: '9800000000205' }), hasCode('COUPON'));
  });
});

describe('son çeklər', () => {
  it('ən təzə çek birincidir', async () => {
    const shop = await openShop();
    const token = shop.login('Aysel');
    const nos = [1, 2, 3].map(() => shop.sell([['corek', 1]]).no);
    const rows = await shop.run(token, 'sale.last', { count: 2 });
    assert.deepEqual(rows.map(r => r.no), [nos[2], nos[1]]);
  });

  it('siyahıya baxandan sonra növbəti çekin nömrəsi davam edir', async () => {
    const shop = await openShop();
    const token = shop.login('Aysel');
    const before = [1, 2, 3].map(() => shop.sell([['corek', 1]]).no);
    await shop.run(token, 'sale.last');
    const next = shop.sell([['corek', 1]]).no;
    assert.ok(!before.includes(next), next);
    assert.equal(Number(next.split('-').pop()), 4);
  });
});
