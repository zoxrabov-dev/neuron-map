'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { tempDir } = require('./helpers/shop');
const { Store } = require('../server/db/store');
const backup = require('../server/db/backup');

const call = fn => new Promise((resolve, reject) => fn((err, value) => (err ? reject(err) : resolve(value))));

describe('baza', () => {
  it('əlavə edilən sətir nömrə alır və tapılır', () => {
    const store = new Store();
    const row = store.insert('coupons', { code: 'A', type: 'fixed' });
    store.insert('coupons', { code: 'B', type: 'percent' });
    assert.equal(store.get('coupons', row.id).code, 'A');
    assert.equal(store.findOne('coupons', { code: 'B' }).type, 'percent');
    assert.equal(store.find('coupons', c => c.code > 'A').length, 1);
  });

  it('cədvəldə olmayan sütun yazılmır', () => {
    const store = new Store();
    const row = store.insert('coupons', { code: 'A', rəng: 'qırmızı' });
    store.update('coupons', row.id, { value: 5, ölçü: 3 });
    assert.deepEqual(store.get('coupons', row.id), { id: row.id, code: 'A', value: 5 });
  });

  it('silinəndən sonra yeni sətir köhnə nömrəni təkrarlamır', () => {
    const store = new Store();
    const first = store.insert('parked', { title: 'bir' });
    const second = store.insert('parked', { title: 'iki' });
    assert.equal(store.remove('parked', first.id).title, 'bir');
    const third = store.insert('parked', { title: 'üç' });
    assert.notEqual(third.id, second.id);
    assert.equal(store.get('parked', second.id).title, 'iki');
    assert.equal(store.remove('parked', 99), null);
  });

  it('bağlanıb açılanda məlumat qalır', async t => {
    const dir = tempDir(t);
    const store = new Store(dir);
    await call(cb => store.open(cb));
    store.insert('products', { name: 'Süd', price: 210 });
    store.insert('products', { name: 'Çay', price: 480 });
    store.update('products', 1, { price: 230 });
    await call(cb => store.close(cb));

    const again = new Store(dir);
    await call(cb => again.open(cb));
    assert.deepEqual(again.find('products').map(p => [p.name, p.price]), [['Süd', 230], ['Çay', 480]]);
  });

  it('yazı gedərkən edilən dəyişiklik də diskə düşür', async t => {
    const dir = tempDir(t);
    const store = new Store(dir);
    await call(cb => store.open(cb));
    store.insert('products', { name: 'Süd' });
    store.flush();
    store.insert('products', { name: 'Çay' });
    await call(cb => store.close(cb));
    const again = new Store(dir);
    await call(cb => again.open(cb));
    assert.deepEqual(again.find('products').map(p => p.name), ['Süd', 'Çay']);
  });

  it('korlanmış fayl açılışda xəta verir', async t => {
    const dir = tempDir(t);
    fs.writeFileSync(path.join(dir, 'sales.json'), '[{"id":1,');
    await assert.rejects(call(cb => new Store(dir).open(cb)), /sales\.json/);
  });
});

describe('ehtiyat nüsxə', () => {
  it('son nüsxə bazanı geri qaytarır', async t => {
    const dir = tempDir(t);
    fs.writeFileSync(path.join(dir, 'products.json'), '[{"id":1,"name":"Süd"}]');
    await call(cb => backup.run(dir, '2026-12-26', 5, cb));
    fs.writeFileSync(path.join(dir, 'products.json'), '[{"id":1,"name":"Kefir"}]');
    await call(cb => backup.run(dir, '2026-12-27', 5, cb));
    fs.writeFileSync(path.join(dir, 'products.json'), 'xarab');

    assert.equal(await backup.restoreLast(dir), '2026-12-27');
    assert.match(fs.readFileSync(path.join(dir, 'products.json'), 'utf8'), /Kefir/);
  });

  it('yalnız son günlərin nüsxəsi saxlanır', async t => {
    const dir = tempDir(t);
    fs.writeFileSync(path.join(dir, 'products.json'), '[]');
    for (const day of ['2026-12-31', '2027-01-01', '2026-12-30', '2027-01-02']) {
      await call(cb => backup.run(dir, day, 2, cb));
    }
    assert.deepEqual(await call(cb => backup.list(dir, cb)), ['2027-01-01', '2027-01-02']);
  });

  it('nüsxə yoxdursa bərpa xəta verir', async t => {
    await assert.rejects(backup.restoreLast(tempDir(t)), /yoxdur/);
  });
});
