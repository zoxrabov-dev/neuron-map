import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../src/app.js';
import { mountBooking } from '../public/js/booking.js';
import { mountQueue } from '../public/js/queue.js';
import { MONDAY, TUESDAY, openSite } from './komek/klinika.mjs';

const texts = (list) => list.map((el) => el.textContent.trim());

// Səhifəni açır və onun öz skriptini qoşur
async function openQueue(site, user, date) {
  const page = await user.page(`/queue?date=${date}`);
  mountQueue(page, { fetch: user.visit, now: site.now });
  return page;
}

test('səhifə: növbə cədvəlində saat, qiymət və hal insan dilindədir', async (t) => {
  const site = await openSite(t);
  site.book();
  const desk = await site.login('qeydiyyat');
  const page = await desk.page(`/queue?date=${TUESDAY}`);
  const cells = texts(page.querySelectorAll('tbody td'));
  assert.deepEqual(cells.slice(0, 6), ['10:00', 'Nigar Quliyeva', 'Dr. Leyla', '101', '40,00 ₼', 'Yazılıb']);
  assert.equal(page.querySelector('h1').textContent, 'Növbə: 03.03.2026');
});

test('səhifə: cəm ləğv olunanları saymır, min manatdan böyük də düz çıxır', async (t) => {
  const site = await openSite(t);
  site.book({ time: '09:00' });
  site.app.booking.cancel(site.book({ time: '09:30' }).id);
  site.book({ time: '10:00', serviceId: 3 });
  const page = await openQueue(site, await site.login('qeydiyyat'), TUESDAY);
  assert.equal(page.querySelector('#queue-total').textContent, '1290,00 ₼');
});

test('səhifə: növbəti qəbul indiki saata görə seçilir', async (t) => {
  const site = await openSite(t);
  site.book({ date: MONDAY, time: '10:00' });
  const next = site.book({ date: MONDAY, time: '12:00' });
  site.setTime('2026-03-02 11:15');
  const page = await openQueue(site, await site.login('admin'), MONDAY);
  assert.deepEqual(page.querySelectorAll('.is-next').map((row) => row.dataset.id), [String(next.id)]);
});

test('səhifə: «Ləğv et» düyməsi sətri və cəmi dərhal dəyişir', async (t) => {
  const site = await openSite(t);
  const { id } = site.book();
  site.app.billing.pay({ appointmentId: id, amount: 40 });
  const page = await openQueue(site, await site.login('qeydiyyat'), TUESDAY);
  await page.querySelector('[data-ask]').fire('click');
  assert.equal(page.querySelector('.col-status').textContent, 'Ləğv olunub');
  assert.equal(page.querySelector('#queue-total').textContent, '0,00 ₼');
  assert.equal(page.querySelector('#message').textContent, 'Qaytarılan məbləğ: 40,00 ₼');
  assert.equal(site.app.repos.appointments.get(id).status, 'cancelled');
});

test('səhifə: həkim öz xəstəsinin qəbulunu səhifədən bitirir', async (t) => {
  const site = await openSite(t);
  const { id } = site.book();
  site.book({ doctorId: 2, time: '12:00' });
  site.app.booking.arrive(id);
  const page = await openQueue(site, await site.login('leyla'), TUESDAY);
  assert.equal(page.querySelectorAll('tbody tr').length, 1);
  const button = page.querySelectorAll('button').find((b) => b.textContent === 'Bitdi');
  await button.fire('click');
  assert.equal(site.app.repos.appointments.get(id).status, 'done');
  assert.equal(page.querySelector('.col-status').textContent, 'Bitib');
});

test('səhifə: rədd olunan əmr xəta kimi göstərilir, düymə qalır', async (t) => {
  const site = await openSite(t);
  site.book();
  const page = await openQueue(site, await site.login('leyla'), TUESDAY);
  const button = page.querySelector('[data-ask]');
  await button.fire('click');
  const box = page.querySelector('#message');
  assert.equal(box.textContent, 'Bu iş üçün icazəniz yoxdur');
  assert.ok(box.classList.contains('message-error'));
  assert.ok(!box.classList.contains('hidden'));
  assert.equal(button.hasAttribute('disabled'), false);
});

test('səhifə: boş gündə cədvəl yerinə izah var', async (t) => {
  const site = await openSite(t);
  const page = await openQueue(site, await site.login('admin'), TUESDAY);
  assert.equal(page.querySelector('.empty').textContent, 'Bu gün üçün növbə yoxdur.');
});

test('səhifə: yeni qəbul formasında boş vaxt seçilib yazılır', async (t) => {
  const site = await openSite(t);
  site.book({ time: '09:00' });
  const desk = await site.login('qeydiyyat');
  const page = await desk.page('/book');
  const field = (name) => page.querySelector(`[name=${name}]`);
  const form = mountBooking(page, { fetch: desk.visit });
  field('doctorId').value = 1;
  field('date').value = TUESDAY;
  await field('date').fire('change');
  const slots = page.querySelectorAll('.slot');
  assert.equal(slots[0].textContent, '09:30');
  await slots[0].fire('click');
  assert.ok(slots[0].classList.contains('is-chosen'));
  field('fullName').value = 'Kamran';
  field('phone').value = '055 222 33 44';
  await form.submit({ preventDefault() {} });
  assert.equal(page.querySelector('#message').textContent, 'Yazıldı: 03.03.2026 saat 09:30, Dr. Leyla');
  assert.ok(!texts(page.querySelectorAll('.slot')).includes('09:30'));
  assert.equal(site.app.booking.day(TUESDAY).length, 2);
});

