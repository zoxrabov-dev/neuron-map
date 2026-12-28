import type { Database } from './database.ts';
import { AppError } from '../lib/util.ts';

export interface Order {
  id: string;
  eventId: string;
  buyerName: string;
  buyerEmail: string;
  locale: string;
  status: string;
  subtotalCents: number;
  discountCents: number;
  feeCents: number;
  totalCents: number;
  paymentId: string | null;
  createdAt: string;
  paidAt: string | null;
  refundedAt: string | null;
  refundedCents: number;
}

export interface OrderItem {
  orderId: string;
  label: string;
  zone: string;
  priceCents: number;
}

export interface Ticket {
  code: string;
  orderId: string;
  eventId: string;
  label: string;
  status: 'valid' | 'used' | 'refunded';
  issuedAt: string;
  checkedAt: string | null;
  gate: string | null;
}

export class OrderRepo {
  #db: Database;

  constructor(db: Database) {
    this.#db = db;
  }

  create(order: Partial<Order>, items: Omit<OrderItem, 'orderId'>[]): void {
    this.#db.transaction(() => {
      this.#db.insert('orders', order);
      for (const { label, zone, priceCents } of items) {
        this.#db.insert('order_items', { orderId: order.id, label, zone, priceCents });
      }
    });
  }

  find(id: string): Order | undefined {
    return this.#db.one<Order>('SELECT * FROM orders WHERE id = ?', id);
  }

  require(id: string): Order {
    const order = this.find(id);
    if (!order) throw new AppError(404, 'not_found');
    return order;
  }

  update(id: string, changes: Partial<Order>): void {
    this.#db.update('orders', id, changes);
  }

  items(orderId: string): OrderItem[] {
    return this.#db.all<OrderItem>('SELECT * FROM order_items WHERE order_id = ? ORDER BY rowid', orderId);
  }

  byEmail(email: string): Order[] {
    return this.#db.all<Order>(
      `SELECT * FROM orders WHERE buyer_email = ? AND paid_at IS NOT NULL ORDER BY paid_at DESC`,
      email,
    );
  }

  ofEvent(eventId: string): Order[] {
    return this.#db.all<Order>('SELECT * FROM orders WHERE event_id = ? ORDER BY created_at, rowid', eventId);
  }

  addTicket(ticket: Pick<Ticket, 'code' | 'orderId' | 'eventId' | 'label' | 'issuedAt'>): void {
    this.#db.insert('tickets', ticket);
  }

  tickets(orderId: string): Ticket[] {
    return this.#db.all<Ticket>('SELECT * FROM tickets WHERE order_id = ? ORDER BY rowid', orderId);
  }

  ticketByCode(code: string): Ticket | undefined {
    return this.#db.one<Ticket>('SELECT * FROM tickets WHERE code = ?', code);
  }

  markUsed(code: string, at: string, gate: string): boolean {
    return (
      this.#db.run(
        `UPDATE tickets SET status = 'used', checked_at = ?, gate = ? WHERE code = ? AND status = 'valid'`,
        at,
        gate,
        code,
      ) > 0
    );
  }

  refundTickets(orderId: string): number {
    return this.#db.run(`UPDATE tickets SET status = 'refunded' WHERE order_id = ?`, orderId);
  }

  usedCount(eventId: string): number {
    return this.#db.one<{ total: number }>(
      `SELECT COUNT(*) AS total FROM tickets WHERE event_id = ? AND status = 'used'`,
      eventId,
    )!.total;
  }
}
