import { createServer } from 'node:http';
import { runCommand } from './cli/commands.ts';
import { EventBus } from './core/bus.ts';
import { Container } from './core/container.ts';
import { loadSettings } from './core/settings.ts';
import { Database } from './db/database.ts';
import { EventRepo } from './db/eventRepo.ts';
import { OrderRepo } from './db/orderRepo.ts';
import { SeatRepo } from './db/seatRepo.ts';
import { TicketIssuer } from './gate/codes.ts';
import { GateService } from './gate/gate.ts';
import { systemClock } from './lib/util.ts';
import type { Clock } from './lib/util.ts';
import { createMailer, registerJobs, wireMail } from './notify/jobs.ts';
import { createLiveHub } from './notify/live.ts';
import { createQueue } from './notify/queue.ts';
import { WebhookService } from './notify/webhooks.ts';
import type { Transport } from './notify/webhooks.ts';
import { StatsService } from './report/stats.ts';
import { CartService } from './sales/cart.ts';
import { CheckoutService } from './sales/checkout.ts';
import { createFakeGateway } from './sales/payments.ts';
import { PricingService } from './sales/pricing.ts';
import { RefundService } from './sales/refunds.ts';
import { createI18n } from './web/i18n.ts';
import { createRouter, toNodeListener } from './web/router.ts';
import { registerRoutes } from './web/routes.ts';

export interface AppOptions {
  settings?: Record<string, any>;
  env?: Record<string, string | undefined>;
  dbFile?: string;
  clock?: Clock;
  transport?: Transport;
}

// Konteynerdən adları çəkilən xidmətləri bir obyektə yığır.
function pick(c: Container, ...names: string[]): any {
  return Object.fromEntries(names.map((name) => [name, c.get(name)]));
}

export function buildContainer(options: AppOptions = {}): Container {
  return new Container()
    .value('clock', options.clock ?? systemClock)
    .value('settings', loadSettings(options.settings, options.env))
    .value('transport', options.transport ?? ((url: string, init: any) => fetch(url, init)))
    .value('bus', new EventBus())
    .register('db', () => new Database(options.dbFile))
    .register('events', (c) => new EventRepo(c.get('db')))
    .register('seats', (c) => new SeatRepo(c.get('db')))
    .register('orders', (c) => new OrderRepo(c.get('db')))
    .register('i18n', (c) => createI18n(c.get('settings').get('app.locale')))
    .register('t', (c) => c.get('i18n').t)
    .register('mailer', createMailer)
    .register('queue', (c) => createQueue(c.get('db'), c.get('clock')))
    .register('payments', (c) => createFakeGateway(c.get('clock')))
    .register('pricing', (c) => new PricingService(c.get('events'), c.get('settings')))
    .register('cart', (c) => new CartService(pick(c, 'db', 'events', 'seats', 'pricing', 'bus', 'settings', 'clock')))
    .register(
      'checkout',
      (c) =>
        new CheckoutService(
          pick(c, 'db', 'cart', 'events', 'seats', 'orders', 'pricing', 'payments', 'bus', 'settings', 'clock'),
        ),
    )
    .register(
      'refunds',
      (c) => new RefundService(pick(c, 'db', 'events', 'seats', 'orders', 'payments', 'bus', 'settings', 'clock')),
    )
    .register('tickets', (c) => new TicketIssuer(c.get('orders'), c.get('clock'), c.get('settings')))
    .register('gate', (c) => new GateService(pick(c, 'orders', 'events', 'bus', 'settings', 'clock')))
    .register('stats', (c) => new StatsService(pick(c, 'db', 'orders', 'seats', 'bus', 'settings', 'clock')))
    .register('webhooks', (c) => new WebhookService(pick(c, 'db', 'bus', 'queue', 'settings', 'clock', 'transport')))
    .register('live', (c) => createLiveHub(c.get('bus'), c.get('settings')));
}

export function createApp(options: AppOptions = {}) {
  const container = buildContainer(options);
  // bildirişlər: növbə, məktub, webhook və canlı axın
  registerJobs(container);
  wireMail(container);
  for (const name of ['webhooks', 'live']) container.get(name);
  // satış: bilet və sayğaclar
  container.get('tickets').listen(container.get('bus'));
  container.get('stats');

  const router = createRouter();
  registerRoutes(container, router);
  return {
    container,
    router,
    get: <T = any>(name: string) => container.get<T>(name),
    handle: router.handle,
    run: (line: string) => runCommand(container, line),
    tick: () => container.get('queue').runDue(),
  };
}

export type App = ReturnType<typeof createApp>;

if (import.meta.main) {
  const app = createApp({ env: process.env, dbFile: process.env.BILET_DB ?? 'bilet.db' });
  const command = process.argv.slice(2).map((word) => (word.includes(' ') ? `"${word}"` : word)).join(' ');
  if (command) {
    console.log(await app.run(command));
  } else {
    const port = app.get('settings').get('app.port');
    createServer(toNodeListener(app.router)).listen(port, () => console.log(`http://localhost:${port}`));
    setInterval(app.tick, 30_000);
  }
}
