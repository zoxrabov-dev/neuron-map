'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openShop } = require('./helpers/shop');
const { openPage } = require('./helpers/page');

const SUD = '4760001000022';
const COREK = '4760001000015';
const QEHVE = '4760001000046';

async function desk(name, pin, options) {
  const shop = await openShop(options);
  const page = await openPage(shop);
  await page.login(name || 'Aysel', pin || '1111');
  return { shop, page };
}

describe('giriş pəncərəsi', () => {
  it('səhifə açılanda yalnız giriş pəncərəsi görünür', async () => {
    const page = await openPage(await openShop());
    assert.ok(page.visible('login'));
    ['pay', 'receipt', 'return', 'shift', 'reports', 'toast'].forEach(id => assert.ok(!page.visible(id), id));
  });

  it('PIN düz olanda pəncərə bağlanır, ad və növbə yazılır', async () => {
    const { page } = await desk();
    assert.ok(!page.visible('login'));
    assert.equal(page.text('cashier'), 'Aysel');
    assert.equal(page.text('shift-badge'), 'Növbə 1');
  });

  it('səhv PIN-də pəncərə açıq qalır və səbəb yazılır', async () => {
    const { page } = await desk('Aysel', '9999');
    assert.ok(page.visible('login'));
    assert.ok(page.visible('toast'));
    assert.match(page.text('toast'), /PIN/);
  });

  it('çox boş qalanda növbəti əməliyyat girişi qaytarır', async () => {
    const { shop, page } = await desk();
    shop.wait({ minutes: 30 });
    await page.scan(SUD);
    assert.ok(page.visible('login'));
    assert.equal(page.rows('cart-lines').length, 0);
  });
});

describe('səbət ekranı', () => {
  it('skaner malı səbətə salır, yekun yazılır', async () => {
    const { page } = await desk();
    await page.scan(SUD);
    await page.scan('2200123003553');
    assert.deepEqual(page.rows('cart-lines'), [
      ['Süd 1 l', '1', '2.10', '', '2.10'],
      ['Pendir ağ', '0.355 kq', '12.90', '', '4.58']
    ]);
    assert.equal(page.text('total'), '6.68');
  });

  it('iki mal dalbadal oxunanda ikisi də düşür', async () => {
    const { page } = await desk();
    (SUD + '\n' + COREK + '\n').split('').forEach(ch => {
      page.time += 5;
      page.document.dispatchEvent({ type: 'keydown', key: ch === '\n' ? 'Enter' : ch });
    });
    await page.settle();
    assert.deepEqual(page.rows('cart-lines').map(r => r[0]), ['Süd 1 l', 'Çörək']);
  });

  it('əllə yavaş yazılan rəqəm skan sayılmır', async () => {
    const { page } = await desk();
    await page.scan(SUD, 200);
    assert.equal(page.rows('cart-lines').length, 0);
  });

  it('«Səbət boşdur» yazısı yalnız boş səbətdə görünür', async () => {
    const { page } = await desk();
    assert.ok(page.visible('cart-empty'));
    await page.scan(SUD);
    assert.ok(!page.visible('cart-empty'));
    await page.key('Delete');
    assert.ok(page.visible('cart-empty'));
  });

  it('seçilən sətrin sayı dəyişir', async () => {
    const { page } = await desk();
    await page.scan(SUD);
    await page.scan(COREK);
    page.el('cart-lines').children[0].children[1].click();
    await page.settle();
    page.answer('4');
    await page.press('Say');
    assert.deepEqual(page.rows('cart-lines').map(r => r[1]), ['4', '1']);
    assert.equal(page.text('total'), '9.10');
  });

  it('kassir malın qiymətini dəyişə bilmir', async () => {
    const { page } = await desk('Aysel', '1111');
    await page.scan(SUD);
    page.answer('0,50');
    await page.press('Qiymət');
    assert.equal(page.text('total'), '2.10');
    assert.match(page.text('toast'), /icazəniz yoxdur/);
  });

  it('baş kassir malın qiymətini dəyişir', async () => {
    const { page } = await desk('Rəşad', '2222');
    await page.scan(SUD);
    page.answer('1,50');
    await page.press('Qiymət');
    assert.equal(page.text('total'), '1.50');
  });

  it('kupon endirimi ekranda görünür', async () => {
    const { shop, page } = await desk();
    shop.coupon({ code: 'YAZ', type: 'percent', value: 10 });
    await page.scan(SUD);
    page.answer('YAZ');
    await page.press('Kupon');
    assert.equal(page.text('discount'), '0.21');
    assert.equal(page.text('total'), '1.89');
  });

  it('kənara qoyulan səbət siyahıdan qaytarılır', async () => {
    const { page } = await desk();
    await page.scan(SUD);
    page.answer('Kamran');
    await page.key('F4');
    assert.equal(page.rows('cart-lines').length, 0);
    await page.press('Kənardakılar');
    await page.press('Kamran — 2.10');
    assert.equal(page.text('total'), '2.10');
    assert.ok(!page.visible('list'));
  });

  it('adla axtarılan mal səbətə düşür', async () => {
    const { page } = await desk();
    page.answer('corek');
    await page.key('F2');
    await page.press('Çörək — 0.70');
    assert.deepEqual(page.rows('cart-lines').map(r => r[0]), ['Çörək']);
  });
});

