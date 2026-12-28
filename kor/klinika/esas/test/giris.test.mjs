import test from 'node:test';
import assert from 'node:assert/strict';
import { openKlinika, openSite } from './komek/klinika.mjs';
import { hashPassword, verifyPassword } from '../src/domain/auth.js';

const code = (name) => (error) => error.code === name;

test('giriş: parol açıq saxlanmır, düz parol tanınır', () => {
  const stored = hashPassword('sirr');
  assert.ok(!stored.includes('sirr'));
  assert.equal(verifyPassword('sirr', stored), true);
  assert.equal(verifyPassword('Sirr', stored), false);
});

test('giriş: beş səhvdən sonra bağlanır, on dəqiqədən sonra açılır', (t) => {
  const { app, setTime } = openKlinika(t);
  for (let i = 0; i < 5; i += 1) assert.throws(() => app.auth.login('admin', 'x'), code('login_failed'));
  assert.throws(() => app.auth.login('admin', 'a-1'), code('login_locked'));
  setTime('2026-03-02 08:41');
  assert.equal(app.auth.login(' Admin ', 'a-1').role, 'admin');
});

test('giriş: açar vaxtı bitəndə və dəyişdiriləndə keçmir', (t) => {
  const { app, setTime } = openKlinika(t);
  const token = app.auth.issue(app.auth.login('kassa', 'k-1'));
  assert.equal(app.auth.userFrom(token).login, 'kassa');
  assert.equal(app.auth.userFrom(token.replace(/^\d+/, '1')), null);
  setTime('2026-03-02 21:00');
  assert.equal(app.auth.userFrom(token), null);
});

test('giriş: rol yalnız öz işlərini görə bilir', (t) => {
  const { app } = openKlinika(t);
  const can = (role, action) => app.auth.can({ role }, action);
  assert.equal(can('admin', 'settings.update'), true);
  assert.equal(can('reception', 'patient.update'), true);
  assert.equal(can('reception', 'settings.update'), false);
  assert.equal(can('cashier', 'appointment.cancel'), false);
  assert.equal(can(undefined, 'appointment.view'), false);
});

test('giriş: daxil olmayan səhifədən girişə yönəlir, API 401 verir', async (t) => {
  const site = await openSite(t);
  const guest = await site.login();
  const page = await guest.visit('/queue');
  assert.equal(page.status, 303);
  assert.equal(page.headers.get('location'), '/login');
  assert.equal((await guest.visit('/api/slots')).status, 401);
});

test('giriş: səhv parolda mesaj görünür, düz parolda növbə açılır', async (t) => {
  const site = await openSite(t);
  const guest = await site.login();
  const wrong = await guest.visit('/login', { method: 'POST', body: new URLSearchParams({ login: 'admin', password: 'yox' }) });
  assert.equal(wrong.status, 401);
  assert.match(await wrong.text(), /Giriş adı və ya parol səhvdir/);
  const admin = await site.login('admin');
  assert.equal((await admin.page('/queue')).querySelector('.who').textContent, 'Aysel Admin');
});

test('giriş: çıxandan sonra səhifə açılmır', async (t) => {
  const site = await openSite(t);
  const admin = await site.login('admin');
  assert.equal((await admin.visit('/queue')).status, 200);
  await admin.visit('/logout', { method: 'POST' });
  assert.equal((await admin.visit('/queue')).status, 303);
});
