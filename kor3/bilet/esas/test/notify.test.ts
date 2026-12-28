import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Database } from '../src/db/database.ts';
import { createQueue } from '../src/notify/queue.ts';
import { verifySignature } from '../src/notify/webhooks.ts';
import { makeApp } from './helpers.ts';

const PARTNER = 'https://partner.example/hook';

function withPartner(answer: () => number = () => 200) {
  const calls: Array<{ url: string; headers: Record<string, string>; body: string }> = [];
  const app = makeApp({
    settings: { webhooks: { endpoints: [PARTNER] } },
    transport: async (url, init) => {
      calls.push({ url, headers: init.headers, body: init.body });
      return { status: answer() };
    },
  });
  return { app, calls };
}

describe('məktublar', () => {
  it('alıcıya hər biletin linki gedir', async () => {
    const app = makeApp();
    await app.makeEvent();
    const { data } = await app.buy({ seats: ['B-1', 'B-2'] });
    await app.tick();
    const [mail, ...rest] = app.get('mailer').sent;
    assert.equal(rest.length, 0);
    assert.equal(mail.to, 'aysel@example.com');
    assert.equal(mail.subject, 'Biletləriniz hazırdır: Yaz konserti');
    for (const code of data.tickets) assert.ok(mail.html.includes(`href="/tickets/${code}"`));
  });

  it('məktubda sıra, yer, zona və qiymət yazılır', async () => {
    const app = makeApp();
    await app.makeEvent();
    await app.buy({ seats: ['A-3', 'D-12'] });
    await app.tick();
    const lines = app.get('mailer').sent[0].html.match(/<li>.*?<a/g).map((line: string) => line.slice(4, -5));
    assert.deepEqual(lines, ['A/3 · VIP · 60.00 AZN', 'D/12 · Balkon · 20.00 AZN']);
  });

  it('məktub alıcının dilində yazılır', async () => {
    const app = makeApp();
    await app.makeEvent();
    await app.buy({ locale: 'en', name: 'Ann' });
    await app.tick();
    const { subject, html } = app.get('mailer').sent[0];
    assert.equal(subject, 'Your tickets are ready: Yaz konserti');
    assert.match(html, /Hello, Ann!/);
    assert.match(html, /Tickets: 1/);
    assert.match(html, /Stalls/);
  });

  it('qaytarmadan sonra məbləğ yazılan məktub gedir', async () => {
    const app = makeApp();
    await app.makeEvent();
    const { data } = await app.buy();
    await app.api('POST', `/api/orders/${data.id}/refund`, { email: 'aysel@example.com' });
    await app.tick();
    assert.equal(app.get('mailer').sent.at(-1).subject, 'Pul qaytarıldı: 30.00 AZN');
  });

  it('günün hesabatı kassaya özü göndərilir', async () => {
    const app = makeApp();
    await app.makeEvent();
    app.goTo('2026-05-02T09:00:00.000Z');
    await app.buy();
    app.goTo('2026-05-02T10:00:00.000Z');
    await app.tick();
    const report = app.get('mailer').sent.find((mail: any) => mail.to === 'kassa@bilet.example');
    assert.equal(report.subject, 'Günün hesabatı: 2026-05-02');
    assert.match(report.html, /Satış: 31\.50 AZN/);
  });
});

