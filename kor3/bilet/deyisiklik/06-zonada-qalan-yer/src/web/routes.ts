import type { Container } from '../core/container.ts';
import type { EventRepo } from '../db/eventRepo.ts';
import type { OrderRepo } from '../db/orderRepo.ts';
import type { SeatRepo } from '../db/seatRepo.ts';
import type { GateService } from '../gate/gate.ts';
import { AppError, formatDate, formatMoney } from '../lib/util.ts';
import { validate, ValidationError } from '../lib/validate.ts';
import type { LiveHub } from '../notify/live.ts';
import type { StatsService } from '../report/stats.ts';
import type { Translate } from './i18n.ts';
import { html, json } from './router.ts';
import type { Middleware, Router, WebRequest, WebResponse } from './router.ts';
import { hallMapHtml, ticketHtml } from './views.ts';

type RouteHandler = (c: Container, req: WebRequest) => WebResponse | Promise<WebResponse>;

// Sadə əməliyyatlar xidmətin metodu ilə yazılır; sxem varsa, sorğu əvvəl yoxlanır.
const ROUTES: Array<[method: string, path: string, target: string | RouteHandler, schema?: string, status?: number]> = [
  ['GET', '/api/config', publicConfig],
  ['GET', '/api/events', listEvents],
  ['GET', '/api/events/:id', showEvent],
  ['GET', '/events/:id/hall', hallPage],
  ['GET', '/events/:id/live', liveStream],
  ['POST', '/api/carts', 'cart.open', 'cart.open', 201],
  ['GET', '/api/carts/:id', 'cart.summary'],
  ['POST', '/api/carts/:id/seats', 'cart.add', 'cart.add'],
  ['DELETE', '/api/carts/:id/seats', 'cart.drop', 'cart.drop'],
  ['POST', '/api/carts/:id/pick', 'cart.pick', 'cart.pick'],
  ['POST', '/api/carts/:id/promo', 'cart.promo', 'cart.promo'],
  ['POST', '/api/carts/:id/extend', 'cart.extend'],
  ['POST', '/api/carts/:id/pay', 'checkout.pay', 'checkout.pay', 201],
  ['GET', '/api/orders', myOrders],
  ['GET', '/api/orders/:id', 'checkout.receipt'],
  ['GET', '/api/orders/:id/refund', 'refunds.preview'],
  ['POST', '/api/orders/:id/refund', 'refunds.request', 'refund.request'],
  ['GET', '/tickets/:code', ticketPage],
  ['POST', '/api/gate/:id/scan', scanTicket, 'gate.scan'],
  ['GET', '/admin/today', todayBoard],
  ['GET', '/admin/events/:id/report', eventReport],
  ['GET', '/admin/events/:id/orders.csv', ordersFile],
];

export function registerRoutes(c: Container, router: Router): void {
  router.use(catchErrors(c));
  router.use(pickLocale(c));
  router.use(adminOnly(c));
  for (const [method, path, target, schema, status = 200] of ROUTES) {
    router.add(method, path, async (req) => {
      const body = schema ? validate(schema, req.body) : req.body;
      if (typeof target !== 'string') return target(c, { ...req, body });
      const args = req.params.id === undefined ? [body] : [req.params.id, body];
      return json(await c.action(target)(...args), status);
    });
  }
}

/* ---------- aralıq qatlar ---------- */

function catchErrors(c: Container): Middleware {
  return async (req, next) => {
    try {
      return await next();
    } catch (error) {
      const t = c.get<Translate>('t');
      if (error instanceof ValidationError) {
        const message = t(req.locale, 'error.bad_request');
        return json({ error: { code: 'bad_request', message, issues: error.issues } }, 422);
      }
      if (error instanceof AppError) {
        const message = t(req.locale, `error.${error.code}`, error.params);
        return json({ error: { code: error.code, message } }, error.status);
      }
      return json({ error: { code: 'internal', message: (error as Error).message } }, 500);
    }
  };
}

function pickLocale(c: Container): Middleware {
  return (req, next) => {
    req.locale = c.get('i18n').pickLocale(req.query.lang ?? req.headers['accept-language']);
    return next();
  };
}

