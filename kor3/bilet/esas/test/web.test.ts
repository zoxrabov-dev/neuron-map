import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { describe, it } from 'node:test';
import { createI18n } from '../src/web/i18n.ts';
import { createRouter, json, toNodeListener } from '../src/web/router.ts';
import { render } from '../src/web/views.ts';
import { makeApp } from './helpers.ts';
import type { TestApp } from './helpers.ts';

async function withServer(app: TestApp, work: (base: string) => Promise<void>) {
  const server = createServer(toNodeListener(app.router)).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  try {
    await work(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  } finally {
    server.close();
    server.closeAllConnections();
  }
}

describe('marşrut', () => {
  it('ünvandakı dəyişənlər və sorğu sahələri ayrılır', async () => {
    const router = createRouter();
    router.add('GET', '/a/:x/b/:y', (req) => json({ ...req.params, ...req.query }));
    const { body } = await router.handle({ path: '/a/bir%20iki/b/3/?z=4' });
    assert.deepEqual(JSON.parse(body), { x: 'bir iki', y: '3', z: '4' });
  });

  it('aralıq qatlar yazıldığı sıra ilə işləyir', async () => {
    const router = createRouter();
    const seen: string[] = [];
    for (const name of ['bir', 'iki']) {
      router.use((_req, next) => {
        seen.push(name);
        return next();
      });
    }
    router.add('GET', '/', () => json(seen));
    assert.deepEqual(JSON.parse((await router.handle({ path: '/' })).body), ['bir', 'iki']);
  });

  it('olmayan ünvan 404 qaytarır', async () => {
    const app = makeApp();
    assert.equal((await app.api('GET', '/yoxdur')).status, 404);
    assert.equal((await app.api('PATCH', '/api/events')).status, 404);
  });

  it('əsl server üzərindən də eyni cavab gəlir', async () => {
    const app = makeApp();
    await app.makeEvent();
    await withServer(app, async (base) => {
      const body = JSON.stringify({ eventId: 'yaz-konserti' });
      const response = await fetch(`${base}/api/carts`, { method: 'POST', body });
      assert.equal(response.status, 201);
      assert.equal(((await response.json()) as any).eventId, 'yaz-konserti');
    });
  });

  it('canlı axın əsl serverdə açıq qalır, brauzer bağlananda siyahıdan çıxır', { timeout: 5000 }, async () => {
    const app = makeApp();
    await app.makeEvent();
    await withServer(app, async (base) => {
      const response = await fetch(`${base}/events/yaz-konserti/live`);
      const reader = response.body!.getReader();
      const read = async () => new TextDecoder().decode((await reader.read()).value);
      assert.match(await read(), /^: salam/);
      await app.openCart('yaz-konserti', ['B-1']);
      assert.match(await read(), /^id: 1\nevent: seat\n/);
      assert.equal(app.get('live').size(), 1);
      await reader.cancel();
      for (let i = 0; i < 100 && app.get('live').size() > 0; i += 1) await new Promise((resolve) => setTimeout(resolve, 10));
      assert.equal(app.get('live').size(), 0);
    });
  });
});

describe('dil', () => {
  it('brauzerin dilinə görə zona adları dəyişir', async () => {
    const app = makeApp();
    await app.makeEvent();
    const titles = async (path: string, headers = {}) =>
      (await app.api('GET', path, undefined, headers)).data.zones.map((zone: any) => zone.title);
    assert.deepEqual(await titles('/api/events/yaz-konserti'), ['VIP', 'Parter', 'Balkon']);
    assert.deepEqual(await titles('/api/events/yaz-konserti', { 'accept-language': 'de,en;q=0.8' }), ['VIP', 'Stalls', 'Balcony']);
    assert.deepEqual(await titles('/api/events/yaz-konserti?lang=ru'), ['VIP', 'Партер', 'Балкон']);
  });

  it('tərcüməsi olmayan söz əsas dildə çıxır', () => {
    const { t } = createI18n('az');
    assert.equal(t('ru', 'error.cart_empty'), 'Səbət boşdur');
    assert.equal(t('ru', 'error.seat_taken', { seats: 'A-1' }), 'Эти места уже заняты: A-1');
    assert.equal(t('en', 'yox.belə'), 'yox.belə');
  });

  it('təkrar biletdə əvvəlki giriş vaxtı üç dildə göstərilir', async () => {
    const app = makeApp();
    await app.makeEvent({ at: '2026-05-01T15:00+04:00' });
    const { data } = await app.buy();
    const scan = async (lang: string) =>
      (await app.api('POST', `/api/gate/yaz-konserti/scan?lang=${lang}`, { code: data.tickets[0] })).data.message;
    assert.equal(await scan('ru'), 'Добро пожаловать! Ряд B, место 1');
    app.wait(20);
    assert.equal(await scan('az'), 'Bu bilet artıq istifadə olunub (14:00)');
    assert.equal(await scan('en'), 'This ticket has already been used (14:00)');
    assert.equal(await scan('ru'), 'Этот билет уже использован (14:00)');
  });

  it('idarə səhifəsi açarsız açılmır, səbəb istifadəçinin dilindədir', async () => {
    const app = makeApp();
    const { status, data } = await app.api('GET', '/admin/today?lang=en');
    assert.equal(status, 403);
    assert.equal(data.error.message, 'Not allowed');
  });
});

describe('səhifələr', () => {
  it('tədbirlər siyahısında yalnız gələcək tədbirlər yerli vaxtla çıxır', async () => {
    const app = makeApp();
    await app.makeEvent({ title: 'Opera', at: '2026-06-01T20:00+04:00' });
    await app.makeEvent({ title: 'Caz', at: '2026-05-02T21:30+04:00' });
    await app.makeEvent({ title: 'Köhnə', at: '2026-04-01T21:30+04:00' });
    const { data } = await app.api('GET', '/api/events');
    assert.deepEqual(data.map((event: any) => [event.id, event.date]), [
      ['caz', '02.05.2026 21:30'],
      ['opera', '01.06.2026 20:00'],
    ]);
  });

  it('məktubdakı link bileti açır', async () => {
    const app = makeApp();
    await app.makeEvent();
    await app.buy({ seats: ['A-3'] });
    await app.tick();
    const [, link] = /href="([^"]+)"/.exec(app.get('mailer').sent[0].html)!;
    const { status, text } = await app.api('GET', `${link}?lang=en`);
    assert.equal(status, 200);
    const field = (name: string) => new RegExp(`class="ticket__${name}">([^<]*)<`).exec(text)?.[1];
    assert.deepEqual(['holder', 'row', 'seat', 'price', 'date', 'gates'].map(field), [
      'Aysel Quliyeva',
      'A',
      '3',
      '60.00 AZN',
      '20.05.2026 19:00',
      '17:30',
    ]);
    assert.match(text, /<title>Ticket — Yaz konserti<\/title>/);
    assert.match(text, /ticket--vip/);
  });

  it('səhv kodla bilet açılmır', async () => {
    const app = makeApp();
    assert.equal((await app.api('GET', '/tickets/BLT.X.A-1.0000.AAAA')).status, 404);
  });

  it('şablonda ad zərərsizləşdirilir, siyahı təkrarlanır', () => {
    const source = '<b>{{ad}}</b>{{#seats}}[{{ad}}:{{no}}]{{/seats}}{{t:x}}';
    const markup = render(source, { ad: '<Əli>', seats: [{ no: 1 }, { no: 2 }] }, (key) => key.toUpperCase());
    assert.equal(markup, '<b>&lt;Əli&gt;</b>[&lt;Əli&gt;:1][&lt;Əli&gt;:2]X');
  });

  it('səhv sorğuda hansı sahənin düz olmadığı deyilir', async () => {
    const app = makeApp();
    const { status, data } = await app.api('POST', '/api/carts', {});
    assert.equal(status, 422);
    assert.match(data.error.issues[0], /^eventId/);
  });
});
