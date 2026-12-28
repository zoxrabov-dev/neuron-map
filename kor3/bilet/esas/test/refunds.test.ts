import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { refundPolicy } from '../src/sales/refunds.ts';
import { makeApp } from './helpers.ts';

const EMAIL = 'aysel@example.com';

async function bought(options: Record<string, any> = {}) {
  const app = makeApp();
  await app.makeEvent();
  const { data } = await app.buy({ seats: ['B-1', 'B-2'], ...options });
  const refund = (email = EMAIL) => app.api('POST', `/api/orders/${data.id}/refund`, { email });
  return { app, order: data, refund };
}

describe('qaytarma qaydası', () => {
  it('faiz qalan günlərə görə dəyişir', () => {
    const rules = { fullDays: 7, partialDays: 2, partialPercent: 50, keepFee: true };
    const start = '2026-05-20T15:00:00.000Z';
    assert.equal(refundPolicy.percent(rules, '2026-05-13T15:00:00.000Z', start), 100);
    assert.equal(refundPolicy.percent(rules, '2026-05-13T15:01:00.000Z', start), 50);
    assert.equal(refundPolicy.percent(rules, '2026-05-18T15:00:00.000Z', start), 50);
    assert.equal(refundPolicy.percent(rules, '2026-05-18T15:01:00.000Z', start), 0);
  });
});

describe('qaytarma', () => {
  it('vaxtında istənəndə xidmət haqqından başqa hamısı qayıdır', async () => {
    const { app, refund } = await bought();
    const { status, data } = await refund();
    assert.equal(status, 200);
    assert.equal(data.amount, '60.00 AZN');
    assert.equal(app.get('payments').balance(), 300);
  });

  it('tədbirə az qalanda yarısı qayıdır', async () => {
    const { app, order, refund } = await bought();
    app.goTo('2026-05-16T10:00:00.000Z');
    const preview = await app.api('GET', `/api/orders/${order.id}/refund`);
    assert.deepEqual([preview.data.percent, preview.data.amount], [50, '30.00 AZN']);
    assert.equal((await refund()).data.amountCents, 3000);
  });

  it('son iki gündə qaytarma bağlıdır', async () => {
    const { app, refund } = await bought();
    app.goTo('2026-05-19T10:00:00.000Z');
    const { status, data } = await refund();
    assert.equal(status, 409);
    assert.equal(data.error.message, 'Qaytarma vaxtı keçib');
    assert.equal(app.get('payments').balance(), 6300);
  });

  it('başqasının sifarişini qaytarmaq olmur', async () => {
    const { refund } = await bought();
    assert.equal((await refund('ogru@example.com')).status, 403);
  });

  it('eyni sifariş iki dəfə qaytarılmır', async () => {
    const { app, refund } = await bought();
    await refund();
    const again = await refund();
    assert.equal(again.status, 409);
    assert.equal(again.data.error.message, 'Bu sifarişin pulu artıq qaytarılıb');
    assert.equal(app.get('payments').balance(), 300);
  });

  it('istifadə olunmuş biletin pulu qaytarılmır', async () => {
    const app = makeApp();
    await app.makeEvent({ at: '2026-05-01T15:00+04:00' });
    const { data } = await app.buy();
    await app.api('POST', '/api/gate/yaz-konserti/scan', { code: data.tickets[0] });
    const { data: answer } = await app.api('POST', `/api/orders/${data.id}/refund`, { email: EMAIL });
    assert.equal(answer.error.message, 'İstifadə olunmuş biletin pulu qaytarılmır');
  });

  it('qaytarılan yer yenidən satılır və köhnə bilet keçərsiz qalır', async () => {
    const { app, order, refund } = await bought();
    await refund();
    const { data } = await app.buy({ seats: ['B-1'], name: 'Nigar', email: 'nigar@example.com' });
    assert.equal(data.status, 'paid');
    app.goTo('2026-05-20T14:00:00.000Z');
    const scan = (code: string) => app.api('POST', '/api/gate/yaz-konserti/scan', { code });
    assert.equal((await scan(order.tickets[0])).data.allowed, false);
    assert.equal((await scan(data.tickets[0])).data.allowed, true);
  });

  it('satılıb bitmiş tədbirdə yer açılanda satış davam edir', async () => {
    const app = makeApp();
    const id = await app.makeEvent({ title: 'Monoloq', hall: 'studio' });
    const { data } = await app.buy({ eventId: id, seats: ['A-1', 'A-2', 'A-3', 'A-4'] });
    await app.api('POST', `/api/orders/${data.id}/refund`, { email: EMAIL });
    assert.equal((await app.buy({ eventId: id, seats: ['A-2'] })).status, 201);
  });
});
