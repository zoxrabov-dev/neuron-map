import test from 'node:test';
import assert from 'node:assert/strict';
import { TUESDAY, openSite } from './komek/klinika.mjs';

const guest = { doctorId: 1, serviceId: 1, date: TUESDAY, time: '10:00', fullName: 'Nigar', phone: '0501112233' };

test('api: qeydiyyat növbə yazır, vaxt siyahıdan çıxır', async (t) => {
  const site = await openSite(t);
  const desk = await site.login('qeydiyyat');
  const answer = await desk.command('appointment.book', guest);
  assert.equal(answer.ok, true);
  assert.equal(answer.result.note, 'Yazıldı: 03.03.2026 saat 10:00, Dr. Leyla');
  const slots = await desk.get(`/api/slots?doctor=1&service=1&date=${TUESDAY}`);
  assert.ok(!slots.result.includes('10:00'));
  assert.ok(slots.result.includes('10:30'));
});

test('api: tutulan vaxt anlaşılan mesajla rədd olunur', async (t) => {
  const site = await openSite(t);
  const desk = await site.login('qeydiyyat');
  await desk.command('appointment.book', guest);
  const answer = await desk.command('appointment.book', { ...guest, phone: '0552223344' });
  assert.deepEqual(answer, { ok: false, code: 'slot_taken', message: 'Bu vaxt artıq tutulub' });
});

test('api: icazəsi olmayan rolun əmri keçmir', async (t) => {
  const site = await openSite(t);
  const { id } = site.book();
  const cashier = await site.login('kassa');
  assert.equal((await cashier.command('appointment.cancel', { id })).code, 'forbidden');
  assert.equal(site.app.repos.appointments.get(id).status, 'booked');
});

test('api: naməlum əmr və işarəsiz sorğu keçmir', async (t) => {
  const site = await openSite(t);
  const admin = await site.login('admin');
  assert.equal((await admin.command('toString', {})).code, 'unknown_command');
  const bare = await admin.visit('/api/command', { method: 'POST', body: '{}', headers: { 'content-type': 'application/json' } });
  assert.equal(bare.status, 400);
});

test('api: yanlış ünvan 404, yanlış üsul 405 verir', async (t) => {
  const site = await openSite(t);
  const admin = await site.login('admin');
  assert.equal((await admin.visit('/api/yox')).status, 404);
  assert.equal((await admin.visit('/api/command')).status, 405);
});

test('api: xəstənin məlumatı dəyişəndə təzə hal qayıdır', async (t) => {
  const site = await openSite(t);
  const { patientId } = site.book();
  const desk = await site.login('qeydiyyat');
  const answer = await desk.command('patient.update', { id: patientId, fullName: ' Nigar  Əliyeva ', phone: '0559998877', vip: true });
  assert.deepEqual(answer.result, { id: patientId, fullName: 'Nigar Əliyeva', phone: '994559998877', vip: true, note: '' });
});

test('api: parametr dəyişəndə yeni hədd dərhal işləyir', async (t) => {
  const site = await openSite(t);
  const admin = await site.login('admin');
  assert.equal((await admin.command('settings.update', { key: 'booking.maxActivePerPatient', value: 1 })).ok, true);
  await admin.command('appointment.book', guest);
  assert.equal((await admin.command('appointment.book', { ...guest, time: '11:00' })).code, 'too_many_active');
  assert.equal((await admin.command('settings.update', { key: 'port', value: 1 })).ok, false);
});

test('api: ödəniş kassadan yazılır, qalan borc qayıdır', async (t) => {
  const site = await openSite(t);
  const { id } = site.book();
  const cashier = await site.login('kassa');
  const answer = await cashier.command('payment.create', { appointmentId: id, amount: '15,00', method: 'card' });
  assert.equal(answer.result.balance, 2500);
  assert.equal(answer.result.note, 'Qalan borc: 25,00 ₼');
});

test('api: borc faylı endirilib geri yüklənir', async (t) => {
  const site = await openSite(t);
  const { id } = site.book();
  site.app.booking.arrive(id);
  const cashier = await site.login('kassa');
  const file = await (await cashier.visit('/api/debts.csv')).text();
  const answer = await (await cashier.post('/api/debts', file, 'text/csv')).json();
  assert.deepEqual(answer.result, { paid: 0, total: 0, skipped: [] });
});

test('api: hesabat faylı ad və tarixlə endirilir', async (t) => {
  const site = await openSite(t);
  const cashier = await site.login('kassa');
  const file = await cashier.visit(`/api/reports/load.csv?from=${TUESDAY}`);
  assert.equal(file.headers.get('content-disposition'), 'attachment; filename="load-2026-03-03.csv"');
  assert.equal((await cashier.get(`/api/reports/load?from=${TUESDAY}`)).result.title, 'Həkim yükü');
});

test('api: jurnalda hadisələr sondan əvvələ görünür', async (t) => {
  const site = await openSite(t);
  const { id } = site.book();
  site.app.billing.pay({ appointmentId: id, amount: 5 });
  site.app.booking.arrive(id);
  const admin = await site.login('admin');
  const { result } = await admin.get('/api/audit?event=appointment');
  assert.deepEqual(result.map((r) => [r.event, r.refId]), [['appointment.arrived', id], ['appointment.booked', id]]);
});

test('api: gözləyən mesajların sayı sağlamlıq sorğusunda görünür', async (t) => {
  const site = await openSite(t);
  site.book();
  const guestUser = await site.login();
  assert.deepEqual(await guestUser.get('/api/health'), { ok: true, queued: 1, failed: 0, patients: 1 });
});
