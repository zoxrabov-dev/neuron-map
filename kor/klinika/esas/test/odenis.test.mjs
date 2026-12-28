import test from 'node:test';
import assert from 'node:assert/strict';
import { openKlinika } from './komek/klinika.mjs';

const code = (name) => (error) => error.code === name;

test('ödəniş: hissə-hissə ödənir, borc azalır', (t) => {
  const { app, book } = openKlinika(t);
  const { id } = book({ serviceId: 2 });
  assert.equal(app.billing.pay({ appointmentId: id, amount: '20,50' }).balance, 4000);
  assert.equal(app.billing.pay({ appointmentId: id, amount: 40, method: 'card' }).balance, 0);
});

test('ödəniş: borcdan artıq, sıfır və naməlum üsul qəbul edilmir', (t) => {
  const { app, book } = openKlinika(t);
  const { id } = book();
  assert.throws(() => app.billing.pay({ appointmentId: id, amount: '40,01' }), code('overpaid'));
  assert.throws(() => app.billing.pay({ appointmentId: id, amount: 0 }), code('invalid_field'));
  assert.throws(() => app.billing.pay({ appointmentId: id, amount: 5, method: 'bitcoin' }), code('invalid_field'));
});

test('ödəniş: vaxtında ləğv olunan qəbulun pulu tam qaytarılır', (t) => {
  const { app, book } = openKlinika(t);
  const { id } = book();
  app.billing.pay({ appointmentId: id, amount: 40 });
  const result = app.booking.cancel(id);
  assert.equal(result.late, false);
  assert.equal(result.refund, 4000);
  assert.equal(app.repos.payments.paidFor(id), 0);
});

test('ödəniş: gec ləğvdə cərimə tutulur', (t) => {
  const { app, book, setTime } = openKlinika(t);
  const { id } = book();
  app.billing.pay({ appointmentId: id, amount: 15 });
  app.billing.pay({ appointmentId: id, amount: 25 });
  setTime('2026-03-02 18:00');
  const result = app.booking.cancel(id);
  assert.equal(result.late, true);
  assert.equal(result.refund, 3200);
  assert.equal(app.repos.payments.paidFor(id), 800);
});

test('ödəniş: ödənməmiş qəbulun ləğvi pul qaytarmır', (t) => {
  const { app, book } = openKlinika(t);
  assert.equal(app.booking.cancel(book().id).refund, 0);
});

test('ödəniş: borc siyahısı mühasibdən doldurulub qayıdanda ödəniş yazılır', (t) => {
  const { app, book } = openKlinika(t);
  const one = book({ serviceId: 2 });
  const two = book({ time: '11:30', fullName: 'Kamran', phone: '0552223344' });
  book({ time: '12:30', fullName: 'Sona', phone: '0553334455' });
  app.booking.arrive(one.id);
  app.booking.arrive(two.id);

  const lines = app.billing.exportDebts().trimEnd().split('\r\n');
  assert.equal(lines.length, 3);
  const filled = [lines[0], `${lines[1]}"60,50"`, `${lines[2]}"99"`].join('\r\n');
  const result = app.billing.importDebts(`\uFEFF${filled}\r\n`);
  assert.equal(result.paid, 1);
  assert.equal(result.total, 6050);
  assert.deepEqual(result.skipped, [{ id: String(two.id), code: 'overpaid' }]);
  assert.equal(app.billing.balance(one), 0);
});

test('ödəniş: yad fayl borc siyahısı kimi qəbul edilmir', (t) => {
  const { app } = openKlinika(t);
  assert.throws(() => app.billing.importDebts('salam'), code('bad_import'));
});

test('ödəniş: qəbzdə məbləğ, üsul və qalan borc var', (t) => {
  const { app, book } = openKlinika(t);
  const { payment } = app.billing.pay({ appointmentId: book().id, amount: '10', method: 'card' });
  const receipt = app.billing.receipt(payment.id);
  assert.equal(receipt.payment.amount, 1000);
  assert.equal(receipt.payment.method, 'card');
  assert.equal(receipt.balance, 3000);
  assert.throws(() => app.billing.receipt(99), code('not_found'));
});
