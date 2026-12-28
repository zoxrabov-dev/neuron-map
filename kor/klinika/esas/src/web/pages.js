import { redirect, sendHtml, setCookie } from '../core/http.js';
import { AppError, notFound } from '../core/errors.js';
import { addDays, dateOf, isDate } from '../util/dates.js';
import { reportLines, reportNames, runReport } from '../domain/reports.js';
import { SESSION_COOKIE } from '../domain/auth.js';

export function rangeFrom(query, clock) {
  const today = dateOf(clock());
  const from = isDate(query.from) ? query.from : today;
  const to = isDate(query.to) && query.to >= from ? query.to : from;
  return { from, to };
}

export function registerPages(router, app) {
  const { auth, booking, billing, schedule, repos, clock, config, templates, texts } = app;

  function show(res, name, user, data, status) {
    const html = templates.page(name, {
      clinic: config.name,
      user,
      canBook: auth.can(user, 'appointment.book'),
      canReport: auth.can(user, 'report.view'),
      ...data,
    });
    sendHtml(res, html, status);
  }

  router.get('/', ({ res }) => redirect(res, '/queue'), { open: true });

  router.get('/login', ({ res }) => show(res, 'login', null, { title: 'Giriş' }), { open: true });

  router.post('/login', ({ res, body }) => {
    try {
      const user = auth.login(body.login, body.password);
      setCookie(res, SESSION_COOKIE, auth.issue(user), config.sessionHours * 3600);
      redirect(res, '/queue');
    } catch (error) {
      if (!(error instanceof AppError)) throw error;
      show(res, 'login', null, { title: 'Giriş', login: body.login, error: texts.error[error.code] }, error.status);
    }
  }, { open: true });

  router.post('/logout', ({ res }) => {
    setCookie(res, SESSION_COOKIE, '', 0);
    redirect(res, '/login');
  }, { open: true });

  router.get('/queue', ({ res, query, user }) => {
    const date = isDate(query.date) ? query.date : dateOf(clock());
    const rows = booking.day(date).filter((row) => !user.doctorId || row.doctorId === user.doctorId);
    show(res, 'queue', user, {
      title: 'Növbə',
      script: 'queue',
      date,
      prev: addDays(date, -1),
      next: addDays(date, 1),
      rows,
    });
  }, { action: 'appointment.view' });

  router.get('/book', ({ res, user }) => {
    show(res, 'book', user, {
      title: 'Yeni qəbul',
      script: 'booking',
      date: dateOf(clock()),
      doctors: repos.doctors.all('fullName'),
      services: repos.services.all(),
    });
  }, { action: 'appointment.book' });

  router.get('/doctors/:id', ({ res, params, user }) => {
    const doctor = repos.doctors.get(Number(params.id));
    if (!doctor) throw notFound('doctor');
    const days = schedule.weekView(doctor.id, dateOf(clock()));
    show(res, 'doctor', user, { title: doctor.fullName, doctor, days });
  }, { action: 'appointment.view' });

  router.get('/reports', ({ res, query, user }) => {
    const range = rangeFrom(query, clock);
    const chosen = query.name || reportNames()[0];
    const report = runReport(chosen, app, range);
    show(res, 'reports', user, {
      title: 'Hesabat',
      ...range,
      report,
      lines: reportLines(report).map((cells) => ({ cells })),
      names: reportNames().map((name) => ({ name, title: texts.report[name], selected: name === chosen })),
    });
  }, { action: 'report.view' });

  router.get('/receipt/:id', ({ res, params, user }) => {
    show(res, 'receipt', user, { title: 'Qəbz', ...billing.receipt(params.id) });
  }, { action: 'payment.create' });
}