describe('ödəniş pəncərəsi', () => {
  it('F9 pəncərəni açır, qalıq yazdıqca hesablanır', async () => {
    const { page } = await desk();
    await page.scan(SUD);
    await page.key('F9');
    assert.ok(page.visible('pay'));
    assert.equal(page.text('pay-due'), '2.10');
    assert.ok(page.el('pay-ok').disabled);
    page.type('pay-cash', '5');
    assert.equal(page.text('pay-change'), '2.90');
    assert.ok(!page.el('pay-ok').disabled);
  });

  it('təsdiqdən sonra çek açılır, səbət boşalır', async () => {
    const { page } = await desk();
    await page.scan(SUD);
    await page.key('F9');
    page.type('pay-cash', '5');
    await page.press('Təsdiq');
    assert.ok(!page.visible('pay'));
    assert.ok(page.visible('receipt'));
    assert.match(page.text('receipt-text'), /Qalıq +2\.90/);
    assert.equal(page.text('total'), '0.00');
    assert.equal(page.rows('cart-lines').length, 0);
  });

  it('min manatdan böyük alış kartla ödənir', async () => {
    const { shop, page } = await desk();
    await page.scan(QEHVE);
    await page.scan(QEHVE);
    await page.key('F9');
    assert.ok(page.visible('pay'));
    await page.press('Hamısı kartla');
    assert.ok(!page.el('pay-ok').disabled);
    await page.press('Təsdiq');
    assert.deepEqual(shop.app.store.last('sales').payments, [{ type: 'card', amount: 129100 }]);
  });

  it('boş səbətdə pəncərə açılmır', async () => {
    const { page } = await desk();
    await page.key('F9');
    assert.ok(!page.visible('pay'));
    assert.match(page.text('toast'), /Səbət boşdur/);
  });

  it('növbə bağlıdırsa ödəniş növbə pəncərəsini açır', async () => {
    const { page } = await desk('Aysel', '1111', { shift: false });
    await page.scan(SUD);
    await page.key('F9');
    page.type('pay-cash', '5');
    await page.press('Təsdiq');
    assert.ok(page.visible('shift'));
    page.type('shift-float', '50');
    await page.press('Aç');
    assert.equal(page.text('shift-badge'), 'Növbə 1');
    await page.press('Təsdiq');
    assert.ok(page.visible('receipt'));
  });

  it('son çek siyahıdan təkrar açılır', async () => {
    const { shop, page } = await desk();
    const { no } = shop.sell([['sud', 1]]);
    await page.press('Son çeklər');
    await page.press(no + ' — 2.10');
    assert.match(page.text('receipt-text'), /NÜSXƏ/);
    assert.ok(page.text('receipt-text').includes(no));
  });

  it('köhnə çek skan ediləndə mal qaytarılır', async () => {
    const { shop, page } = await desk('Rəşad', '2222');
    const sale = shop.sell([['sud', 2], ['corek', 1]]);
    await page.scan(sale.no);
    assert.ok(page.visible('return'));
    page.type('return-qty-0', '1');
    await page.press('Qaytar');
    assert.ok(!page.visible('return'));
    assert.match(page.text('toast'), /2\.10/);
    assert.equal(shop.app.returns.left(sale)[0].qty, 1);
  });
});

describe('növbə və hesabat pəncərəsi', () => {
  it('növbə bağlananda Z-hesabat ekrana çıxır', async () => {
    const { shop, page } = await desk();
    shop.sell([['sud', 1]]);
    await page.key('F8');
    assert.ok(!page.visible('shift-float'));
    page.type('shift-counted', '52,10');
    await page.press('Bağla və Z-hesabat çıxar');
    assert.match(page.text('z-text'), /Kassada olmalı +52\.10/);
    assert.equal(page.text('shift-badge'), 'Növbə bağlıdır');
    assert.ok(page.visible('shift-float'));
  });

  it('siyahıdakı hər hesabat açılır', async () => {
    const { shop, page } = await desk('Nərgiz', '3333');
    shop.sell([['sud', 2]]);
    await page.press('Hesabat');
    for (const option of page.el('report-name').children) {
      const label = option.textContent;
      page.choose('report-name', label);
      page.el('report-rows').innerHTML = '';
      await page.press('Göstər');
      const rows = page.rows('report-rows');
      assert.ok(rows.length >= 3, label);
      assert.ok(rows[1].every(cell => !/undefined|NaN/.test(cell)), label + ': ' + rows[1]);
      assert.equal(rows[rows.length - 1][0], 'Cəmi');
    }
  });

  it('ƏDV hesabatı məbləğləri manatla göstərir', async () => {
    const { shop, page } = await desk('Nərgiz', '3333');
    shop.sell([['sud', 1]]);
    await page.press('Hesabat');
    page.choose('report-name', 'ƏDV');
    await page.press('Göstər');
    assert.deepEqual(page.rows('report-rows').slice(1), [['A', '18', '2.10', '0.32'], ['Cəmi', '', '2.10', '0.32']]);
  });
});
