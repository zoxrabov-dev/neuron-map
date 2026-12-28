'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openShop, hasCode } = require('./helpers/shop');
const reports = require('../server/reports');

const card = amount => [{ type: 'card', amount }];

describe('hesabat', () => {
  it('günlük satış qaytarmanı çıxır', async () => {
    const shop = await openShop();
    const sale = shop.sell([['sud', 3]]);
    shop.sell([['corek', 1]]);
    shop.app.returns.create(sale.no, [{ line: 0, qty: 1 }], shop.staff.Rəşad);
    const report = reports.run(shop.app, 'daily');
    assert.deepEqual(report.rows, [{ day: '2026-12-27', receipts: 2, sales: 700, refunds: 210, net: 490 }]);
    assert.equal(report.totals.net, 490);
  });

  it('gecə və axşam satışları öz gününə düşür', async () => {
    const shop = await openShop({ now: new Date(2026, 11, 26, 1, 15, 0) });
    shop.sell([['corek', 1]]);
    shop.wait({ hours: 22 });
    shop.sell([['corek', 1]]);
    shop.wait({ hours: 2 });
    shop.sell([['corek', 1]]);
    const days = (from, to) => reports.run(shop.app, 'daily', from, to).rows.map(r => [r.day, r.receipts]);
    assert.deepEqual(days('2026-12-26', '2026-12-27'), [['2026-12-26', 2], ['2026-12-27', 1]]);
    assert.deepEqual(days('2026-12-26'), [['2026-12-26', 2]]);
  });

  it('kassirlər satdığı məbləğə görə düzülür', async () => {
    const shop = await openShop();
    shop.sell([['corek', 1]], null, 'Aysel');
    shop.sell([['corek', 1]], null, 'Aysel');
    shop.sell([['sud', 5]], null, 'Rəşad');
    const { rows } = reports.run(shop.app, 'cashier');
    assert.deepEqual(rows, [
      { name: 'Rəşad', receipts: 1, total: 1050 },
      { name: 'Aysel', receipts: 2, total: 140 }
    ]);
  });

  it('mallar üzrə say və məbləğ toplanır', async () => {
    const shop = await openShop();
    shop.sell([['pendir', 0.1], ['sud', 1]]);
    shop.sell([['pendir', 0.2]]);
    const { rows } = reports.run(shop.app, 'product');
    assert.deepEqual(rows, [
      { name: 'Pendir ağ', qty: 0.3, total: 387 },
      { name: 'Süd 1 l', qty: 1, total: 210 }
    ]);
  });

  it('ƏDV qiymətin içindən çıxarılır, qruplar üzrə', async () => {
    const shop = await openShop();
    shop.sell([['sud', 1], ['corek', 1], ['pendir', 1]]);
    shop.sell([['sokolad', 1]]);
    const { rows } = reports.run(shop.app, 'vat');
    assert.deepEqual(rows, [
      { group: 'A', rate: 18, turnover: 555, vat: 85 },
      { group: 'B', rate: 8, turnover: 1290, vat: 96 },
      { group: 'C', rate: 0, turnover: 70, vat: 0 }
    ]);
  });

  it('anbar qalığında bütün mallar var', async () => {
    const shop = await openShop();
    for (let i = 0; i < 80; i++) {
      shop.app.catalog.add({ name: 'Tərəvəz ' + i, barcode: String(10000 + i), price: 150, unit: 'kq', stock: 2 });
    }
    const report = reports.run(shop.app, 'stock');
    assert.equal(report.rows.length, 86);
    assert.equal(report.totals.value, 80 * 300 + 7000 + 8400 + 10350 + 10000 + 258200 + 15480);
  });

  it('çəkili malın qalıq dəyəri qəpiyə yuvarlaqlaşır', async () => {
    const shop = await openShop();
    shop.sell([['pendir', 0.352]]);
    const row = reports.run(shop.app, 'stock').rows.find(r => r.name === 'Pendir ağ');
    assert.equal(row.stock, 11.648);
    assert.equal(row.value, 15026);
  });

  it('satış olmayan gün boş hesabat verir, tanınmayan hesabat xəta verir', async () => {
    const shop = await openShop();
    shop.sell([['sud', 1]]);
    const empty = reports.run(shop.app, 'product', '2026-12-25', '2026-12-26');
    assert.deepEqual(empty.rows, []);
    assert.equal(empty.totals.total, 0);
    assert.throws(() => reports.run(shop.app, 'hava'), hasCode('NOT_FOUND'));
  });
});

describe('Excel faylı', () => {
  it('ayırıcı və dırnaq olan ad cədvəli pozmur', async () => {
    const shop = await openShop();
    shop.goods.sirab = shop.app.catalog.add({ name: 'Şirab "Nar"; 1 l', barcode: '4006381333931', price: 320 });
    shop.sell([['sirab', 1]]);
    const lines = reports.toCsv(reports.run(shop.app, 'product')).split('\r\n');
    assert.equal(lines[0], 'Mal;Say;Məbləğ');
    assert.equal(lines[1], '"Şirab ""Nar""; 1 l";1;3,20');
  });

  it('böyük məbləğ də Excel üçün ədəd olaraq qalır', async () => {
    const shop = await openShop();
    shop.sell([['qehve', 2], ['pendir', 0.5]], card(129745));
    const lines = reports.toCsv(reports.run(shop.app, 'product')).trim().split('\r\n').slice(1);
    const numbers = lines.map(l => l.split(';').slice(1).map(v => Number(v.replace(',', '.'))));
    assert.deepEqual(numbers, [[2, 1291], [0.5, 6.45]]);
  });

  it('müdir faylı günün adı ilə yükləyir', async () => {
    const shop = await openShop();
    shop.sell([['sud', 1]]);
    const res = await shop.run(shop.login('Nərgiz'), 'report.csv', { name: 'daily' });
    assert.match(res.file, /2026-12-27\.csv$/);
    assert.match(res.body, /2026-12-27;1;2,10;0,00;2,10/);
  });
});
