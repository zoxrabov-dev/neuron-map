import type { Database } from './database.ts';

export type SeatStatus = 'free' | 'held' | 'sold' | 'blocked';

export interface Seat {
  eventId: string;
  label: string;
  rowName: string;
  seatNo: number;
  zone: string;
  status: SeatStatus;
  cartId: string | null;
  heldUntil: string | null;
}

export type SeatDraft = Pick<Seat, 'label' | 'rowName' | 'seatNo' | 'zone'>;

export class SeatRepo {
  #db: Database;

  constructor(db: Database) {
    this.#db = db;
  }

  addAll(eventId: string, seats: SeatDraft[]): number {
    return this.#db.transaction(() => {
      for (const seat of seats) this.#db.insert('seats', { eventId, ...seat });
      return seats.length;
    });
  }

  // Zal planı sırası ilə: sıra, sonra yerin nömrəsi.
  list(eventId: string): Seat[] {
    return this.#db.all<Seat>('SELECT * FROM seats WHERE event_id = ? ORDER BY row_name, seat_no', eventId);
  }

  free(eventId: string, zone?: string): Seat[] {
    return this.#db.all<Seat>(
      `SELECT * FROM seats
        WHERE event_id = ? AND status = 'free' AND (? IS NULL OR zone = ?)
        ORDER BY row_name, seat_no`,
      eventId,
      zone ?? null,
      zone ?? null,
    );
  }

  ofCart(cartId: string): Seat[] {
    return this.#db.all<Seat>(
      `SELECT * FROM seats WHERE cart_id = ? AND status = 'held' ORDER BY row_name, seat_no`,
      cartId,
    );
  }

  // Tutulmayan yerlərin adlarını qaytarır; biri alınmasa, heç biri tutulmur.
  hold(eventId: string, labels: string[], cartId: string, until: string): string[] {
    const missed: string[] = [];
    try {
      this.#db.transaction(() => {
        for (const label of labels) {
          const changed = this.#db.run(
            `UPDATE seats SET status = 'held', cart_id = ?, held_until = ?
              WHERE event_id = ? AND label = ? AND (status = 'free' OR (status = 'held' AND cart_id = ?))`,
            cartId,
            until,
            eventId,
            label,
            cartId,
          );
          if (changed === 0) missed.push(label);
        }
        if (missed.length > 0) throw missed;
      });
    } catch (error) {
      if (error !== missed) throw error;
    }
    return missed;
  }

  extend(cartId: string, until: string): number {
    return this.#db.run(`UPDATE seats SET held_until = ? WHERE cart_id = ? AND status = 'held'`, until, cartId);
  }

  release(eventId: string, labels: string[]): void {
    this.#db.transaction(() => {
      for (const label of labels) {
        this.#db.run(
          `UPDATE seats SET status = 'free', cart_id = NULL, held_until = NULL WHERE event_id = ? AND label = ?`,
          eventId,
          label,
        );
      }
    });
  }

  releaseExpired(now: string): Seat[] {
    const expired = this.#db.all<Seat>(`SELECT * FROM seats WHERE status = 'held' AND held_until <= ?`, now);
    for (const seat of expired) this.release(seat.eventId, [seat.label]);
    return expired;
  }

  setStatus(eventId: string, labels: string[], status: SeatStatus): number {
    let changed = 0;
    for (const label of labels) {
      changed += this.#db.run('UPDATE seats SET status = ? WHERE event_id = ? AND label = ?', status, eventId, label);
    }
    return changed;
  }

  freeByZone(eventId: string): Record<string, number> {
    const rows = this.#db.all<{ zone: string; total: number }>(
      `SELECT zone, COUNT(*) AS total FROM seats WHERE event_id = ? AND status = 'free' GROUP BY zone`,
      eventId,
    );
    return Object.fromEntries(rows.map(({ zone, total }) => [zone, total]));
  }

  counts(eventId: string): Record<SeatStatus, number> {
    const result = { free: 0, held: 0, sold: 0, blocked: 0 };
    const rows = this.#db.all<{ status: SeatStatus; total: number }>(
      'SELECT status, COUNT(*) AS total FROM seats WHERE event_id = ? GROUP BY status',
      eventId,
    );
    for (const { status, total } of rows) result[status] = total;
    return result;
  }
}
