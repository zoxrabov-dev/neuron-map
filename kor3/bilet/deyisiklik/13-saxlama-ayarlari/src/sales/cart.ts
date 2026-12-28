import type { EventBus } from '../core/bus.ts';
import type { Settings } from '../core/settings.ts';
import type { Database } from '../db/database.ts';
import type { EventRepo } from '../db/eventRepo.ts';
import type { SeatRepo } from '../db/seatRepo.ts';
import { addMinutes, AppError, formatMoney, newId } from '../lib/util.ts';
import type { Clock } from '../lib/util.ts';
import { pickAdjacent } from './hall.ts';
import type { PricingService } from './pricing.ts';

export interface Cart {
  id: string;
  eventId: string;
  promo: string | null;
  expiresAt: string;
  createdAt: string;
}

export interface CartDeps {
  db: Database;
  events: EventRepo;
  seats: SeatRepo;
  pricing: PricingService;
  bus: EventBus;
  settings: Settings;
  clock: Clock;
}

export class CartService {
  #deps: CartDeps;

  constructor(deps: CartDeps) {
    this.#deps = deps;
  }

  open({ eventId }: { eventId: string }) {
    const { db, events, settings, clock } = this.#deps;
    const event = events.require(eventId);
    if (event.status !== 'on_sale') throw new AppError(409, 'sold_out');
    const now = clock.now();
    const cart = {
      id: newId('cart'),
      eventId: event.id,
      expiresAt: addMinutes(now, settings.get('booking.hold.minutes')),
      createdAt: now.toISOString(),
    };
    db.insert('carts', cart);
    return this.summary(cart.id);
  }

  require(id: string): Cart {
    const cart = this.#deps.db.one<Cart>('SELECT * FROM carts WHERE id = ?', id);
    if (!cart) throw new AppError(404, 'not_found');
    if (cart.expiresAt <= this.#deps.clock.now().toISOString()) throw new AppError(410, 'cart_expired');
    return cart;
  }

  async add(id: string, { seats: labels }: { seats: string[] }) {
    const { seats, bus, settings } = this.#deps;
    const cart = this.require(id);
    const mine = new Set(seats.ofCart(id).map((seat) => seat.label));
    const fresh = [...new Set(labels)].filter((label) => !mine.has(label));
    const max = settings.get<number>('booking.maxSeats');
    if (mine.size + fresh.length > max) throw new AppError(422, 'too_many_seats', { max });
    const missed = seats.hold(cart.eventId, fresh, id, cart.expiresAt);
    if (missed.length > 0) throw new AppError(409, 'seat_taken', { seats: missed.join(', ') });
    for (const label of fresh) await bus.emit('seat.held', { eventId: cart.eventId, label });
    return this.summary(id);
  }

  // Yan-yana yerləri özü seçir.
  async pick(id: string, { count, zone }: { count: number; zone?: string }) {
    const cart = this.require(id);
    const labels = pickAdjacent(this.#deps.seats.free(cart.eventId, zone), count);
    if (!labels) throw new AppError(409, 'no_adjacent', { count });
    return this.add(id, { seats: labels });
  }

  async drop(id: string, { seat: label }: { seat: string }) {
    const cart = this.require(id);
    const mine = this.#deps.seats.ofCart(id).some((seat) => seat.label === label);
    if (!mine) throw new AppError(404, 'not_found');
    await this.release(cart.eventId, [label]);
    return this.summary(id);
  }

  promo(id: string, { code }: { code: string }) {
    const cart = this.require(id);
    this.#deps.pricing.promoPercent(code);
    this.#deps.db.update('carts', cart.id, { promo: code.trim().toUpperCase() });
    return this.summary(id);
  }

  extend(id: string) {
    const { db, seats, settings } = this.#deps;
    const cart = this.require(id);
    const expiresAt = addMinutes(cart.expiresAt, settings.get('booking.hold.extendMinutes'));
    db.update('carts', id, { expiresAt });
    seats.extend(id, expiresAt);
    return this.summary(id);
  }

  summary(id: string) {
    const { seats, pricing, settings } = this.#deps;
    const cart = this.require(id);
    const { discountPercent, ...quote } = pricing.quote(cart.eventId, seats.ofCart(id), cart.promo);
    return {
      id: cart.id,
      eventId: cart.eventId,
      promo: cart.promo,
      discountPercent,
      ...quote,
      total: formatMoney(quote.totalCents, settings.get('app.currency')),
      expiresAt: cart.expiresAt,
    };
  }

  // Vaxtı bitən yerlər yenidən satışa çıxır.
  async expireHolds(): Promise<number> {
    const { seats, bus, clock } = this.#deps;
    const expired = seats.releaseExpired(clock.now().toISOString());
    for (const { eventId, label } of expired) await bus.emit('seat.released', { eventId, label });
    return expired.length;
  }

  private async release(eventId: string, labels: string[]): Promise<void> {
    this.#deps.seats.release(eventId, labels);
    for (const label of labels) await this.#deps.bus.emit('seat.released', { eventId, label });
  }
}
