'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openShop, hasCode } = require('./helpers/shop');

const stockOf = (shop, name) => shop.app.store.get('products', shop.goods[name].id).stock;
const back = (shop, sale, line, qty) => shop.app.returns.create(sale.no, [{ line, qty }], shop.staff.Rəşad);

describe('anbar', () => {
  it('satılan mal qalıqdan çıxılır, qaytarılan geri yazılır', async () => {
    const shop = await openShop();
    const sale = shop.sell([['sud', 3], ['pendir', 0.355]]);
    assert.equal(stockOf(shop, 'sud'), 37);
    assert.equal(stockOf(shop, 'pendir'), 11.645);
    back(shop, sale, 0, 2);
    assert.equal(stockOf(shop, 'sud'), 39);
  });

  it('malın hərəkətləri səbəbi və sənədi ilə qalır', async () => {
    const shop = await openShop();
    const sale = shop.sell([['sud', 3]]);
    const ret = back(shop, sale, 0, 1);
    const moves = shop.app.stock.history(shop.goods.sud.id).map(m => [m.kind, m.qty, m.ref]);
    assert.deepEqual(moves, [['sale', -3, sale.no], ['return', 1, ret.no]]);
  });

  it('qalığı bitən mal da satılır', async () => {
    const shop = await openShop();
    shop.sell([['qehve', 5]]);
    assert.equal(stockOf(shop, 'qehve'), -1);
  });

  it('mal azalanda kassirə adı deyilir', async () => {
    const shop = await openShop();
    const token = shop.login('Aysel');
    await shop.run(token, 'scan', { code: shop.goods.qehve.barcode });
    await shop.run(token, 'scan', { code: shop.goods.sud.barcode });
    const res = await shop.run(token, 'sale.pay', { payments: [{ type: 'card', amount: 64760 }] });
    assert.deepEqual(res.low, ['Qəhvə maşını']);
  });
});

describe('mal qəbulu', () => {
  it('tanınan malın sayı artır və qiyməti təzələnir', async () => {
    const shop = await openShop();
    const res = shop.app.stock.receive('4760001000022;Süd 1 l;Süd məhsulları;24;2,30\n', 'QF-1');
    assert.deepEqual(res, { added: 0, updated: 1, errors: [] });
    assert.equal(stockOf(shop, 'sud'), 64);
    assert.equal(shop.cart([['sud', 2]]).total(), 460);
  });

  it('siyahıdakı yeni mal kataloqa əlavə olunur və satılır', async () => {
    const shop = await openShop();
    const token = shop.login('Nərgiz');
    const res = await shop.run(token, 'stock.receive', {
      csv: '4006381333931;Qələm;Dəftərxana;50;1.20\r\n00456;Alma;Meyvə;30,5;1.80'
    });
    assert.deepEqual(res, { added: 2, updated: 0, errors: [] });
    await shop.run(token, 'scan', { code: '4006381333931' });
    const { cart } = await shop.run(token, 'scan', { code: '2200456010006' });
    assert.deepEqual(cart.lines.map(l => [l.name, l.sum]), [['Qələm', '1.20'], ['Alma', '1.80']]);
  });

  it('səhv sətirlər nömrəsi ilə deyilir, qalanı qəbul olunur', async () => {
    const shop = await openShop();
    const res = shop.app.stock.receive([
      '4760001000022;Süd 1 l;Süd məhsulları;yox;2.30',
      '4760001000015;Çörək;Çörək;10;0.80',
      '',
      '4760001000039;Şokolad südlü;Şirniyyat;5;pulsuz'
    ].join('\n'));
    assert.deepEqual(res.errors, [1, 4]);
    assert.equal(stockOf(shop, 'corek'), 110);
    assert.equal(stockOf(shop, 'sokolad'), 30);
  });
});

describe('jurnal', () => {
  const journal = shop => shop.app.store.find('audit').map(row => row.text);

  it('satış, növbə və qiymət dəyişikliyi jurnala yazılır', async () => {
    const shop = await openShop();
    const sale = shop.sell([['sud', 1]]);
    shop.app.catalog.setPrice(shop.goods.sud.id, 250, shop.staff.Nərgiz.id);
    await new Promise(resolve => shop.app.shifts.close(5210, resolve));
    const rows = journal(shop);
    assert.equal(rows.length, 4);
    assert.match(rows[0], /Növbə 1 açıldı.*50\.00/);
    assert.ok(rows[1].includes(sale.no) && rows[1].includes('2.10'));
    assert.match(rows[2], /Süd 1 l: 2\.10 → 2\.50/);
    assert.match(rows[3], /Növbə 1 bağlandı.*52\.10/);
  });

  it('qaytarma kimin etdiyi ilə jurnala yazılır', async () => {
    const shop = await openShop();
    const sale = shop.sell([['sud', 2]]);
    const ret = back(shop, sale, 0, 1);
    const row = shop.app.store.find('audit').pop();
    assert.ok(row.text.includes('Qaytarma ' + ret.no), row.text);
    assert.ok(row.text.includes(sale.no));
    assert.equal(row.who, shop.staff.Rəşad.id);
  });

  it('alınmayan qiymət dəyişikliyi jurnala düşmür', async () => {
    const shop = await openShop();
    const before = journal(shop).length;
    assert.throws(() => shop.app.catalog.setPrice(shop.goods.sud.id, 0, 1), hasCode('BAD_INPUT'));
    assert.equal(journal(shop).length, before);
  });
});
