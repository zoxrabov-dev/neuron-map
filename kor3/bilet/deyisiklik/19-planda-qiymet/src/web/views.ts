import { readFileSync } from 'node:fs';
import type { Container } from '../core/container.ts';
import type { EventRepo } from '../db/eventRepo.ts';
import type { OrderRepo, Ticket } from '../db/orderRepo.ts';
import type { Seat, SeatRepo } from '../db/seatRepo.ts';
import { addMinutes, escapeHtml, formatDate, formatMoney } from '../lib/util.ts';
import type { Mail } from '../notify/jobs.ts';
import type { Translate } from './i18n.ts';

const TEMPLATES = new URL('../../templates/', import.meta.url);
const cache = new Map<string, string>();

export function loadTemplate(name: string): string {
  let source = cache.get(name);
  if (source === undefined) {
    source = readFileSync(new URL(name, TEMPLATES), 'utf8');
    cache.set(name, source);
  }
  return source;
}

// {{ad}}, {{t:açar}} və {{#siyahı}} … {{/siyahı}}
export function render(source: string, data: Record<string, any>, t: (key: string) => string): string {
  return source
    .replace(/\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (_, name, inner) =>
      (data[name] ?? []).map((item: object) => render(inner, { ...data, ...item }, t)).join(''),
    )
    .replace(/\{\{t:([\w.]+)\}\}/g, (_, key) => escapeHtml(t(key)))
    .replace(/\{\{(\w+)\}\}/g, (_, name) => escapeHtml(data[name]));
}

export function ticketModel(c: Container, ticket: Ticket, locale: string) {
  const settings = c.get('settings');
  const offset = settings.get('app.offsetMinutes');
  const orders = c.get<OrderRepo>('orders');
  const order = orders.require(ticket.orderId);
  const event = c.get<EventRepo>('events').require(ticket.eventId);
  const item = orders.items(order.id).find((entry) => entry.label === ticket.label)!;
  const [row, seat] = ticket.label.split('-');
  return {
    code: ticket.code,
    holder: order.buyerName,
    eventTitle: event.title,
    startsAt: formatDate(event.startsAt, offset),
    gatesAt: formatDate(addMinutes(event.startsAt, -settings.get('gate.openMinutesBefore')), offset).slice(11),
    row,
    seat,
    zone: item.zone,
    zoneName: c.get<Translate>('t')(locale, `zone.${item.zone}`),
    price: formatMoney(item.priceCents, settings.get('app.currency')),
  };
}

export function ticketHtml(c: Container, ticket: Ticket, locale: string): string {
  const t = c.get<Translate>('t');
  return render(loadTemplate('ticket.html'), { lang: locale, ...ticketModel(c, ticket, locale) }, (key) => t(locale, key));
}

export function ticketMail(c: Container, orderId: string, codes: string[]): Mail {
  const orders = c.get<OrderRepo>('orders');
  const t = c.get<Translate>('t');
  const order = orders.require(orderId);
  const event = c.get<EventRepo>('events').require(order.eventId);
  const tickets = codes.map((code) => ticketModel(c, orders.ticketByCode(code) as Ticket, order.locale));
  const data = {
    greeting: t(order.locale, 'mail.greeting', { name: order.buyerName }),
    eventTitle: event.title,
    startsAt: formatDate(event.startsAt, c.get('settings').get('app.offsetMinutes')),
    countLine: t(order.locale, 'mail.count', { count: tickets.length }),
    tickets,
  };
  return {
    to: order.buyerEmail,
    subject: t(order.locale, 'mail.tickets_subject', { event: event.title }),
    html: render(loadTemplate('mail.html'), data, (key) => t(order.locale, key)),
  };
}

export function hallMapHtml(c: Container, eventId: string, locale: string): string {
  const events = c.get<EventRepo>('events');
  const event = events.require(eventId);
  const t = c.get<Translate>('t');
  const currency = c.get('settings').get('app.currency');
  const prices = new Map(
    events.zones(eventId).map((zone) => [zone.name, formatMoney(zone.priceCents, currency, { compact: true })]),
  );
  const rows = new Map<string, Seat[]>();
  for (const seat of c.get<SeatRepo>('seats').list(eventId)) {
    rows.set(seat.rowName, [...(rows.get(seat.rowName) ?? []), seat]);
  }
  const body = [...rows].map(([name, seats]) => {
    const buttons = seats.map((seat) => {
      const title = `${t(locale, `zone.${seat.zone}`)}, ${seat.label}, ${prices.get(seat.zone)}`;
      const disabled = seat.status === 'free' ? '' : ' disabled';
      return `<button class="seat seat--${seat.status}" data-seat="${seat.label}" title="${title}"${disabled}>${seat.seatNo}</button>`;
    });
    return `<div class="hall__row"><span class="hall__name">${name}</span>${buttons.join('')}</div>`;
  });
  return [
    `<section class="hall" data-event="${event.id}">`,
    `<h1>${escapeHtml(event.title)}</h1>`,
    ...body,
    `<p><span id="gate-count">${c.get('gate').entered(eventId)}</span></p>`,
    '</section>',
  ].join('\n');
}
