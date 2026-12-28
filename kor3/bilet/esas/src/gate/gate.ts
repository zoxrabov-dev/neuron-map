import type { EventBus } from '../core/bus.ts';
import type { Settings } from '../core/settings.ts';
import type { EventRepo } from '../db/eventRepo.ts';
import type { OrderRepo, Ticket } from '../db/orderRepo.ts';
import { addMinutes, formatDate } from '../lib/util.ts';
import type { Clock } from '../lib/util.ts';
import { readCode } from './codes.ts';

export type GateResult = 'ok' | 'already_used' | 'refunded' | 'wrong_event' | 'too_early' | 'unknown';

export interface ScanOutcome {
  allowed: boolean;
  result: GateResult;
  row?: string;
  seat?: string;
  time?: string;
}

export interface GateDeps {
  orders: OrderRepo;
  events: EventRepo;
  bus: EventBus;
  settings: Settings;
  clock: Clock;
}

// Skanerlər kodu boşluqla və fərqli registrdə göndərə bilər.
export function normalizeScan(raw: string): string {
  return raw.replace(/\s+/g, '').toUpperCase();
}

export class GateService {
  #deps: GateDeps;

  constructor(deps: GateDeps) {
    this.#deps = deps;
  }

  async scan(eventId: string, { code: raw, gate = 'Əsas' }: { code: string; gate?: string }): Promise<ScanOutcome> {
    const { orders, bus, settings, clock } = this.#deps;
    const code = normalizeScan(raw);
    const parts = readCode(code, settings.get('gate.secret'));
    const ticket = parts && orders.ticketByCode(code);
    if (!parts || !ticket) return { allowed: false, result: 'unknown' };
    if (parts.eventId !== eventId) return { allowed: false, result: 'wrong_event' };

    const refusal = this.refusal(ticket);
    if (refusal) return refusal;

    const at = clock.now().toISOString();
    orders.markUsed(code, at, gate);
    await bus.emit('ticket.checked', { code, eventId, label: ticket.label, gate, at });
    const [row, seat] = ticket.label.split('-');
    return { allowed: true, result: 'ok', row, seat };
  }

  entered(eventId: string): number {
    return this.#deps.orders.usedCount(eventId);
  }

  private refusal(ticket: Ticket): ScanOutcome | null {
    const { events, settings, clock } = this.#deps;
    if (ticket.status === 'refunded') return { allowed: false, result: 'refunded' };
    if (ticket.status === 'used') {
      const time = formatDate(ticket.checkedAt as string, settings.get('app.offsetMinutes')).slice(11);
      return { allowed: false, result: 'already_used', time };
    }
    const opensAt = addMinutes(events.require(ticket.eventId).startsAt, -settings.get<number>('gate.openMinutesBefore'));
    return clock.now().toISOString() < opensAt ? { allowed: false, result: 'too_early' } : null;
  }
}
