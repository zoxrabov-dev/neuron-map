import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createFakeGateway } from '../src/sales/payments.ts';
import { makeApp, START } from './helpers.ts';

const BUYER = { name: 'Aysel Quliyeva', email: 'aysel@example.com' };

describe('ödəniş', () => {
  it('ödənən səbət sifarişə çevrilir, hər yer üçün bilet verilir', async () => {
    const app = makeApp();
    await app.makeEvent();
    const { status, data } = await app.buy({ seats: ['B-1', 'B-2'] });
    assert.equal(status, 201);
    assert.deepEqual(data.seats, ['B-1', 'B-2']);
    assert.equal(data.total, '63.00 AZN');
    assert.equal(new Set(data.tickets).size, 2);
    assert.deepEqual((await app.api('GET', `/api/orders/${data.id}`)).data, data);
  });

  it('kart rədd ediləndə səbəb deyilir və yerlər səbətdə qalır', async () => {
    const app = makeApp();
    await app.makeEvent();
    const id = await app.openCart('yaz-konserti', ['B-1']);
    const { status, data } = await app.api('POST', `/api/carts/${id}/pay`, { ...BUYER, token: 'tok_declined' });
    assert.equal(status, 402);
    assert.equal(data.error.message, 'Kart rədd edildi');
    assert.equal((await app.api('GET', `/api/carts/${id}`)).data.items.length, 1);
    assert.equal((await app.api('POST', `/api/carts/${id}/pay`, { ...BUYER, token: 'tok_ok' })).status, 201);
  });

  it('bank cavab verməyəndə sonra yoxlamaq təklif olunur', async () => {
    const app = makeApp();
    await app.makeEvent();
    const { status, data } = await app.buy({ token: 'tok_timeout' });
    assert.equal(status, 503);
    assert.match(data.error.message, /yenidən yoxlayın/);
  });

  it('boş səbət ödənmir', async () => {
    const app = makeApp();
    await app.makeEvent();
    const { status, data } = await app.buy({ seats: [] });
    assert.equal(status, 409);
    assert.equal(data.error.message, 'Səbət boşdur');
  });

  it('eyni səbət iki dəfə ödənmir', async () => {
    const app = makeApp();
    await app.makeEvent();
    const id = await app.openCart('yaz-konserti', ['B-1']);
    await app.api('POST', `/api/carts/${id}/pay`, { ...BUYER, token: 'tok_ok' });
    const again = await app.api('POST', `/api/carts/${id}/pay`, { ...BUYER, token: 'tok_ok' });
    assert.equal(again.status, 409);
    assert.equal(app.get('payments').balance(), 3150);
  });

  it('son yer satılanda tədbir bağlanır', async () => {
    const app = makeApp();
    const id = await app.makeEvent({ title: 'Monoloq', hall: 'studio' });
    await app.buy({ eventId: id, seats: ['A-1', 'A-2', 'A-3', 'A-4'] });
    const { status, data } = await app.api('POST', '/api/carts', { eventId: id });
    assert.equal(status, 409);
    assert.equal(data.error.message, 'Bütün biletlər satılıb');
  });
});

describe('alıcının sifarişləri', () => {
  it('yazdığı ünvanla bütün ödənmiş sifarişləri tapılır', async () => {
    const app = makeApp();
    await app.makeEvent();
    const email = 'Aysel.Quliyeva@Example.com';
    const first = await app.buy({ seats: ['B-1'], email });
    app.wait(30);
    const second = await app.buy({ seats: ['B-2'], email });
    await app.buy({ seats: ['B-3'], email: 'baska@example.com' });
    const { data } = await app.api('GET', `/api/orders?email=${encodeURIComponent(email)}`);
    assert.deepEqual(data.map((order: any) => order.id), [second.data.id, first.data.id]);
  });

  it('ödənməmiş sifariş siyahıya düşmür', async () => {
    const app = makeApp();
    await app.makeEvent();
    await app.buy({ token: 'tok_declined' });
    assert.deepEqual((await app.api('GET', '/api/orders?email=aysel@example.com')).data, []);
  });
});

describe('bank', () => {
  const bank = () => createFakeGateway({ now: () => new Date(START) });

  it('alınan və qaytarılan pul balansda görünür', () => {
    const { charge, refund, balance } = bank();
    const { id, status } = charge({ token: 'tok_ok', amountCents: 5000, reference: 'x' });
    assert.equal(status, 'succeeded');
    assert.equal(refund(id, 2000), 2000);
    assert.equal(balance(), 3000);
  });

  it('ödəniləndən çoxu qaytarılmır, sıfır məbləğ alınmır', () => {
    const { charge, refund, balance } = bank();
    const { id } = charge({ token: 'tok_ok', amountCents: 5000, reference: 'x' });
    refund(id, 4000);
    assert.throws(() => refund(id, 1001));
    assert.throws(() => charge({ token: 'tok_ok', amountCents: 0, reference: 'y' }));
    assert.equal(balance(), 1000);
  });
});
