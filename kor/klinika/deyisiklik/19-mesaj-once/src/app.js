import { createServer } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig, loadRoles, loadTexts, readJson } from './core/config.js';
import { AppError, describeError } from './core/errors.js';
import { createBus } from './core/events.js';
import { readBody, readCookies, redirect, sendHtml, sendJson, sendStatic } from './core/http.js';
import { Router } from './core/router.js';
import { createTemplates } from './core/templates.js';
import { AppointmentRepo } from './db/appointments.js';
import { inTransaction, openDatabase } from './db/open.js';
import { createPayments } from './db/payments.js';
import { Repo } from './db/repo.js';
import { createAudit } from './domain/audit.js';
import { createAuth, hashPassword, SESSION_COOKIE } from './domain/auth.js';
import { createBilling } from './domain/billing.js';
import { BookingService } from './domain/booking.js';
import { Notifier } from './domain/notifications.js';
import { createReminders } from './domain/reminders.js';
import { digest } from './domain/reports.js';
import { createSchedule } from './domain/schedule.js';
import { createWaitlist } from './domain/waitlist.js';
import { createJobs } from './jobs.js';
import { dateOf, formatDate, splitStamp } from './util/dates.js';
import { formatMoney } from './util/money.js';
import { registerApi } from './web/api.js';
import { registerPages } from './web/pages.js';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));

function createRepos(db) {
  return {
    users: new Repo(db, 'users'),
    patients: new Repo(db, 'patients'),
    doctors: new Repo(db, 'doctors'),
    doctorHours: new Repo(db, 'doctor_hours'),
    services: new Repo(db, 'services'),
    outbox: new Repo(db, 'outbox'),
    reminders: new Repo(db, 'reminders'),
    waitlist: new Repo(db, 'waitlist'),
    audit: new Repo(db, 'audit_log'),
    appointments: new AppointmentRepo(db),
    payments: createPayments(db),
  };
}

const templateFilters = (texts) => ({
  money: formatMoney,
  date: formatDate,
  time: (stamp) => splitStamp(stamp).time,
  stamp: (stamp) => {
    const { date, time } = splitStamp(stamp);
    return `${formatDate(date)} ${time}`;
  },
  status: (value) => texts.status[value],
  method: (value) => texts.method[value],
});

// Jurnal və mesaj əvvəl yazılır: ödəniş hissəsi xəta versə də, itmir
function wireListeners({ audit, billing, notifier }) {
  audit.listen();
  notifier.listen();
  billing.listen();
}

function defineJobs(jobs, app) {
  jobs.define('reminders.send', () => app.reminders.sendDue());
  jobs.define('appointments.noShow', () => app.booking.markNoShows());
  jobs.define('outbox.flush', () => app.notifier.flush());
  jobs.define('reports.digest', () => {
    const today = dateOf(app.clock());
    app.notifier.enqueue('email', app.config.reports.digestTo, digest(app, { from: today, to: today }));
    return 1;
  });
}

// Boş bazaya ilk istifadəçi, xidmət və həkimləri yazır
export function seed(app, data = readJson(ROOT, 'ayar', 'baslangic.json')) {
  if (app.repos.users.count() > 0) return false;
  inTransaction(app.db, () => {
    for (const service of data.services) app.repos.services.insert(service);
    for (const { hours, ...doctor } of data.doctors) {
      app.schedule.setHours(app.repos.doctors.insert(doctor).id, hours);
    }
    for (const { password, ...user } of data.users) {
      app.repos.users.insert({ ...user, passwordHash: hashPassword(password) });
    }
  });
  return true;
}

export function createApp({
  dbFile = ':memory:',
  clock = () => new Date(),
  transport = (message) => console.log(`[${message.channel}] ${message.to}: ${message.body}`),
  secret = 'yerli-acar',
  settings = {},
  onError = (error) => console.error(error),
} = {}) {
  const config = loadConfig(ROOT, settings);
  const texts = loadTexts(ROOT);
  const db = openDatabase(dbFile, join(ROOT, 'miqrasiya'));
  const repos = createRepos(db);
  const bus = createBus();
  const base = { config, texts, db, repos, bus, clock, transport };

  const schedule = createSchedule(base);
  const booking = new BookingService({ ...base, schedule });
  const app = {
    ...base,
    schedule,
    booking,
    billing: createBilling(base),
    audit: createAudit(base),
    notifier: new Notifier(base),
    auth: createAuth({ ...base, roles: loadRoles(ROOT), secret }),
    templates: createTemplates(join(ROOT, 'sablon'), templateFilters(texts)),
    jobs: createJobs({ config, clock, onError }),
  };
  wireListeners(app);
  app.reminders = createReminders(base);
  app.waitlist = createWaitlist({ ...base, booking });
  defineJobs(app.jobs, app);

  const router = new Router();
  registerPages(router, app);
  registerApi(router, app);

  async function serve(req, res, url) {
    const path = url.pathname;
    if (path.startsWith('/css/') || path.startsWith('/js/')) return sendStatic(res, join(ROOT, 'public'), path);
    const route = router.match(req.method, path);
    if (route.status === 404) throw new AppError('not_found', 404);
    if (route.status === 405) throw new AppError('method_not_allowed', 405);

    const user = auth.userFrom(readCookies(req)[SESSION_COOKIE]);
    if (!route.options.open) {
      if (!user) throw new AppError('auth_required', 401);
      if (route.options.action) auth.check(user, route.options.action);
    }
    const isApi = path.startsWith('/api/');
    if (isApi && req.method === 'POST' && req.headers['x-klinika'] !== '1') throw new AppError('bad_request');
    const body = req.method === 'POST' ? await readBody(req) : null;
    return route.handler({ req, res, body, user, params: route.params, query: Object.fromEntries(url.searchParams) });
  }
  const { auth } = app;

  async function handle(req, res) {
    const url = new URL(req.url, 'http://klinika.local');
    try {
      await serve(req, res, url);
    } catch (error) {
      const { status, body } = describeError(error, texts);
      if (status === 500) onError(error);
      if (url.pathname.startsWith('/api/')) sendJson(res, body, status);
      else if (status === 401) redirect(res, '/login');
      else sendHtml(res, app.templates.page('error', { clinic: config.name, title: body.message, status }), status);
    }
  }

  return Object.assign(app, {
    handle,
    listen: (port = config.port) => new Promise((resolve) => {
      const server = createServer(handle).listen(port, '127.0.0.1', () => resolve(server));
    }),
    close: () => {
      app.jobs.stop();
      db.close();
    },
  });
}
