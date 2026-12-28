import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { makeCode, readCode } from '../src/gate/codes.ts';
import { makeApp } from './helpers.ts';

// Biletlər alınıb, qapı açılıb.
async function atTheGate(seats = ['B-7']) {
  const app = makeApp();
  await app.makeEvent();
  const { data } = await app.buy({ seats });
  app.goTo('2026-05-20T14:00:00.000Z');
  const scan = (code: string, eventId = 'yaz-konserti', lang = 'az') =>
    app.api('POST', `/api/gate/${eventId}/scan?lang=${lang}`, { code });
  return { app, codes: data.tickets as string[], orderId: data.id as string, scan };
}

describe('bilet kodu', () => {
  it('kod oxunanda tədbir və yer qayıdır', () => {
    const parts = { eventId: 'yaz-konserti', label: 'A-12', serial: '4F2A' };
    assert.deepEqual(readCode(makeCode(parts, 'acar'), 'acar'), parts);
  });

  it('dəyişdirilmiş və başqa açarla yazılmış kod keçmir', () => {
    const code = makeCode({ eventId: 'yaz-konserti', label: 'A-12', serial: '4F2A' }, 'acar');
    assert.equal(readCode(code.replace('A-12', 'A-1'), 'acar'), null);
    assert.equal(readCode(code, 'basqa'), null);
    assert.equal(readCode('salam', 'acar'), null);
  });
});

describe('qapı', () => {
  it('düzgün bilet bir dəfə keçir', async () => {
    const { codes, scan } = await atTheGate();
    const first = await scan(codes[0]);
    assert.equal(first.status, 200);
    assert.equal(first.data.message, 'Xoş gəldiniz! Sıra B, yer 7');
    const second = await scan(codes[0]);
    assert.equal(second.status, 409);
    assert.equal(second.data.allowed, false);
  });

  it('skanerin göndərdiyi kiçik hərf və boşluq mane olmur', async () => {
    const { codes, scan } = await atTheGate();
    assert.equal((await scan(` ${codes[0].toLowerCase()} \n`)).data.allowed, true);
  });

  it('saxta kod tanınmır', async () => {
    const { codes, scan } = await atTheGate();
    const { status, data } = await scan(`${codes[0].slice(0, -1)}X`);
    assert.equal(status, 409);
    assert.equal(data.message, 'Bilet tanınmadı');
  });

  it('başqa tədbirin bileti keçmir', async () => {
    const { app, codes, scan } = await atTheGate();
    const other = await app.makeEvent({ title: 'Caz gecəsi' });
    assert.equal((await scan(codes[0], other)).data.message, 'Bilet başqa tədbir üçündür');
  });

  it('qapı tədbirdən doxsan dəqiqə əvvəl açılır', async () => {
    const { app, codes, scan } = await atTheGate();
    app.goTo('2026-05-20T13:29:00.000Z');
    assert.equal((await scan(codes[0])).data.message, 'Qapı hələ açılmayıb');
    app.goTo('2026-05-20T13:30:00.000Z');
    assert.equal((await scan(codes[0])).data.allowed, true);
  });

  it('pulu qaytarılan biletlə girmək olmur', async () => {
    const { app, codes, orderId, scan } = await atTheGate();
    app.goTo('2026-05-10T10:00:00.000Z');
    await app.api('POST', `/api/orders/${orderId}/refund`, { email: 'aysel@example.com' });
    app.goTo('2026-05-20T14:00:00.000Z');
    assert.equal((await scan(codes[0])).data.message, 'Bu biletin pulu qaytarılıb');
  });

  it('içəri girənlər sayılır', async () => {
    const { app, codes, scan } = await atTheGate(['B-1', 'B-2', 'B-3']);
    await scan(codes[0]);
    await scan(codes[1]);
    await scan(codes[1]);
    assert.equal(app.get('gate').entered('yaz-konserti'), 2);
  });
});
