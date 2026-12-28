import { AppError, invalid, notFound } from '../core/errors.js';
import { sendCsv, sendJson } from '../core/http.js';
import { formatDate, isDate, splitStamp } from '../util/dates.js';
import { formatMoney } from '../util/money.js';
import { cleanName, normalizePhone } from '../util/text.js';
import { reportCsv, runReport } from '../domain/reports.js';
import { rangeFrom } from './pages.js';

const EDITABLE = ['booking.maxActivePerPatient', 'booking.horizonDays', 'cancel.lateFeePercent', 'reminders.hoursBefore'];

const withStatus = (appointment, texts, note) => ({
  id: appointment.id,
  status: appointment.status,
  statusText: texts.status[appointment.status],
  ...(note ? { note } : {}),
});

const whenText = ({ startsAt }) => {
  const { date, time } = splitStamp(startsAt);
  return `${formatDate(date)} saat ${time}`;
};

function changePatient({ repos }, { id, ...fields }) {
  const changes = {};
  if (fields.fullName !== undefined) changes.fullName = cleanName(fields.fullName);
  if (fields.phone !== undefined) changes.phone = normalizePhone(fields.phone);
  if (fields.note !== undefined) changes.note = String(fields.note);
  if (fields.vip !== undefined) changes.vip = Boolean(fields.vip);
  if (changes.fullName === '') throw invalid('fullName');
  const patient = repos.patients.update(Number(id), changes);
  if (!patient) throw notFound('patient');
  return { id: patient.id, fullName: patient.fullName, phone: patient.phone, vip: Boolean(patient.vip), note: patient.note };
}

function changeSetting({ config }, { key, value }) {
  if (!EDITABLE.includes(key)) throw invalid('key');
  if (!Number.isInteger(value) || value < 0) throw invalid('value');
  const [section, name] = key.split('.');
  config[section][name] = value;
  return { key, value };
}

const COMMANDS = {
  'appointment.book': ({ booking, texts }, args) => {
    const appointment = booking.book(args);
    return withStatus(appointment, texts, `Yazıldı: ${whenText(appointment)}, ${appointment.doctor}`);
  },
  'appointment.move': ({ booking, texts }, { id, date, time }) => {
    const appointment = booking.move(id, { date, time });
    return withStatus(appointment, texts, `Yeni vaxt: ${whenText(appointment)}`);
  },
  'appointment.cancel': ({ booking, texts }, { id }) => {
    const cancelled = booking.cancel(id);
    const note = cancelled.refund ? `Qaytarılan məbləğ: ${formatMoney(cancelled.refund)}` : '';
    return { ...withStatus(cancelled, texts, note), refund: cancelled.refund };
  },
  'appointment.arrive': ({ booking, texts }, { id }) => withStatus(booking.arrive(id), texts),
  'appointment.complete': ({ booking, texts }, { id }) => withStatus(booking.complete(id), texts),
  'payment.create': ({ billing }, args) => {
    const { payment, balance } = billing.pay(args);
    return { id: payment.id, balance, note: `Qalan borc: ${formatMoney(balance)}` };
  },
  'waitlist.join': ({ waitlist }, args) => ({ id: waitlist.join(args).id }),
  'patient.update': changePatient,
  'settings.update': changeSetting,
  'job.run': ({ jobs }, { name }) => ({ name, done: jobs.run(name) }),
};

export function registerApi(router, app) {
  const { auth, audit, billing, repos, schedule, clock } = app;
  const ok = (res, result) => sendJson(res, { ok: true, result });

  router.post('/api/command', ({ res, body, user }) => {
    const { command, args = {} } = body;
    const run = Object.hasOwn(COMMANDS, command ?? '') ? COMMANDS[command] : null;
    if (!run) throw new AppError('unknown_command', 404, { command });
    auth.check(user, command);
    ok(res, run(app, args, user));
  });

  router.get('/api/slots', ({ res, query }) => {
    if (!isDate(query.date)) throw invalid('date');
    const service = query.service ? repos.services.get(Number(query.service)) : null;
    ok(res, schedule.freeSlots(Number(query.doctor), query.date, service?.duration));
  }, { action: 'appointment.book' });

  router.get('/api/reports/:name.csv', ({ res, params, query }) => {
    const range = rangeFrom(query, clock);
    sendCsv(res, `${params.name}-${range.from}.csv`, reportCsv(runReport(params.name, app, range)));
  }, { action: 'report.view' });

  router.get('/api/reports/:name', ({ res, params, query }) => {
    const { title, rows, totals } = runReport(params.name, app, rangeFrom(query, clock));
    ok(res, { title, rows, totals });
  }, { action: 'report.view' });

  router.get('/api/debts.csv', ({ res }) => sendCsv(res, 'borclar.csv', billing.exportDebts()), { action: 'payment.export' });

  router.post('/api/debts', ({ res, body }) => ok(res, billing.importDebts(body)), { action: 'payment.import' });

  router.get('/api/audit', ({ res, query }) => {
    ok(res, audit.recent({ prefix: query.event, limit: Number(query.limit) || undefined }));
  }, { action: 'audit.view' });

  router.get('/api/health', ({ res }) => {
    const queued = repos.outbox.where({ state: 'queued' }).length;
    const failed = repos.outbox.where({ state: 'failed' }).length;
    sendJson(res, { ok: failed === 0, queued, failed, patients: repos.patients.count() });
  }, { open: true });
}
