import test from 'node:test';
import assert from 'node:assert/strict';
import { TUESDAY, openKlinika } from './komek/klinika.mjs';

test('bildiriş: yazılan xəstəyə vaxt, həkim və otaq göndərilir', (t) => {
  const { book, sent, messages } = openKlinika(t);
  book();
  assert.deepEqual(messages(), ['Hörmətli Nigar Quliyeva, 03.03.2026 saat 10:00 üçün Dr. Leyla qəbuluna yazıldınız. Otaq: 101.']);
  assert.equal(sent[0].channel, 'sms');
  assert.equal(sent[0].to, '994501112233');
});

test('bildiriş: köçürmədə yeni vaxt göndərilir', (t) => {
  const { app, book, messages } = openKlinika(t);
  app.booking.move(book().id, { date: '2026-03-04', time: '15:00' });
  assert.match(messages()[1], /04\.03\.2026 saat 15:00 vaxtına keçirildi/);
});

test('bildiriş: ləğv mesajında qaytarılan məbləğ yazılır', (t) => {
  const { app, book, messages } = openKlinika(t);
  const { id } = book();
  app.billing.pay({ appointmentId: id, amount: 40 });
  app.booking.cancel(id);
  assert.match(messages().at(-1), /ləğv olundu\. Qaytarılan məbləğ: 40,00 ₼\./);
});

test('bildiriş: ödəniş mesajında məbləğ və qəbz nömrəsi var', (t) => {
  const { app, book, messages } = openKlinika(t);
  const { id } = book();
  app.billing.pay({ appointmentId: id, amount: '12,50' });
  app.billing.pay({ appointmentId: id, amount: 10 });
  const [, first, second] = messages();
  assert.match(first, /12,50 ₼ ödənişiniz qəbul edildi\. Qəbz: Q-2026-0001\./);
  assert.match(second, /Q-2026-0002\./);
});

test('bildiriş: xarici nömrəyə başqa kanalla gedir', (t) => {
  const { book, sent, messages } = openKlinika(t);
  book({ phone: '+90 532 111 22 33' });
  messages();
  assert.deepEqual([sent[0].channel, sent[0].to], ['whatsapp', '905321112233']);
});

test('bildiriş: gecə göndərilmir, səhər gedir', (t) => {
  const { app, book, sent, setTime } = openKlinika(t, { at: '2026-03-02 22:30' });
  book();
  assert.equal(app.jobs.run('outbox.flush'), 0);
  setTime('2026-03-03 07:59');
  assert.equal(app.jobs.run('outbox.flush'), 0);
  setTime('2026-03-03 08:00');
  assert.equal(app.jobs.run('outbox.flush'), 1);
  assert.equal(sent.length, 1);
});

test('bildiriş: xətt olmayanda üç dəfə cəhd edilir', (t) => {
  const { app, book, line, sent } = openKlinika(t, { fails: true });
  book();
  for (let i = 0; i < 3; i += 1) assert.equal(app.notifier.flush(), 0);
  line.down = false;
  assert.equal(app.notifier.flush(), 0);
  book({ time: '11:00' });
  assert.equal(app.notifier.flush(), 1);
  assert.equal(sent.length, 1);
});

test('xatırlatma: qəbuldan bir gün əvvəl bir dəfə göndərilir', (t) => {
  const { app, book, setTime, messages } = openKlinika(t);
  book();
  assert.equal(app.jobs.run('reminders.send'), 0);
  setTime('2026-03-02 10:00');
  assert.equal(app.jobs.run('reminders.send'), 1);
  assert.equal(app.jobs.run('reminders.send'), 0);
  assert.match(messages().at(-1), /^Xatırlatma: 03\.03\.2026 saat 10:00 Dr\. Leyla sizi gözləyir/);
});

test('xatırlatma: köçürülən qəbulun xatırlatması yeni vaxta görə gedir', (t) => {
  const { app, book, setTime } = openKlinika(t);
  app.booking.move(book().id, { date: '2026-03-04', time: '15:00' });
  setTime('2026-03-02 12:00');
  assert.equal(app.jobs.run('reminders.send'), 0);
  setTime('2026-03-03 15:00');
  assert.equal(app.jobs.run('reminders.send'), 1);
});

test('xatırlatma: ləğv olunan qəbul xatırladılmır', (t) => {
  const { app, book, setTime } = openKlinika(t);
  app.booking.cancel(book().id);
  setTime('2026-03-02 12:00');
  assert.equal(app.jobs.run('reminders.send'), 0);
});

test('gözləmə: yer boşalanda sıradakı ilk nəfərə təklif gedir', (t) => {
  const { app, book, messages } = openKlinika(t);
  const { id } = book();
  app.waitlist.join({ doctorId: 1, date: TUESDAY, fullName: 'Kamran', phone: '0552223344' });
  app.waitlist.join({ doctorId: 1, date: TUESDAY, fullName: 'Sona', phone: '0553334455' });
  app.booking.cancel(id);
  const offers = messages().filter((m) => m.includes('yer boşaldı'));
  assert.deepEqual(offers, ['Hörmətli Kamran, 03.03.2026 saat 10:00 üçün Dr. Leyla yanında yer boşaldı.']);
});

test('gözləmə: eyni xəstə eyni günə iki dəfə yazılmır', (t) => {
  const { app } = openKlinika(t);
  const wish = { doctorId: 1, date: TUESDAY, fullName: 'Kamran', phone: '0552223344' };
  assert.equal(app.waitlist.join(wish).id, app.waitlist.join(wish).id);
});
