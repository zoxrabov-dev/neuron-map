import { createHmac, timingSafeEqual } from 'node:crypto';
import type { EventBus } from '../core/bus.ts';
import type { Settings } from '../core/settings.ts';
import type { Database } from '../db/database.ts';
import { toJson } from '../lib/util.ts';
import type { Clock } from '../lib/util.ts';
import type { Queue } from './queue.ts';

export type Transport = (
  url: string,
  init: { method: string; headers: Record<string, string>; body: string },
) => Promise<{ status: number }>;

export interface Delivery {
  url: string;
  event: string;
  body: string;
}

export interface WebhookDeps {
  db: Database;
  bus: EventBus;
  queue: Queue;
  settings: Settings;
  clock: Clock;
  transport: Transport;
}

export function signBody(body: string, secret: string): string {
  return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
}

// Qəbul edən tərəf üçün: imza düzgündürmü.
export function verifySignature(body: string, signature: string, secret: string): boolean {
  const expected = Buffer.from(signBody(body, secret));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export class WebhookService {
  #deps: WebhookDeps;

  constructor(deps: WebhookDeps) {
    this.#deps = deps;
    for (const name of deps.settings.get<string[]>('webhooks.events')) {
      deps.bus.on(name, (payload) => this.enqueue(name, payload));
    }
  }

  enqueue(event: string, payload: Record<string, unknown>): void {
    const { settings, queue, clock } = this.#deps;
    const body = toJson({ event, sentAt: clock.now().toISOString(), data: payload });
    for (const url of settings.get<string[]>('webhooks.endpoints')) queue.push('webhook.deliver', { url, event, body });
  }

  async deliver({ url, event, body }: Delivery): Promise<void> {
    const { db, settings, clock, transport } = this.#deps;
    const { status } = await transport(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-bilet-event': event,
        'x-bilet-signature': signBody(body, settings.get('webhooks.secret')),
      },
      body,
    });
    db.insert('webhook_log', { url, event, httpStatus: status, at: clock.now().toISOString() });
    if (status < 200 || status >= 300) throw new Error(`${url} → ${status}`);
  }

  history(): Array<{ url: string; event: string; httpStatus: number; at: string }> {
    return this.#deps.db.all('SELECT url, event, http_status, at FROM webhook_log ORDER BY id');
  }
}
