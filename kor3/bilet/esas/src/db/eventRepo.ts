import type { Database } from './database.ts';
import { AppError } from '../lib/util.ts';

export interface EventRecord {
  id: string;
  title: string;
  hall: string;
  startsAt: string;
  baseCents: number;
  status: 'on_sale' | 'sold_out' | 'cancelled';
  createdAt: string;
}

export interface Zone {
  name: string;
  priceCents: number;
}

export class EventRepo {
  #db: Database;

  constructor(db: Database) {
    this.#db = db;
  }

  create(event: Omit<EventRecord, 'status'>, zones: Zone[]): void {
    this.#db.transaction(() => {
      this.#db.insert('events', event);
      for (const zone of zones) this.#db.insert('zones', { eventId: event.id, ...zone });
    });
  }

  find(id: string): EventRecord | undefined {
    return this.#db.one<EventRecord>('SELECT * FROM events WHERE id = ?', id);
  }

  require(id: string): EventRecord {
    const event = this.find(id);
    if (!event) throw new AppError(404, 'not_found');
    return event;
  }

  upcoming(now: string): EventRecord[] {
    return this.#db.all<EventRecord>('SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at', now);
  }

  setStatus(id: string, status: EventRecord['status']): void {
    this.#db.update('events', id, { status });
  }

  zones(eventId: string): Zone[] {
    return this.#db.all<Zone>(
      'SELECT name, price_cents FROM zones WHERE event_id = ? ORDER BY price_cents DESC',
      eventId,
    );
  }

  zonePrice(eventId: string, zone: string): number {
    const row = this.#db.one<Zone>('SELECT price_cents FROM zones WHERE event_id = ? AND name = ?', eventId, zone);
    if (!row) throw new AppError(404, 'not_found');
    return row.priceCents;
  }

  setZonePrice(eventId: string, zone: string, priceCents: number): boolean {
    return this.#db.run('UPDATE zones SET price_cents = ? WHERE event_id = ? AND name = ?', priceCents, eventId, zone) > 0;
  }
}
