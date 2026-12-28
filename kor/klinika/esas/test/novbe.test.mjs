import test from 'node:test';
import assert from 'node:assert/strict';
import { TUESDAY, openKlinika } from './komek/klinika.mjs';

const code = (name) => (error) => error.code === name;

test('növbə: yazılan qəbul günün siyahısında görünür', (t) => {
  const { app, book } = openKlinika(t);
  book();
  const [row] = app.booking.day(TUESDAY);
  assert.equal(row.patient, 'Nigar Quliyeva');
  assert.equal(row.time, '10:00');
  assert.equal(row.price, 4000);
  assert.equal(row.status, 'booked');
});

test('növbə: eyni vaxta ikinci xəstə yazılmır', (t) => {
  const { book } = openKlinika(t);
  book();
  assert.throws(() => book({ fullName: 'Kamran', phone: '0552223344' }), code('slot_taken'));
});

test('növbə: köhnə xəstə telefonla tanınır, ikinci dəfə yaradılmır', (t) => {
  const { app, book } = openKlinika(t);
  const first = book();
  const second = book({ time: '11:00', fullName: '', phone: '+994 50 111 22 33' });
  assert.equal(second.patientId, first.patientId);
  assert.equal(app.repos.patients.count(), 1);
});

test('növbə: açıq növbə sayı həddi keçmir', (t) => {
  const { book } = openKlinika(t);
  for (const time of ['09:00', '10:00', '11:00']) book({ time });
  assert.throws(() => book({ time: '12:00' }), code('too_many_active'));
});

test('növbə: bir aydan uzaq tarix və yanlış tarix qəbul edilmir', (t) => {
  const { book } = openKlinika(t);
  assert.throws(() => book({ date: '2026-04-07' }), code('too_far'));
  assert.throws(() => book({ date: '2026-02-31' }), code('invalid_field'));
  assert.throws(() => book({ phone: '12' }), code('invalid_field'));
});

test('növbə: VIP xəstəyə endirim tətbiq olunur', (t) => {
  const { app, book } = openKlinika(t);
  const { patientId } = book();
  app.repos.patients.update(patientId, { vip: true });
  assert.equal(book({ time: '11:00', serviceId: 2 }).price, 5445);
});

test('növbə: köçürülən qəbulun köhnə vaxtı boşalır', (t) => {
  const { app, book } = openKlinika(t);
  const { id } = book();
  const moved = app.booking.move(id, { date: '2026-03-04', time: '15:00' });
  assert.equal(moved.id, id);
  assert.deepEqual(app.booking.day(TUESDAY), []);
  assert.equal(app.schedule.isFree(1, TUESDAY, '10:00', 30), true);
  assert.equal(app.schedule.isFree(1, '2026-03-04', '15:00', 30), false);
});

test('növbə: qəbul öz vaxtının üstünə sürüşdürülə bilir', (t) => {
  const { app, book } = openKlinika(t);
  const { id } = book({ serviceId: 2 });
  assert.ok(app.booking.move(id, { date: TUESDAY, time: '10:30' }).startsAt.endsWith('10:30'));
});

test('növbə: ləğv olunan vaxta yenidən yazmaq olur', (t) => {
  const { app, book } = openKlinika(t);
  const { id } = book();
  assert.equal(app.schedule.isFree(1, TUESDAY, '10:00', 30), false);
  app.booking.cancel(id);
  assert.equal(app.schedule.isFree(1, TUESDAY, '10:00', 30), true);
  assert.equal(book({ fullName: 'Kamran', phone: '0552223344' }).status, 'booked');
});

test('növbə: bitmiş qəbul ləğv edilmir, gəlməyən xəstə bitirilmir', (t) => {
  const { app, book } = openKlinika(t);
  const { id } = book();
  assert.throws(() => app.booking.complete(id), code('wrong_status'));
  app.booking.arrive(id);
  app.booking.complete(id);
  assert.throws(() => app.booking.cancel(id), code('wrong_status'));
});

test('növbə: vaxtı keçən və gəlməyən xəstə işarələnir', (t) => {
  const { app, book, setTime } = openKlinika(t);
  book();
  const here = book({ time: '10:30' });
  app.booking.arrive(here.id);
  book({ time: '11:30' });
  setTime('2026-03-03 11:20');
  assert.equal(app.jobs.run('appointments.noShow'), 1);
  assert.deepEqual(app.booking.day(TUESDAY).map((a) => a.status), ['no_show', 'arrived', 'booked']);
});
