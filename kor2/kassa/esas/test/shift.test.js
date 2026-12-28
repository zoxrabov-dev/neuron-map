'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { openShop, tempDir, hasCode } = require('./helpers/shop');

const cash = amount => ({ type: 'cash', amount });
const card = amount => ({ type: 'card', amount });

function close(shop, counted) {
  return new Promise((resolve, reject) => {
    shop.app.shifts.close(counted, (err, result) => (err ? reject(err) : resolve(result)));
  });
}

// "Nağd      12.00" → "12.00"
function line(text, name) {
  const row = text.split('\n').find(l => l.startsWith(name + ' '));
  return row && row.slice(name.length).trim();
}

describe('növbə', () => {
  it('eyni vaxtda bir növbə açıq olur', async () => {
    const shop = await openShop();
    assert.throws(() => shop.app.shifts.open(shop.staff.Rəşad, 0), hasCode('SHIFT_OPEN'));
    await close(shop, 5000);
    assert.equal(shop.app.shifts.current(), null);
    shop.app.shifts.open(shop.staff.Rəşad, 3000);
    assert.equal(shop.app.shifts.current().cashierId, shop.staff.Rəşad.id);
  });

  it('kassadakı pul yazılmadan növbə açılmır', async () => {
    const shop = await openShop({ shift: false });
    assert.throws(() => shop.app.shifts.open(shop.staff.Aysel, NaN), hasCode('BAD_INPUT'));
    await assert.rejects(close(shop, 100), hasCode('NO_SHIFT'));
  });

  it('bağlananda günün satışları ehtiyat nüsxəyə düşür', async t => {
    const shop = await openShop({ dir: tempDir(t) });
    shop.sell([['sud', 2]]);
    shop.sell([['corek', 1]]);
    await close(shop, 5490);
    const copy = path.join(shop.dir, 'backup', '2026-12-27', 'sales.json');
    assert.deepEqual(JSON.parse(fs.readFileSync(copy, 'utf8')).map(s => s.total), [420, 70]);
    await shop.close();
  });
});

describe('Z-hesabat', () => {
  it('ödəniş növləri və qalıq ayrıca hesablanır', async () => {
    const shop = await openShop();
    shop.sell([['sud', 2]], [cash(1000)]);
    shop.sell([['qehve', 1]], [cash(4550), card(60000)]);
    shop.sell([['corek', 1]], [{ type: 'gift', amount: 70 }]);
    const { text, summary } = await close(shop, 9970);
    assert.equal(summary.expected, 5000 + 420 + 4550);
    assert.equal(line(text, 'Nağd'), '49.70');
    assert.equal(line(text, 'Kart'), '600.00');
    assert.equal(line(text, 'Hədiyyə kartı'), '0.70');
    assert.equal(line(text, 'Kassada olmalı'), '99.70');
    assert.equal(line(text, 'Fərq'), '0.00');
  });

  it('çek sayı və satış cəmi yazılır', async () => {
    const shop = await openShop();
    shop.sell([['sud', 1]]);
    shop.sell([['corek', 2]]);
    shop.sell([['sokolad', 1]]);
    const { text } = await close(shop, 5695);
    assert.equal(line(text, 'Çek sayı'), '3');
    assert.equal(line(text, 'Satış'), '6.95');
  });

  it('qaytarma kassadan və endirimdən çıxılır', async () => {
    const shop = await openShop();
    const cart = shop.cart([['sokolad', 2]]);
    cart.addCoupon(shop.coupon({ code: 'Y20', type: 'percent', value: 20 }));
    const sale = shop.sell(cart);
    shop.app.returns.create(sale.no, [{ line: 0, qty: 1 }], shop.staff.Rəşad);
    const { text } = await close(shop, 5276);
    assert.equal(line(text, 'Endirim'), '0.69');
    assert.equal(line(text, 'Qaytarma sayı'), '1');
    assert.equal(line(text, 'Qaytarılan'), '2.76');
    assert.equal(line(text, 'Kassada olmalı'), '52.76');
  });

  it('karta satılan mal karta qaytarılır, kassadakı pul dəyişmir', async () => {
    const shop = await openShop();
    const sale = shop.sell([['sud', 2]], [card(420)]);
    shop.app.returns.create(sale.no, [{ line: 0, qty: 1 }], shop.staff.Rəşad);
    const { summary } = await close(shop, 5000);
    assert.equal(summary.card, 210);
    assert.equal(summary.expected, 5000);
  });

  it('böyük fərqdə xəbərdarlıq çıxır, xırda fərqdə çıxmır', async () => {
    const shop = await openShop();
    const small = await close(shop, 4950);
    assert.equal(line(small.text, 'Fərq'), '-0.50');
    assert.doesNotMatch(small.text, /DİQQƏT/);
    shop.app.shifts.open(shop.staff.Aysel, 5000);
    assert.match((await close(shop, 4000)).text, /DİQQƏT/);
  });

  it('Z-hesabat çekin eni ilə eyni enə düzülür', async () => {
    const shop = await openShop();
    const receipt = shop.app.receipts.render(shop.sell([['sud', 1]]));
    const { text } = await close(shop, 5210);
    const widest = s => Math.max(...s.split('\n').filter(l => /\d\.\d\d$/.test(l)).map(l => l.length));
    assert.equal(widest(text), widest(receipt));
  });

  it('hər növbə yalnız öz satışlarını sayır', async () => {
    const shop = await openShop();
    shop.sell([['sud', 1]]);
    await close(shop, 5210);
    shop.app.shifts.open(shop.staff.Rəşad, 1000);
    shop.sell([['corek', 1]]);
    const { text } = await close(shop, 1070);
    assert.equal(line(text, 'Çek sayı'), '1');
    assert.equal(line(text, 'Satış'), '0.70');
  });
});
