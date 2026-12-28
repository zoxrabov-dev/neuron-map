import test from 'node:test';
import assert from 'node:assert/strict';
import { MONDAY, TUESDAY, openKlinika } from './komek/klinika.mjs';

test('cədvəl: boş gün iş saatlarını yarım saata bölür', (t) => {
  const { app } = openKlinika(t);
  assert.deepEqual(app.schedule.freeSlots(1, TUESDAY), ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30']);
});

test('cədvəl: uzun xidmət iş saatından kənara çıxmır', (t) => {
  const { app } = openKlinika(t);
  assert.equal(app.schedule.freeSlots(1, TUESDAY, 60).at(-1), '12:00');
  assert.equal(app.schedule.freeSlots(1, TUESDAY, 90).at(-1), '11:30');
});

test('cədvəl: həkimin iş günü deyilsə vaxt yoxdur', (t) => {
  const { app } = openKlinika(t);
  assert.deepEqual(app.schedule.freeSlots(1, '2026-03-08'), []);
});

test('cədvəl: tutulan vaxt uzunluğu qədər bağlanır', (t) => {
  const { app, book } = openKlinika(t);
  book({ serviceId: 2, time: '10:00' });
  assert.deepEqual(app.schedule.freeSlots(1, TUESDAY), ['09:00', '09:30', '11:00', '11:30', '12:00', '12:30']);
  assert.equal(app.schedule.isFree(1, TUESDAY, '09:30', 60), false);
  assert.equal(app.schedule.isFree(2, TUESDAY, '10:00', 60), true);
});

test('cədvəl: bu gün üçün bir saatdan yaxın vaxt verilmir', (t) => {
  const { app } = openKlinika(t, { at: '2026-03-02 10:10' });
  assert.equal(app.schedule.freeSlots(1, MONDAY)[0], '11:30');
});

test('cədvəl: həftə görünüşü yeddi günü və ilk boş vaxtı verir', (t) => {
  const { app } = openKlinika(t);
  const week = app.schedule.weekView(1, TUESDAY);
  assert.equal(week.length, 7);
  assert.deepEqual(week[0], { date: TUESDAY, open: true, free: 8, first: '09:00' });
  assert.deepEqual(week.map((d) => d.open), [true, true, false, false, false, false, true]);
});
