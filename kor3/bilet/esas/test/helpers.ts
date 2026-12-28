import { createApp } from '../src/app.ts';
import type { AppOptions } from '../src/app.ts';

export const START = '2026-05-01T10:00:00.000Z';
export const ADMIN = { 'x-admin-key': 'local-admin' };

// Saatı əl ilə çəkilən təzə tətbiq; hər test özününkünü qurur.
export function makeApp(options: AppOptions = {}) {
  let now = new Date(START);
  const app = createApp({ clock: { now: () => new Date(now) }, ...options });

  async function api(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const response = await app.handle({ method, path, body, headers });
    const isJson = response.headers['content-type']?.startsWith('application/json');
    return { status: response.status, text: response.body, data: isJson ? JSON.parse(response.body) : null };
  }

  async function openCart(eventId = 'yaz-konserti', seats: string[] = []) {
    const { data } = await api('POST', '/api/carts', { eventId });
    if (seats.length > 0) await api('POST', `/api/carts/${data.id}/seats`, { seats });
    return data.id as string;
  }

  return {
    ...app,
    api,
    openCart,
    wait(minutes: number) {
      now = new Date(now.getTime() + minutes * 60_000);
    },
    goTo(iso: string) {
      now = new Date(iso);
    },
    async makeEvent({ title = 'Yaz konserti', hall = 'main', at = '2026-05-20T19:00+04:00', price = 20 } = {}) {
      const answer = await app.run(`event:create "${title}" --hall ${hall} --at ${at} --price ${price}`);
      return answer.split(' ')[0];
    },
    async buy({
      eventId = 'yaz-konserti',
      seats = ['B-1'],
      name = 'Aysel Quliyeva',
      email = 'aysel@example.com',
      token = 'tok_ok',
      locale = 'az',
    } = {}) {
      const cartId = await openCart(eventId, seats);
      return api('POST', `/api/carts/${cartId}/pay`, { name, email, token, locale });
    },
  };
}

export type TestApp = ReturnType<typeof makeApp>;

// SSE mətnini mesajlara ayırır (brauzerdəki EventSource kimi).
export function parseStream(text: string): Array<{ id: number; event: string; data: any }> {
  return text
    .split('\n\n')
    .filter((block) => block !== '' && !block.startsWith(':'))
    .map((block) => {
      const fields: Record<string, string> = {};
      for (const line of block.split('\n')) {
        const [, name, value] = /^(id|event|data): ?(.*)$/.exec(line) ?? [];
        if (name) fields[name] = name in fields ? `${fields[name]}\n${value}` : value;
      }
      return { id: Number(fields.id), event: fields.event, data: JSON.parse(fields.data) };
    });
}
