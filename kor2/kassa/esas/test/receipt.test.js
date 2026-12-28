'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { openShop, tempDir } = require('./helpers/shop');

const WIDTH = 40;
const cash = amount => ({ type: 'cash', amount });

// Çap faylı satışdan sonra arxada yazılır
async function printedFile(shop, no) {
  const root = path.join(shop.dir, 'receipts');
  for (let i = 0; i < 200; i++) {
    const names = fs.existsSync(root) ? fs.readdirSync(root, { recursive: true }) : [];
    const name = names.find(n => path.basename(n) === no + '.txt');
    const body = name && fs.readFileSync(path.join(root, name), 'utf8');
    if (body) return body;
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  throw new Error('Çek faylı yazılmadı: ' + no);
}

test('çekdə mallar, yekun, ödəniş və qalıq yazılır', async () => {
  const shop = await openShop();
  const text = shop.app.receipts.render(shop.sell([['sud', 2], ['pendir', 0.355]], [cash(1000)]));
  assert.match(text, /Süd 1 l\n {2}2 əd x 2\.10 +4\.20\n/);
  assert.match(text, /Pendir ağ\n {2}0\.355 kq x 12\.90 +4\.58\n/);
  assert.match(text, /YEKUN +8\.78\n/);
  assert.match(text, /Nağd +10\.00\n/);
  assert.match(text, /Qalıq +1\.22\n/);
});

test('çekin başlığında mağaza, nömrə, kassir və satış vaxtı var', async () => {
  const shop = await openShop({ now: new Date(2026, 11, 27, 1, 5, 9) });
  const sale = shop.sell([['corek', 1]]);
  const text = shop.app.receipts.render(sale);
  assert.match(text, /Bərəkət Market/);
  assert.ok(text.includes('ÇEK № ' + sale.no));
  assert.match(text, /Tarix: 27\.12\.2026 01:05\n/);
  assert.match(text, /Kassir: Aysel\n/);
  assert.doesNotMatch(text, /[{}]|undefined|NaN/);
});

test('endirim ayrıca sətirlə göstərilir', async () => {
  const shop = await openShop();
  const cart = shop.cart([['sokolad', 2]]);
  cart.addCoupon(shop.coupon({ code: 'Y20', type: 'percent', value: 20 }));
  const text = shop.app.receipts.render(shop.sell(cart));
  assert.match(text, / {2}2 əd x 3\.45 +6\.90\n {2}endirim +-1\.38\n/);
  assert.match(text, /YEKUN +5\.52\n/);
});

test('heç bir sətir printerin enindən çıxmır, məbləğlər sağa düzülür', async () => {
  const shop = await openShop();
  shop.goods.uzun = shop.app.catalog.add({
    name: 'Zeytun yağı soyuq sıxılmış, şüşə qabda, 750 ml, İtaliya',
    barcode: '4006381333931',
    price: 2190
  });
  const lines = shop.app.receipts.render(shop.sell([['uzun', 1], ['qehve', 1]])).split('\n');
  assert.ok(lines.every(l => l.length <= WIDTH), lines.find(l => l.length > WIDTH));
  const total = lines.find(l => l.startsWith('YEKUN'));
  assert.equal(total.length, WIDTH);
});

test('növbədəki sıra nömrəsi çap olunan çekdə görünür', async t => {
  const shop = await openShop({ dir: tempDir(t) });
  shop.sell([['corek', 1]]);
  const text = await printedFile(shop, shop.sell([['sud', 1]]).no);
  assert.match(text, /Növbə 1, sıra 2\n/);
  await shop.close();
});

test('köhnə çekin nüsxəsi işarə ilə çıxır, mallar eynidir', async t => {
  const shop = await openShop({ dir: tempDir(t) });
  const token = shop.login('Aysel');
  const sale = shop.sell([['sud', 1]]);
  const original = shop.app.receipts.render(sale);
  await printedFile(shop, sale.no);
  shop.app.catalog.setPrice(shop.goods.sud.id, 999, shop.staff.Nərgiz.id);
  const [mark, ...body] = (await shop.run(token, 'sale.reprint', { no: sale.no })).split('\n');
  assert.match(mark, /NÜSXƏ/);
  assert.equal(body.join('\n'), original);
  await shop.close();
});
