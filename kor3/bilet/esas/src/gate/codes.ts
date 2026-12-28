import { createHmac } from 'node:crypto';
import type { EventBus } from '../core/bus.ts';
import type { Settings } from '../core/settings.ts';
import type { OrderRepo } from '../db/orderRepo.ts';
import type { Clock } from '../lib/util.ts';

const PREFIX = 'BLT';

export interface CodeParts {
  eventId: string;
  label: string;
  serial: string;
}

export function signPayload(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('hex').slice(0, 10).toUpperCase();
}

// BLT.YAZ-KONSERTI.A-12.4F2A.9C01B7D2E4
export function makeCode({ eventId, label, serial }: CodeParts, secret: string): string {
  const payload = [PREFIX, eventId, label, serial].join('.').toUpperCase();
  return `${payload}.${signPayload(payload, secret)}`;
}

export function readCode(code: string, secret: string): CodeParts | null {
  const parts = code.split('.');
  if (parts.length !== 5 || parts[0] !== PREFIX) return null;
  const [, eventId, label, serial, sign] = parts;
  if (sign !== signPayload(parts.slice(0, 4).join('.'), secret)) return null;
  return { eventId: eventId.toLowerCase(), label, serial };
}

export class TicketIssuer {
  #orders: OrderRepo;
  #clock: Clock;
  #secret: string;

  constructor(orders: OrderRepo, clock: Clock, settings: Settings) {
    this.#orders = orders;
    this.#clock = clock;
    this.#secret = settings.get('gate.secret');
  }

  // Ödəniş keçən kimi biletlər yazılır.
  listen(bus: EventBus): void {
    bus.on('order.paid', ({ orderId }) => this.issue(orderId));
  }

  issue(orderId: string): string[] {
    const { eventId } = this.#orders.require(orderId);
    const issuedAt = this.#clock.now().toISOString();
    return this.#orders.items(orderId).map(({ label }) => {
      const code = makeCode({ eventId, label, serial: orderId.slice(-4) }, this.#secret);
      this.#orders.addTicket({ code, orderId, eventId, label, issuedAt });
      return code;
    });
  }
}
