'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openShop, hasCode } = require('./helpers/shop');

describe('giriş', () => {
  it('düz PIN ilə girilir, səhv PIN keçmir', async () => {
    const shop = await openShop();
    const id = shop.staff.Aysel.id;
    const res = await shop.run(null, 'login', { id: String(id), pin: '1111' });
    assert.equal(res.user.name, 'Aysel');
    assert.equal((await shop.run(res.token, 'state')).shift.id, 1);
    await assert.rejects(shop.run(null, 'login', { id, pin: '1112' }), hasCode('LOGIN'));
  });

  it('PIN açıq saxlanmır', async () => {
    const shop = await openShop();
    const rows = shop.app.store.find('cashiers');
    assert.ok(rows.every(r => !/1111|2222|3333/.test(r.pin)));
    assert.equal(new Set(rows.map(r => r.pin)).size, 3);
  });

  it('beş səhvdən sonra giriş bağlanır, başqasına mane olmur', async () => {
    const shop = await openShop();
    const { Aysel, Rəşad } = shop.staff;
    for (let i = 0; i < 5; i++) assert.throws(() => shop.app.staff.login(Aysel.id, '0000'), hasCode('LOGIN'));
    assert.throws(() => shop.app.staff.login(Aysel.id, '1111'), hasCode('LOCKED'));
    assert.ok(shop.app.staff.login(Rəşad.id, '2222'));
  });

  it('düz girişdən sonra səhvlər sıfırdan sayılır', async () => {
    const shop = await openShop();
    const id = shop.staff.Aysel.id;
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < 4; i++) assert.throws(() => shop.app.staff.login(id, '0000'), hasCode('LOGIN'));
      assert.ok(shop.app.staff.login(id, '1111'));
    }
  });

  it('15 dəqiqə boş qalanda yenidən giriş istənir, işləyəndə istənmir', async () => {
    const shop = await openShop();
    const token = shop.login('Aysel');
    for (let i = 0; i < 4; i++) {
      shop.wait({ minutes: 10 });
      await shop.run(token, 'state');
    }
    shop.wait({ minutes: 16 });
    await assert.rejects(shop.run(token, 'state'), hasCode('SESSION'));
  });

  it('çıxandan sonra köhnə giriş işləmir', async () => {
    const shop = await openShop();
    const token = shop.login('Aysel');
    await shop.run(token, 'logout');
    await assert.rejects(shop.run(token, 'state'), hasCode('SESSION'));
  });

  it('zəif PIN və tanınmayan rol qəbul edilmir', async () => {
    const shop = await openShop();
    assert.throws(() => shop.app.staff.add({ name: 'Vüqar', role: 'kassir', pin: '12' }), hasCode('BAD_INPUT'));
    assert.throws(() => shop.app.staff.add({ name: 'Vüqar', role: 'qonaq', pin: '1234' }), hasCode('BAD_INPUT'));
  });
});

describe('icazələr', () => {
  it('kassir qaytarma və hesabat aça bilmir, baş kassir aça bilir', async () => {
    const shop = await openShop();
    const sale = shop.sell([['sud', 1]]);
    const kassir = shop.login('Aysel');
    const bas = shop.login('Rəşad');
    const ret = { no: sale.no, items: [{ line: 0, qty: 1 }] };
    await assert.rejects(shop.run(kassir, 'return.create', ret), hasCode('FORBIDDEN'));
    await assert.rejects(shop.run(kassir, 'report.run', { name: 'daily' }), hasCode('FORBIDDEN'));
    assert.equal((await shop.run(bas, 'return.create', ret)).total, '2.10');
    assert.equal((await shop.run(bas, 'report.run', { name: 'daily' })).rows.length, 1);
  });

  it('mal qəbulu yalnız müdirindir', async () => {
    const shop = await openShop();
    const csv = '4760001000022;Süd 1 l;Süd məhsulları;10;2.10';
    await assert.rejects(shop.run(shop.login('Rəşad'), 'stock.receive', { csv }), hasCode('FORBIDDEN'));
    assert.equal((await shop.run(shop.login('Nərgiz'), 'stock.receive', { csv })).updated, 1);
  });

  it('girişsiz heç nə işləmir, tanınmayan əmr deyilir', async () => {
    const shop = await openShop();
    await assert.rejects(shop.run(null, 'scan', { code: '4760001000022' }), hasCode('SESSION'));
    await assert.rejects(shop.run(shop.login('Nərgiz'), 'cart.fly'), hasCode('UNKNOWN_COMMAND'));
  });
});
