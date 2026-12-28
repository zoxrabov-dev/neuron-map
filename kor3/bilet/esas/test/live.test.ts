import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { attachLive, holdSeats } from '../public/live.js';
import { makeApp, parseStream } from './helpers.ts';
import type { TestApp } from './helpers.ts';

async function listen(app: TestApp, eventId: string, headers: Record<string, string> = {}) {
  let text = '';
  const onText: Array<(chunk: string) => void> = [];
  const response = await app.handle({ method: 'GET', path: `/events/${eventId}/live`, headers });
  const stop = response.stream!((chunk) => {
    text += chunk;
    for (const fn of onText) fn(chunk);
  });
  return { stop, onText, messages: () => parseStream(text) };
}

// Zal səhifəsinin brauzerdəki sadə surəti.
function fakePage(markup: string) {
  const buttons = new Map<string, any>();
  for (const [, classes, label, rest] of markup.matchAll(/<button class="([^"]+)" data-seat="([^"]+)"([^>]*)>/g)) {
    const names = new Set(classes.split(' '));
    buttons.set(label, {
      names,
      disabled: rest.includes(' disabled'),
      classList: { add: (name: string) => names.add(name), remove: (name: string) => names.delete(name) },
    });
  }
  const counter = { textContent: /id="gate-count">(\d+)</.exec(markup)?.[1] };
  return {
    counter,
    look: (label: string) => ({
      classes: [...buttons.get(label).names].sort(),
      disabled: buttons.get(label).disabled,
    }),
    querySelector(selector: string) {
      if (selector === '#gate-count') return counter;
      return buttons.get(/^\[data-seat="(.+)"\]$/.exec(selector)?.[1] ?? '') ?? null;
    },
  };
}

function fakeSource() {
  const listeners: Record<string, (event: { data: string }) => void> = {};
  return {
    addEventListener: (name: string, fn: (event: { data: string }) => void) => (listeners[name] = fn),
    close() {},
    feed(chunk: string) {
      for (const { event, data } of parseStream(chunk)) listeners[event]?.({ data: JSON.stringify(data) });
    },
  };
}

describe('canlı axın', () => {
  it('yerin tutulması və satılması ötürülür', async () => {
    const app = makeApp();
    await app.makeEvent();
    const { messages } = await listen(app, 'yaz-konserti');
    await app.buy({ seats: ['B-4'] });
    assert.deepEqual(
      messages().map(({ event, data }) => [event, data.kind, data.label]),
      [['seat', 'held', 'B-4'], ['seat', 'sold', 'B-4']],
    );
  });

  it('başqa tədbirin xəbəri gəlmir, bağlanan axına yazılmır', async () => {
    const app = makeApp();
    await app.makeEvent();
    const other = await app.makeEvent({ title: 'Caz gecəsi' });
    const { messages, stop } = await listen(app, other);
    await app.openCart('yaz-konserti', ['B-1']);
    assert.equal(messages().length, 0);
    stop();
    await app.openCart(other, ['B-1']);
    assert.equal(messages().length, 0);
  });

  it('bağlantı qayıdanda buraxılan xəbərlər təkrar gəlir', async () => {
    const app = makeApp();
    await app.makeEvent();
    const first = await listen(app, 'yaz-konserti');
    await app.openCart('yaz-konserti', ['B-1']);
    first.stop();
    await app.openCart('yaz-konserti', ['B-2', 'B-3']);
    const lastId = String(first.messages().at(-1)!.id);
    const second = await listen(app, 'yaz-konserti', { 'last-event-id': lastId });
    assert.deepEqual(second.messages().map(({ data }) => data.label), ['B-2', 'B-3']);
  });
});

describe('brauzer', () => {
  it('canlı yenilənən plan serverin təzə planı ilə eynidir', async () => {
    const app = makeApp();
    await app.makeEvent();
    const page = async () => fakePage((await app.api('GET', '/events/yaz-konserti/hall')).text);
    const open = await page();
    const source = fakeSource();
    attachLive(open, source);
    (await listen(app, 'yaz-konserti')).onText.push(source.feed);

    await app.openCart('yaz-konserti', ['A-1']);
    await app.buy({ seats: ['B-1'] });
    const cart = await app.openCart('yaz-konserti', ['D-1']);
    await app.api('DELETE', `/api/carts/${cart}/seats`, { seat: 'D-1' });

    const fresh = await page();
    for (const label of ['A-1', 'B-1', 'D-1', 'E-1']) assert.deepEqual(open.look(label), fresh.look(label), label);
  });

  it('giriş sayğacı hər biletdə artır', async () => {
    const app = makeApp();
    await app.makeEvent({ at: '2026-05-01T15:00+04:00' });
    const { data } = await app.buy({ seats: ['B-1', 'B-2'] });
    const open = fakePage((await app.api('GET', '/events/yaz-konserti/hall')).text);
    const source = fakeSource();
    attachLive(open, source);
    (await listen(app, 'yaz-konserti')).onText.push(source.feed);
    for (const code of data.tickets) await app.api('POST', '/api/gate/yaz-konserti/scan', { code });
    assert.equal(open.counter.textContent, '2');
  });

  it('yer tutulubsa, serverin izahı göstərilir', async () => {
    const app = makeApp();
    await app.makeEvent();
    const id = await app.openCart();
    await app.openCart('yaz-konserti', ['B-2']);
    const request = async (path: string, init: any) => {
      const { status, data } = await app.api(init.method, path, JSON.parse(init.body), init.headers);
      return { ok: status < 400, json: async () => data };
    };
    assert.equal((await holdSeats(id, ['B-1'], request as any)).items.length, 1);
    await assert.rejects(holdSeats(id, ['B-2'], request as any), /artıq tutulub: B-2/);
  });
});
