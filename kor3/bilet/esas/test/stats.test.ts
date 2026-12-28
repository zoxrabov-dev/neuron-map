import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ADMIN, makeApp } from './helpers.ts';

async function withSales() {
  const app = makeApp();
  await app.makeEvent();
  await app.buy({ seats: ['B-1', 'B-2'] });
  await app.buy({ seats: ['A-1'] });
  const report = async () => (await app.api('GET', '/admin/events/yaz-konserti/report', undefined, ADMIN)).data;
  return { app, report };
}

describe('günün sayğacları', () => {
  it('satış, qaytarma və giriş kassada görünür', async () => {
    const app = makeApp();
    await app.makeEvent({ at: '2026-05-01T15:00+04:00' });
    await app.makeEvent({ title: 'Caz gecəsi' });
    const first = await app.buy({ seats: ['B-1', 'B-2'] });
    const second = await app.buy({ eventId: 'caz-gecesi', seats: ['A-1'] });
    await app.api('POST', `/api/orders/${second.data.id}/refund`, { email: 'aysel@example.com' });
    await app.api('POST', '/api/gate/yaz-konserti/scan', { code: first.data.tickets[0] });
    const { data } = await app.api('GET', '/admin/today', undefined, ADMIN);
    assert.deepEqual(data, {
      day: '2026-05-01',
      orders: 2,
      seats: 3,
      revenueCents: 12600,
      refundedCents: 6000,
      entered: 1,
    });
  });

  it('yerli gün dəyişəndə sayğac sıfırdan başlayır', async () => {
    const { app } = await withSales();
    app.goTo('2026-05-01T19:59:00.000Z');
    assert.equal((await app.api('GET', '/admin/today', undefined, ADMIN)).data.orders, 2);
    app.goTo('2026-05-01T20:00:00.000Z');
    const { data } = await app.api('GET', '/admin/today', undefined, ADMIN);
    assert.deepEqual([data.day, data.orders], ['2026-05-02', 0]);
  });
});

describe('tədbir hesabatı', () => {
  it('günlük satış yerli günlə bölünür, qaytarılan pul çıxılır', async () => {
    const { app, report } = await withSales();
    app.goTo('2026-05-01T21:00:00.000Z');
    const { data } = await app.buy({ seats: ['C-1'] });
    await app.api('POST', `/api/orders/${data.id}/refund`, { email: 'aysel@example.com' });
    assert.deepEqual((await report()).days, [
      { day: '2026-05-01', orders: 2, cents: 12600 },
      { day: '2026-05-02', orders: 1, cents: 150 },
    ]);
  });

  it('zonalar gəlirə görə düzülür, qaytarılan sifariş sayılmır', async () => {
    const { app, report } = await withSales();
    await app.buy({ seats: ['B-3'] });
    const { data } = await app.buy({ seats: ['D-1', 'D-2'] });
    await app.api('POST', `/api/orders/${data.id}/refund`, { email: 'aysel@example.com' });
    assert.deepEqual((await report()).zones, [
      { zone: 'parter', seats: 3, cents: 9000 },
      { zone: 'vip', seats: 1, cents: 6000 },
    ]);
  });

  it('doluluq bağlanmış yerləri saymır', async () => {
    const { app, report } = await withSales();
    await app.run('seats:block yaz-konserti E-1 E-2 E-3 E-4');
    assert.deepEqual((await report()).occupancy, { sold: 3, total: 40, percent: 8 });
  });

  it('alınmayan ödənişlər ayrıca göstərilir', async () => {
    const { app, report } = await withSales();
    await app.buy({ seats: ['C-1'], token: 'tok_declined' });
    await app.buy({ seats: ['C-2'], token: 'tok_expired' });
    assert.deepEqual((await report()).conversion, { attempts: 4, paid: 2, failed: 2, percent: 50 });
  });

  it('satışı olmayan tədbirin hesabatı boşdur', async () => {
    const app = makeApp();
    await app.makeEvent();
    const { data } = await app.api('GET', '/admin/events/yaz-konserti/report', undefined, ADMIN);
    assert.deepEqual([data.days, data.zones, data.occupancy.percent, data.conversion.percent], [[], [], 0, 0]);
  });
});

describe('mühasib faylı', () => {
  async function bigSales() {
    const app = makeApp();
    await app.makeEvent({ title: 'Opera', price: 100 });
    const orders = [];
    orders.push(await app.buy({ eventId: 'opera', seats: ['A-1', 'A-2', 'A-3', 'A-4'], name: 'Əli; Nigar' }));
    orders.push(await app.buy({ eventId: 'opera', seats: ['D-1'] }));
    const file = (await app.api('GET', '/admin/events/opera/orders.csv', undefined, ADMIN)).text;
    return { app, file, ids: orders.map(({ data }) => data.id as string) };
  }

  it('hər ödənmiş sifariş bir sətirdir', async () => {
    const { file, ids } = await bigSales();
    const lines = file.trimEnd().split('\n');
    assert.equal(lines.length, 3);
    assert.ok(lines[1].startsWith(`${ids[0]};01.05.2026 14:00;"Əli; Nigar";A-1 A-2 A-3 A-4;`));
    assert.ok(lines[2].endsWith(';105.00 AZN;paid'));
  });

  it('dəyişməmiş fayl sifarişlərlə tam tutur', async () => {
    const { app, file } = await bigSales();
    assert.deepEqual(app.get('stats').reconcile('opera', file), { matched: 2, different: [], missing: [] });
  });

  it('dəyişən məbləğ və itən sətir tapılır', async () => {
    const { app, file, ids } = await bigSales();
    const [header, first, second] = file.split('\n');
    const changed = second.replace('105.00', '100.00');
    assert.deepEqual(app.get('stats').reconcile('opera', `${header}\n${changed}\n`), {
      matched: 0,
      different: [ids[1]],
      missing: [ids[0]],
    });
    assert.deepEqual(app.get('stats').reconcile('opera', `${header}\n${first}\n`).missing, [ids[1]]);
  });
});