test('səhifə: saat seçilməyəndə forma göndərilmir', async (t) => {
  const site = await openSite(t);
  const desk = await site.login('qeydiyyat');
  const page = await desk.page('/book');
  const calls = [];
  const form = mountBooking(page, { fetch: (...args) => calls.push(args) });
  await form.submit({ preventDefault() {} });
  assert.equal(page.querySelector('#message').textContent, 'Saatı seçin');
  assert.deepEqual(calls, []);
});

test('səhifə: menyu rola görə dəyişir', async (t) => {
  const site = await openSite(t);
  const links = async (name) => texts((await (await site.login(name)).page('/queue')).querySelectorAll('.menu a'));
  assert.deepEqual(await links('admin'), ['Növbə', 'Yeni qəbul', 'Hesabat']);
  assert.deepEqual(await links('qeydiyyat'), ['Növbə', 'Yeni qəbul']);
  assert.deepEqual(await links('leyla'), ['Növbə']);
});

test('səhifə: həkimin həftəsi boş vaxtları göstərir', async (t) => {
  const site = await openSite(t);
  site.book();
  const page = await (await site.login('admin')).page('/doctors/1');
  const rows = texts(page.querySelectorAll('.day'));
  assert.equal(rows.length, 7);
  assert.equal(rows[1], '03.03.20267 boş vaxt, ilk: 09:00');
  assert.match(rows[3], /qəbul yoxdur/);
});

test('səhifə: hesabat seçilən adla və aralıqla açılır', async (t) => {
  const site = await openSite(t);
  site.book();
  const page = await (await site.login('kassa')).page(`/reports?name=load&from=${MONDAY}&to=${TUESDAY}`);
  assert.equal(page.querySelector('h2').textContent, 'Həkim yükü: 02.03.2026 – 03.03.2026');
  assert.equal(page.querySelector('[selected]').textContent, 'Həkim yükü');
  assert.equal(page.querySelectorAll('tbody tr').length, 2);
  assert.equal(page.querySelector('.download').getAttribute('href'), `/api/reports/load.csv?from=${MONDAY}&to=${TUESDAY}`);
});

test('səhifə: qəbzdə məbləğ və qalan borc yazılır', async (t) => {
  const site = await openSite(t);
  const { payment } = site.app.billing.pay({ appointmentId: site.book().id, amount: 15, method: 'card' });
  const page = await (await site.login('kassa')).page(`/receipt/${payment.id}`);
  assert.deepEqual(texts(page.querySelectorAll('dd')).slice(2), ['02.03.2026 08:30', '15,00 ₼', 'Kart', '25,00 ₼']);
  assert.match(page.querySelector('h1').textContent, /Q-2026-0001/);
});

test('səhifə: xəstə adındakı HTML işə düşmür', async (t) => {
  const site = await openSite(t);
  site.book({ fullName: '<script>x</script>' });
  const html = await (await (await site.login('admin')).visit(`/queue?date=${TUESDAY}`)).text();
  assert.ok(!html.includes('<script>x'));
  assert.ok(html.includes('&lt;script&gt;x'));
});

test('səhifə: tapılmayan ünvan xəta səhifəsi göstərir', async (t) => {
  const site = await openSite(t);
  const admin = await site.login('admin');
  const response = await admin.visit('/doctors/99');
  assert.equal(response.status, 404);
  assert.match(await response.text(), /Tapılmadı/);
});

test('görünüş: hər növbə halının cədvəldə öz rəngi var', () => {
  const css = readFileSync(join(ROOT, 'public', 'css', 'stil.css'), 'utf8');
  const { status } = JSON.parse(readFileSync(join(ROOT, 'metnler', 'az.json'), 'utf8'));
  const plain = Object.keys(status).filter((name) => !new RegExp(`\\.status-${name}\\b[^{]*\\{[^}]+\\}`).test(css));
  assert.deepEqual(plain, []);
});

test('görünüş: üslub və skript faylları brauzerə verilir', async (t) => {
  const site = await openSite(t);
  const guest = await site.login();
  const page = await guest.page('/login');
  const css = await guest.visit(page.querySelector('link').getAttribute('href'));
  assert.equal(css.headers.get('content-type'), 'text/css; charset=utf-8');
  const queue = await (await site.login('admin')).page('/queue');
  const script = await guest.visit(queue.querySelector('script').getAttribute('src'));
  assert.equal(script.status, 200);
  assert.equal((await guest.visit('/css/..%2F..%2Fpackage.json')).status, 404);
});
