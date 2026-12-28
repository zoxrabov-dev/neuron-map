import type { EventBus } from '../core/bus.ts';
import type { Settings } from '../core/settings.ts';
import type { Database } from '../db/database.ts';
import type { OrderRepo } from '../db/orderRepo.ts';
import type { SeatRepo } from '../db/seatRepo.ts';
import { csvLine, dayOf, formatDate, formatMoney, parseCsv } from '../lib/util.ts';
import type { Clock } from '../lib/util.ts';

export interface DayCounters {
  day: string;
  orders: number;
  seats: number;
  revenueCents: number;
  refundedCents: number;
  entered: number;
}

export interface ZoneLine {
  zone: string;
  seats: number;
  cents: number;
}

export interface StatsDeps {
  db: Database;
  orders: OrderRepo;
  seats: SeatRepo;
  bus: EventBus;
  settings: Settings;
  clock: Clock;
}

const EXPORT_COLUMNS = ['sifariş', 'tarix', 'alıcı', 'yerlər', 'məbləğ', 'vəziyyət'];

export class StatsService {
  #deps: StatsDeps;
  #counters: DayCounters | null = null;

  constructor(deps: StatsDeps) {
    this.#deps = deps;
    deps.bus.on('order.paid', (event) => this.onPaid(event));
    deps.bus.on('order.refunded', (event) => this.onRefunded(event));
    deps.bus.on('ticket.checked', () => {
      this.today().entered += 1;
    });
  }

  // Kassa ekranı üçün günün sayğacları; yerli gün dəyişəndə sıfırlanır.
  today(): DayCounters {
    const day = dayOf(this.#deps.clock.now(), this.offset);
    if (this.#counters?.day !== day) {
      this.#counters = { day, orders: 0, seats: 0, revenueCents: 0, refundedCents: 0, entered: 0 };
    }
    return this.#counters;
  }

  onPaid(event: { amount: number; seats: string[] }): void {
    const counters = this.today();
    counters.orders += 1;
    counters.seats += event.seats.length;
    counters.revenueCents += event.amount;
  }

  onRefunded(event: { amount: number }): void {
    this.today().refundedCents += event.amount;
  }

  salesByDay(eventId: string): Array<{ day: string; orders: number; cents: number }> {
    const days = new Map<string, { day: string; orders: number; cents: number }>();
    for (const order of this.#deps.orders.ofEvent(eventId)) {
      if (!order.paidAt) continue;
      const day = dayOf(order.paidAt, this.offset);
      const line = days.get(day) ?? { day, orders: 0, cents: 0 };
      line.orders += 1;
      line.cents += order.totalCents - order.refundedCents;
      days.set(day, line);
    }
    return [...days.values()];
  }

  byZone(eventId: string): ZoneLine[] {
    const zones = new Map<string, ZoneLine>();
    for (const order of this.#deps.orders.ofEvent(eventId)) {
      if (order.status !== 'paid') continue;
      for (const item of this.#deps.orders.items(order.id)) {
        const line = zones.get(item.zone) ?? { zone: item.zone, seats: 0, cents: 0 };
        line.seats += 1;
        line.cents += item.priceCents;
        zones.set(item.zone, line);
      }
    }
    return [...zones.values()].sort((a, b) => b.cents - a.cents || a.zone.localeCompare(b.zone));
  }

  occupancy(eventId: string): { sold: number; total: number; percent: number } {
    const { free, held, sold } = this.#deps.seats.counts(eventId);
    const total = free + held + sold;
    return { sold, total, percent: total === 0 ? 0 : Math.round((sold / total) * 100) };
  }

  conversion(eventId: string): { attempts: number; paid: number; failed: number; percent: number } {
    const row = this.#deps.db.one(
      `SELECT COUNT(*) AS attempts,
              COALESCE(SUM(status IN ('paid', 'refunded')), 0) AS paid,
              COALESCE(SUM(status = 'failed'), 0) AS failed
         FROM orders WHERE event_id = ?`,
      eventId,
    );
    return { ...row, percent: row.attempts === 0 ? 0 : Math.round((row.paid / row.attempts) * 100) };
  }

  exportCsv(eventId: string): string {
    const { orders, settings } = this.#deps;
    const lines = [csvLine(EXPORT_COLUMNS)];
    for (const order of orders.ofEvent(eventId)) {
      if (!order.paidAt) continue;
      lines.push(
        csvLine([
          order.id,
          formatDate(order.paidAt, this.offset),
          order.buyerName,
          orders.items(order.id).map((item) => item.label).join(' '),
          formatMoney(order.totalCents, settings.get('app.currency')),
          order.status,
        ]),
      );
    }
    return `${lines.join('\n')}\n`;
  }

  // Mühasibin qaytardığı faylı sifarişlərlə tutuşdurur; sütunlar ixracdakı kimidir.
  reconcile(eventId: string, csv: string): { matched: number; different: string[]; missing: string[] } {
    const [header, ...rows] = parseCsv(csv);
    const idAt = header.indexOf('sifariş');
    const amountAt = header.indexOf('məbləğ');
    const inFile = new Map(rows.map((row) => [row[idAt], Math.round(Number(row[amountAt].split(' ')[0]) * 100)]));
    const result = { matched: 0, different: [] as string[], missing: [] as string[] };
    for (const order of this.#deps.orders.ofEvent(eventId)) {
      if (!order.paidAt) continue;
      if (!inFile.has(order.id)) result.missing.push(order.id);
      else if (inFile.get(order.id) !== order.totalCents) result.different.push(order.id);
      else result.matched += 1;
    }
    return result;
  }

  private get offset(): number {
    return this.#deps.settings.get('app.offsetMinutes');
  }
}
