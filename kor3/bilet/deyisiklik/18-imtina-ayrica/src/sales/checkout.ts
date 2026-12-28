import type { EventBus } from '../core/bus.ts';
import type { Settings } from '../core/settings.ts';
import type { Database } from '../db/database.ts';
import type { EventRepo } from '../db/eventRepo.ts';
import type { OrderRepo } from '../db/orderRepo.ts';
import type { SeatRepo } from '../db/seatRepo.ts';
import { AppError, formatMoney, newId } from '../lib/util.ts';
import type { Clock } from '../lib/util.ts';
import type { CartService } from './cart.ts';
import type { ChargeResult, PaymentGateway } from './payments.ts';
import type { PricingService } from './pricing.ts';

export interface Buyer {
  name: string;
  email: string;
  token: string;
  locale?: string;
}

export interface CheckoutDeps {
  db: Database;
  cart: CartService;
  events: EventRepo;
  seats: SeatRepo;
  orders: OrderRepo;
  pricing: PricingService;
  payments: PaymentGateway;
  bus: EventBus;
  settings: Settings;
  clock: Clock;
}

export class CheckoutService {
  #deps: CheckoutDeps;

  constructor(deps: CheckoutDeps) {
    this.#deps = deps;
  }

  async pay(cartId: string, buyer: Buyer) {
    const { db, cart: carts, seats, orders, pricing, bus, settings, clock } = this.#deps;
    const cart = carts.require(cartId);
    const held = seats.ofCart(cartId);
    if (held.length === 0) throw new AppError(409, 'cart_empty');

    const { items, subtotalCents, discountCents, feeCents, totalCents } = pricing.quote(cart.eventId, held, cart.promo);
    const now = clock.now().toISOString();
    const orderId = newId('ord');
    orders.create(
      {
        id: orderId,
        eventId: cart.eventId,
        buyerName: buyer.name,
        buyerEmail: buyer.email,
        locale: buyer.locale ?? settings.get('app.locale'),
        status: 'pending',
        subtotalCents,
        discountCents,
        feeCents,
        totalCents,
        createdAt: now,
      },
      items,
    );

    const charge = this.charge(orderId, totalCents, buyer.token);
    if (charge.status === 'declined') {
      // bankın imtinası texniki xətadan (failed) ayrı saxlanır
      orders.update(orderId, { status: 'declined', paymentId: charge.id });
      throw new AppError(402, 'payment_declined', { reason: charge.reason });
    }

    const labels = held.map((seat) => seat.label);
    db.transaction(() => {
      orders.update(orderId, { status: 'paid', paymentId: charge.id, paidAt: now });
      seats.setStatus(cart.eventId, labels, 'sold');
    });
    for (const label of labels) await bus.emit('seat.sold', { eventId: cart.eventId, label });
    await bus.emit('order.paid', { orderId, eventId: cart.eventId, amount: totalCents, seats: labels, at: now });
    await this.closeIfFull(cart.eventId);
    return this.receipt(orderId);
  }

  receipt(orderId: string) {
    const { orders, events, settings } = this.#deps;
    const order = orders.require(orderId);
    return {
      id: order.id,
      status: order.status,
      event: events.require(order.eventId).title,
      buyer: order.buyerName,
      seats: orders.items(orderId).map((item) => item.label),
      totalCents: order.totalCents,
      total: formatMoney(order.totalCents, settings.get('app.currency')),
      tickets: orders.tickets(orderId).map((ticket) => ticket.code),
    };
  }

  private charge(orderId: string, amountCents: number, token: string): ChargeResult {
    try {
      return this.#deps.payments.charge({ token, amountCents, reference: orderId });
    } catch {
      this.#deps.orders.update(orderId, { status: 'failed' });
      throw new AppError(503, 'payment_unavailable');
    }
  }

  private async closeIfFull(eventId: string): Promise<void> {
    const { free, held } = this.#deps.seats.counts(eventId);
    if (free + held > 0) return;
    this.#deps.events.setStatus(eventId, 'sold_out');
    await this.#deps.bus.emit('event.soldout', { eventId });
  }
}
