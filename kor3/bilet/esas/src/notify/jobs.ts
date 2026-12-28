import type { EventBus } from '../core/bus.ts';
import type { Container } from '../core/container.ts';
import type { OrderRepo } from '../db/orderRepo.ts';
import { formatMoney } from '../lib/util.ts';
import type { Translate } from '../web/i18n.ts';
import { ticketMail } from '../web/views.ts';
import type { Queue } from './queue.ts';

export interface Mail {
  to: string;
  subject: string;
  html: string;
}

export interface Mailer {
  sent: Mail[];
  send(mail: Mail): void;
}

// Məktubları yaddaşda saxlayır; əsl poçt serveri eyni metodla qoşulur.
export function createMailer(): Mailer {
  const sent: Mail[] = [];
  return {
    sent,
    send(mail) {
      if (!mail.to) throw new Error('Məktubun ünvanı yoxdur');
      sent.push({ ...mail });
    },
  };
}

export function registerJobs(c: Container): void {
  const queue = c.get<Queue>('queue');
  const settings = c.get('settings');

  queue.define('mail.tickets', ({ orderId, codes }) => {
    c.get<Mailer>('mailer').send(ticketMail(c, orderId, codes));
  });
  queue.define('mail.refund', ({ orderId, amount }) => sendRefundMail(c, orderId, amount));
  queue.define('webhook.deliver', (delivery) => c.get('webhooks').deliver(delivery), {
    maxAttempts: settings.get('webhooks.maxAttempts'),
  });
  queue.define('holds.expire', () => c.get('cart').expireHolds());
  queue.define('report.daily', () => sendDailyReport(c));

  for (const { job, everyMinutes } of settings.get('schedule')) queue.schedule(job, everyMinutes);
}

export function wireMail(c: Container): void {
  const bus = c.get<EventBus>('bus');
  bus.on('order.paid', ({ orderId }) => queueTicketMail(c, orderId));
  bus.on('order.refunded', ({ orderId, amount }) => c.get('queue').push('mail.refund', { orderId, amount }));
}

export function queueTicketMail(c: Container, orderId: string): number {
  const codes = c.get<OrderRepo>('orders').tickets(orderId).map((ticket) => ticket.code);
  return c.get<Queue>('queue').push('mail.tickets', { orderId, codes });
}

function sendRefundMail(c: Container, orderId: string, amountCents: number): void {
  const order = c.get<OrderRepo>('orders').require(orderId);
  const t = c.get<Translate>('t');
  const amount = formatMoney(amountCents, c.get('settings').get('app.currency'));
  c.get<Mailer>('mailer').send({
    to: order.buyerEmail,
    subject: t(order.locale, 'mail.refund_subject', { amount }),
    html: `<p>${t(order.locale, 'mail.greeting', { name: order.buyerName })}</p><p>${amount}</p>`,
  });
}

function sendDailyReport(c: Container): void {
  const settings = c.get('settings');
  const { day, orders, revenueCents, refundedCents, entered } = c.get('stats').today();
  c.get<Mailer>('mailer').send({
    to: settings.get('app.adminEmail'),
    subject: `Günün hesabatı: ${day}`,
    html: `<p>Sifariş: ${orders}</p><p>Satış: ${formatMoney(revenueCents)}</p><p>Qaytarma: ${formatMoney(refundedCents)}</p><p>Giriş: ${entered}</p>`,
  });
}