function adminOnly(c: Container): Middleware {
  return (req, next) => {
    if (req.path.startsWith('/admin') && req.headers['x-admin-key'] !== c.get('settings').get('app.adminKey')) {
      throw new AppError(403, 'forbidden');
    }
    return next();
  };
}

/* ---------- alıcı ---------- */

export function publicConfig(c: Container): WebResponse {
  const settings = c.get('settings');
  return json({
    name: settings.get('app.name'),
    currency: settings.get('app.currency'),
    locales: c.get('i18n').locales,
    holdMinutes: settings.get('booking.holdMinutes', 15),
    maxSeats: settings.get('booking.maxSeats', 10),
  });
}

export function listEvents(c: Container): WebResponse {
  const offset = c.get('settings').get('app.offsetMinutes');
  const events = c.get<EventRepo>('events').upcoming(c.get('clock').now().toISOString());
  return json(
    events.map(({ id, title, startsAt, status }) => ({ id, title, status, startsAt, date: formatDate(startsAt, offset) })),
  );
}

export function showEvent(c: Container, req: WebRequest): WebResponse {
  const events = c.get<EventRepo>('events');
  const currency = c.get('settings').get('app.currency');
  const { id, title, hall, startsAt, status } = events.require(req.params.id);
  const seats = c.get<SeatRepo>('seats');
  const left = seats.freeByZone(id);
  const zones = events.zones(id).map((zone) => ({
    name: zone.name,
    title: c.get<Translate>('t')(req.locale, `zone.${zone.name}`),
    price: formatMoney(zone.priceCents, currency),
    free: left[zone.name] ?? 0,
  }));
  const { free } = seats.counts(id);
  return json({ id, title, hall, startsAt, status, zones, freeSeats: free });
}

export function hallPage(c: Container, req: WebRequest): WebResponse {
  return html(hallMapHtml(c, req.params.id, req.locale));
}

export function liveStream(c: Container, req: WebRequest): WebResponse {
  const { id } = c.get<EventRepo>('events').require(req.params.id);
  const last = req.headers['last-event-id'];
  return {
    status: 200,
    headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' },
    body: '',
    stream: (write) => c.get<LiveHub>('live').connect(id, write, last === undefined ? undefined : Number(last)),
  };
}

export function myOrders(c: Container, req: WebRequest): WebResponse {
  const email = (req.query.email ?? '').trim();
  const orders = email ? c.get<OrderRepo>('orders').byEmail(email) : [];
  return json(orders.map(({ id, eventId, status, totalCents }) => ({ id, eventId, status, totalCents })));
}

export function ticketPage(c: Container, req: WebRequest): WebResponse {
  const ticket = c.get<OrderRepo>('orders').ticketByCode(req.params.code);
  if (!ticket) throw new AppError(404, 'not_found');
  return html(ticketHtml(c, ticket, req.locale));
}

/* ---------- qapı və kassa ---------- */

export async function scanTicket(c: Container, req: WebRequest): Promise<WebResponse> {
  const { allowed, result, ...details } = await c.get<GateService>('gate').scan(req.params.id, req.body);
  const message = c.get<Translate>('t')(req.locale, `gate.${result}`, details);
  return json({ allowed, message }, allowed ? 200 : 409);
}

export function todayBoard(c: Container): WebResponse {
  return json(c.get<StatsService>('stats').today());
}

export function eventReport(c: Container, req: WebRequest): WebResponse {
  const stats = c.get<StatsService>('stats');
  const { id, title } = c.get<EventRepo>('events').require(req.params.id);
  return json({
    title,
    days: stats.salesByDay(id),
    zones: stats.byZone(id),
    occupancy: stats.occupancy(id),
    conversion: stats.conversion(id),
    entered: c.get<GateService>('gate').entered(id),
  });
}

export function ordersFile(c: Container, req: WebRequest): WebResponse {
  const { id } = c.get<EventRepo>('events').require(req.params.id);
  return {
    status: 200,
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${id}.csv"`,
    },
    body: c.get<StatsService>('stats').exportCsv(id),
  };
}
