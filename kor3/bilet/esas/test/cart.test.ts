import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { makeApp, START } from './helpers.ts';

describe('səbət', () => {
  it('yerlər əlavə olunur və cəmi hesablanır', async () => {
    const app = makeApp();
    await app.makeEvent();
    const id = await app.openCart();
    const { data } = await app.api('POST', `/api/carts/${id}/seats`, { seats: ['B-1', 'B-2'] });
    assert.deepEqual(data.items.map((item: any) => item.label), ['B-1', 'B-2']);
    assert.equal(data.subtotalCents, 6000);
    assert.equal(data.total, '63.00 AZN');
  });

  it('tutulmuş yer başqasına verilmir və hansı olduğu deyilir', async () => {
    const app = makeApp();
    await app.makeEvent();
    await app.openCart('yaz-konserti', ['B-2']);
    const other = await app.openCart();
    const { status, data } = await app.api('POST', `/api/carts/${other}/seats`, { seats: ['B-1', 'B-2'] });
    assert.equal(status, 409);
    assert.equal(data.error.message, 'Bu yerlər artıq tutulub: B-2');
  });

  it('biri alınmasa, heç bir yer tutulmur', async () => {
    const app = makeApp();
    await app.makeEvent();
    await app.openCart('yaz-konserti', ['B-2']);
    const other = await app.openCart('yaz-konserti', ['B-1', 'B-2']);
    assert.deepEqual((await app.api('GET', `/api/carts/${other}`)).data.items, []);
    assert.equal((await app.api('GET', '/api/events/yaz-konserti')).data.freeSeats, 43);
  });

  it('bir səbətdə səkkizdən çox yer olmur', async () => {
    const app = makeApp();
    await app.makeEvent();
    const id = await app.openCart('yaz-konserti', ['B-1', 'B-2', 'B-3', 'B-4', 'B-5', 'B-6', 'B-7']);
    const { status, data } = await app.api('POST', `/api/carts/${id}/seats`, { seats: ['C-1', 'C-2'] });
    assert.equal(status, 422);
    assert.match(data.error.message, /8/);
  });

  it('eyni yer iki dəfə sayılmır', async () => {
    const app = makeApp();
    await app.makeEvent();
    const id = await app.openCart('yaz-konserti', ['B-1']);
    const { data } = await app.api('POST', `/api/carts/${id}/seats`, { seats: ['B-1', 'B-3', 'B-3'] });
    assert.deepEqual(data.items.map((item: any) => item.label), ['B-1', 'B-3']);
  });

  it('çıxarılan yer yenidən satışa qayıdır', async () => {
    const app = makeApp();
    await app.makeEvent();
    const id = await app.openCart('yaz-konserti', ['B-1', 'B-2']);
    const { data } = await app.api('DELETE', `/api/carts/${id}/seats`, { seat: 'B-1' });
    assert.deepEqual(data.items.map((item: any) => item.label), ['B-2']);
    const other = await app.openCart();
    assert.equal((await app.api('POST', `/api/carts/${other}/seats`, { seats: ['B-1'] })).status, 200);
  });
});

describe('yerin özü seçilməsi', () => {
  it('balkonda dörd yer sıranın əvvəlindən verilir', async () => {
    const app = makeApp();
    await app.makeEvent();
    const id = await app.openCart();
    const { data } = await app.api('POST', `/api/carts/${id}/pick`, { count: 4, zone: 'balkon' });
    assert.deepEqual(data.items.map((item: any) => item.label), ['D-1', 'D-2', 'D-3', 'D-4']);
  });

  it('böyük qrup keçidin o biri tərəfində bir yerdə oturur', async () => {
    const app = makeApp();
    await app.makeEvent();
    const id = await app.openCart();
    const { data } = await app.api('POST', `/api/carts/${id}/pick`, { count: 6, zone: 'balkon' });
    assert.deepEqual(data.items.map((item: any) => item.label), ['D-6', 'D-7', 'D-8', 'D-9', 'D-10', 'D-11']);
  });

  it('yan-yana yer yoxdursa, səbəbi deyilir', async () => {
    const app = makeApp();
    await app.makeEvent();
    const id = await app.openCart();
    const { status, data } = await app.api('POST', `/api/carts/${id}/pick`, { count: 7, zone: 'vip' });
    assert.equal(status, 409);
    assert.equal(data.error.message, 'Yan-yana 7 boş yer yoxdur');
  });
});

describe('saxlama vaxtı', () => {
  it('on dəqiqə tamam olanda yer başqasına açılır', async () => {
    const app = makeApp();
    await app.makeEvent();
    await app.openCart('yaz-konserti', ['B-1']);
    app.wait(9);
    await app.tick();
    assert.equal((await app.api('GET', '/api/events/yaz-konserti')).data.freeSeats, 43);
    app.wait(1);
    await app.tick();
    assert.equal((await app.api('GET', '/api/events/yaz-konserti')).data.freeSeats, 44);
  });

  it('vaxtı bitən səbət açılmır', async () => {
    const app = makeApp();
    await app.makeEvent();
    const id = await app.openCart('yaz-konserti', ['B-1']);
    app.wait(10);
    const { status, data } = await app.api('GET', `/api/carts/${id}`);
    assert.equal(status, 410);
    assert.equal(data.error.message, 'Səbətin vaxtı bitib');
  });

  it('uzadılan səbət beş dəqiqə artıq qalır', async () => {
    const app = makeApp();
    await app.makeEvent();
    const id = await app.openCart('yaz-konserti', ['B-1']);
    const { data } = await app.api('POST', `/api/carts/${id}/extend`);
    assert.equal(Date.parse(data.expiresAt) - Date.parse(START), 15 * 60_000);
    app.wait(14);
    await app.tick();
    assert.equal((await app.api('GET', `/api/carts/${id}`)).data.items.length, 1);
  });

  it('saytın göstərdiyi vaxt səbətin əsl vaxtıdır', async () => {
    const app = makeApp();
    await app.makeEvent();
    const { data: cart } = await app.api('POST', '/api/carts', { eventId: 'yaz-konserti' });
    const { data: config } = await app.api('GET', '/api/config');
    assert.equal(config.holdMinutes * 60_000, Date.parse(cart.expiresAt) - Date.parse(START));
  });
});