describe('webhook', () => {
  it('satış xəbəri imza ilə göndərilir', async () => {
    const { app, calls } = withPartner();
    await app.makeEvent();
    const { data: order } = await app.buy({ seats: ['B-1', 'B-2'] });
    await app.tick();
    assert.equal(calls.length, 1);
    const { url, headers, body } = calls[0];
    assert.equal(url, PARTNER);
    assert.equal(headers['x-bilet-event'], 'order.paid');
    assert.equal(verifySignature(body, headers['x-bilet-signature'], 'webhook-acari'), true);
    assert.equal(verifySignature(`${body} `, headers['x-bilet-signature'], 'webhook-acari'), false);
    const { data } = JSON.parse(body);
    assert.deepEqual([data.orderId, data.seats], [order.id, ['B-1', 'B-2']]);
  });

  it('tərəfdaş cavab verməsə, bir dəqiqədən sonra təkrar göndərilir', async () => {
    let status = 500;
    const { app, calls } = withPartner(() => status);
    await app.makeEvent();
    await app.buy();
    await app.tick();
    status = 204;
    app.wait(1);
    await app.tick();
    app.wait(5);
    await app.tick();
    assert.equal(calls.length, 2);
    assert.equal(calls[0].body, calls[1].body);
    assert.deepEqual(app.get('webhooks').history().map((row: any) => row.httpStatus), [500, 204]);
  });

  it('bütün biletlər satılanda ayrıca xəbər gedir', async () => {
    const { app, calls } = withPartner();
    const id = await app.makeEvent({ title: 'Monoloq', hall: 'studio' });
    await app.buy({ eventId: id, seats: ['A-1', 'A-2', 'A-3', 'A-4'] });
    await app.tick();
    assert.deepEqual(calls.map((call) => call.headers['x-bilet-event']), ['order.paid', 'event.soldout']);
  });
});

function queueWithClock() {
  let now = Date.parse('2026-05-01T10:00:00.000Z');
  const queue = createQueue(new Database(), { now: () => new Date(now) });
  const after = (minutes: number) => {
    now += minutes * 60_000;
    return queue.runDue();
  };
  return { queue, after };
}

describe('növbə', () => {
  it('işlər qoyulduğu sıra ilə, öz məlumatı ilə icra olunur', async () => {
    const { queue, after } = queueWithClock();
    const seen: number[] = [];
    queue.define('yaz', ({ no }) => seen.push(no));
    for (const no of [1, 2, 3]) queue.push('yaz', { no });
    assert.deepEqual(await after(0), { done: 3, failed: 0 });
    assert.deepEqual(seen, [1, 2, 3]);
    assert.equal(queue.waiting(), 0);
  });

  it('gecikdirilən iş vaxtını gözləyir', async () => {
    const { queue, after } = queueWithClock();
    queue.define('yaz', () => {});
    queue.push('yaz', {}, { delayMinutes: 5 });
    assert.equal((await after(4)).done, 0);
    assert.equal((await after(1)).done, 1);
  });

  it('alınmayan iş 1, sonra 2 dəqiqədən bir təkrarlanır və dayanır', async () => {
    const { queue, after } = queueWithClock();
    queue.define('qırıq', () => {
      throw new Error('alınmadı');
    });
    queue.push('qırıq');
    const failed = [];
    for (const minutes of [0, 1, 1, 1, 10]) failed.push((await after(minutes)).failed);
    assert.deepEqual(failed, [1, 1, 0, 1, 0]);
    assert.equal(queue.waiting(), 0);
    assert.deepEqual(queue.dead().map((job) => [job.name, job.lastError]), [['qırıq', 'alınmadı']]);
  });

  it('bir işin xətası növbəti işi saxlamır', async () => {
    const { queue, after } = queueWithClock();
    queue.define('qırıq', () => {
      throw new Error('alınmadı');
    });
    queue.define('yaz', () => {});
    queue.push('qırıq');
    queue.push('yaz');
    assert.deepEqual(await after(0), { done: 1, failed: 1 });
  });

  it('cədvəlli iş hər dəfə yenidən qoyulur', async () => {
    const { queue, after } = queueWithClock();
    let runs = 0;
    queue.define('yoxla', () => (runs += 1));
    queue.schedule('yoxla', 10);
    for (const minutes of [9, 1, 5, 5]) await after(minutes);
    assert.equal(runs, 2);
  });

  it('təyin olunmamış iş növbəyə qoyulmur', () => {
    const { queue } = queueWithClock();
    assert.throws(() => queue.push('yoxdur'), /yoxdur/);
  });
});
