import test from 'node:test';
import assert from 'node:assert/strict';
import { MONDAY, TUESDAY, openKlinika } from './komek/klinika.mjs';
import { digest, reportCsv, reportLines, runReport } from '../src/domain/reports.js';

const day = { from: TUESDAY, to: TUESDAY };

test('hesabat: gəlir üsula görə toplanır, qaytarılan çıxılır', (t) => {
  const { app, book } = openKlinika(t);
  const one = book();
  const two = book({ time: '11:00', serviceId: 2 });
  app.billing.pay({ appointmentId: one.id, amount: 40, method: 'card' });
  app.billing.pay({ appointmentId: two.id, amount: '60,50', method: 'cash' });
  app.booking.cancel(one.id);
  const report = runReport('income', app, { from: MONDAY, to: MONDAY });
  assert.deepEqual(reportLines(report), [
    ['Kart', '1', '40,00 ₼', '40,00 ₼', '0,00 ₼'],
    ['Nağd', '1', '60,50 ₼', '0,00 ₼', '60,50 ₼'],
  ]);
  assert.equal(report.totals.net, 6050);
});

test('hesabat: aralığın son günü də yükə daxildir', (t) => {
  const { app, book } = openKlinika(t);
  book({ time: '11:00' });
  book({ time: '09:30', serviceId: 2 });
  const report = runReport('load', app, { from: MONDAY, to: TUESDAY });
  assert.deepEqual(reportLines(report), [['02.03.2026', '0', '0', ''], ['03.03.2026', '2', '90', '09:30']]);
});

test('hesabat: ləğv olunan qəbul yükə düşmür', (t) => {
  const { app, book } = openKlinika(t);
  app.booking.cancel(book().id);
  assert.equal(runReport('load', app, day).totals.visits, 0);
});

test('hesabat: xəstə siyahısı bütün xəstələri əlifba ilə verir', (t) => {
  const { app } = openKlinika(t);
  for (let i = 0; i < 130; i += 1) {
    app.repos.patients.insert({ fullName: `Xəstə ${String(130 - i).padStart(3, '0')}`, phone: `99450${1000000 + i}` });
  }
  const { rows } = runReport('patients', app, day);
  assert.equal(rows.length, 130);
  assert.equal(rows[0].fullName, 'Xəstə 001');
});

test('hesabat: gəlməyən xəstələr sayılır', (t) => {
  const { app, book, setTime } = openKlinika(t);
  book();
  book({ time: '09:00' });
  book({ time: '12:30', fullName: 'Kamran', phone: '0552223344' });
  setTime('2026-03-03 12:00');
  app.booking.markNoShows();
  assert.deepEqual(reportLines(runReport('noShow', app, day)), [['Nigar Quliyeva', '994501112233', '2']]);
});

test('hesabat: CSV başlıq və hər sətir üçün bir sətir verir', (t) => {
  const { app, book } = openKlinika(t);
  book();
  const lines = reportCsv(runReport('load', app, { from: MONDAY, to: TUESDAY })).trimEnd().split('\r\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[0].startsWith('Tarix'));
});

test('hesabat: naməlum ad xəta verir', (t) => {
  const { app } = openKlinika(t);
  assert.throws(() => runReport('yox', app, day), (error) => error.code === 'unknown_report');
});

test('hesabat: günün xülasəsi rəhbərə məktub kimi gedir', (t) => {
  const { app, book, sent, setTime } = openKlinika(t);
  const { id } = book();
  setTime('2026-03-03 13:30');
  app.billing.pay({ appointmentId: id, amount: 40 });
  assert.equal(digest(app, day), 'Şəfa Klinikası, 03.03.2026\nGəlir — Say: 1, Alınıb: 40,00 ₼, Qaytarılıb: 0,00 ₼, Qalır: 40,00 ₼\nHəkim yükü — Qəbul: 1, Dəqiqə: 30');
  app.jobs.run('reports.digest');
  app.notifier.flush();
  assert.equal(sent.at(-1).to, 'rehber@sefa.example');
});

test('işlər: ayardakı bütün işlər tanınır', (t) => {
  const { app, errors } = openKlinika(t);
  const results = app.jobs.tick();
  assert.deepEqual(errors, []);
  assert.deepEqual(Object.keys(results), app.config.jobs.map((j) => j.name));
});
