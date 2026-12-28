import type { EventBus } from '../core/bus.ts';
import type { Settings } from '../core/settings.ts';
import type { Database } from '../db/database.ts';
import type { EventRepo } from '../db/eventRepo.ts';
import type { Order, OrderRepo } from '../db/orderRepo.ts';
import type { SeatRepo } from '../db/seatRepo.ts';
import { AppError, daysBetween, formatMoney, percentOf } from '../lib/util.ts';
import type { Clock } from '../lib/util.ts';
import type { PaymentGateway } from './payments.ts';

export interface RefundRules {
  fullDays: number;
  partialDays: number;
  partialPercent: number;
  keepFee: boolean;
}

export const refundPolicy = {
  percent(rules: RefundRules, now: Date | string, startsAt: string): number {
    const days = daysBetween(now, startsAt);
    if (days >= rules.fullDays) return 100;
    return days >= rules.partialDays ? rules.partialPercent : 0;
  },

  amount(rules: RefundRules, order: Pick<Order, 'totalCents' | 'feeCents'>, percent: number): number {
    const base = rules.keepFee ? order.totalCents - order.feeCents : order.totalCents;
    return percentOf(base, percent);
  },
};

export interface RefundDeps {
  db: Database;
  events: EventRepo;
  seats: SeatRepo;
  orders: OrderRepo;
  payments: PaymentGateway;
  bus: EventBus;
  settings: Settings;
  clock: Clock;
}

export class RefundService {
  #deps: RefundDeps;

  constructor(deps: RefundDeps) {
    this.#deps = deps;
  }

  preview(orderId: string) {
    const { orders, events, settings, clock } = this.#deps;
    const order = orders.require(orderId);
    const rules = settings.get<RefundRules>('refund');
    const percent = refundPolicy.percent(rules, clock.now(), events.require(order.eventId).startsAt);
    const amountCents = refundPolicy.amount(rules, order, percent);
    return { percent, amountCents, amount: formatMoney(amountCents, settings.get('app.currency')) };
  }

  async request(orderId: string, { email, reason = '' }: { email: string; reason?: string }) {
    const { db, orders, events, seats, payments, bus, clock } = this.#deps;
    const order = orders.require(orderId);
    if (order.buyerEmail !== email) throw new AppError(403, 'forbidden');
    if (order.status === 'refunded') throw new AppError(409, 'already_refunded');
    if (order.status !== 'paid') throw new AppError(404, 'not_found');
    if (orders.tickets(orderId).some((ticket) => ticket.status === 'used')) throw new AppError(409, 'ticket_used');

    const { percent, amountCents, amount } = this.preview(orderId);
    if (percent === 0) throw new AppError(409, 'refund_closed');
    payments.refund(order.paymentId as string, amountCents);

    const labels = orders.items(orderId).map((item) => item.label);
    db.transaction(() => {
      orders.update(orderId, {
        status: 'refunded',
        refundedAt: clock.now().toISOString(),
        refundedCents: amountCents,
      });
      orders.refundTickets(orderId);
      seats.release(order.eventId, labels);
    });
    if (events.require(order.eventId).status === 'sold_out') events.setStatus(order.eventId, 'on_sale');

    for (const label of labels) await bus.emit('seat.released', { eventId: order.eventId, label });
    await bus.emit('order.refunded', { orderId, eventId: order.eventId, amount: amountCents, reason });
    return { id: orderId, percent, amountCents, amount };
  }
}
