import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseArgs } from '../src/cli/commands.ts';
import { makeApp } from './helpers.ts';

describe('əmr sətri', () => {
  it('dırnaqlı ad bir söz, -- ilə başlayan ayardır', () => {
    assert.deepEqual(parseArgs('event:create "Yaz konserti" --hall main B-1'), {
      name: 'event:create',
      args: { values: ['Yaz konserti', 'B-1'], flags: { hall: 'main' } },
    });
  });

  it('tanınmayan əmr kömək göstərir', async () => {
    const app = makeApp();
    assert.match(await app.run('uç'), /Əmr tanınmadı: uç/);
    assert.match(await app.run('help'), /zone:price <tədbir>/);
  });

  it('tədbirlər siyahısı', async () => {
    const app = makeApp();
    assert.equal(await app.run('event:list'), 'Gələcək tədbir yoxdur');
    await app.makeEvent();
    assert.equal(await app.run('event:list'), '20.05.2026 19:00  Yaz konserti (yaz-konserti)');
  });
});

describe('idarə əmrləri', () => {
  it('zona qiyməti dəyişəndə yeni səbət təzə qiymətlə hesablanır', async () => {
    const app = makeApp();
    await app.makeEvent();
    const before = await app.openCart('yaz-konserti', ['B-1']);
    assert.equal((await app.api('GET', `/api/carts/${before}`)).data.subtotalCents, 3000);
    assert.equal(await app.run('zone:price yaz-konserti parter 42,50'), 'parter: 42.50 AZN');
    const after = await app.openCart('yaz-konserti', ['B-2']);
    assert.equal((await app.api('GET', `/api/carts/${after}`)).data.subtotalCents, 4250);
  });

  it('səhv zona və səhv qiymət qəbul edilmir', async () => {
    const app = makeApp();
    await app.makeEvent();
    assert.equal(await app.run('zone:price yaz-konserti loja 10'), 'Alınmadı: Tapılmadı');
    assert.equal(await app.run('zone:price yaz-konserti vip pulsuz'), 'Alınmadı: Sorğu düzgün deyil');
  });

  it('bağlanan yer satılmır', async () => {
    const app = makeApp();
    await app.makeEvent();
    assert.equal(await app.run('seats:block yaz-konserti B-1 B-2 Z-9'), 'Bağlanan yer: 2');
    const id = await app.openCart();
    assert.equal((await app.api('POST', `/api/carts/${id}/seats`, { seats: ['B-1'] })).status, 409);
  });

  it('göndərilmiş məktublar vaxtı və ünvanı ilə görünür', async () => {
    const app = makeApp();
    await app.makeEvent();
    assert.equal(await app.run('mail:log'), 'Məktub göndərilməyib');
    await app.buy({ seats: ['B-1', 'B-2'] });
    app.wait(3);
    await app.tick();
    assert.equal(await app.run('mail:log'), '01.05.2026 14:03  aysel@example.com  2 bilet');
  });

  it('itən məktub yenidən göndərilir', async () => {
    const app = makeApp();
    await app.makeEvent();
    const { data } = await app.buy();
    await app.tick();
    assert.match(await app.run(`mail:resend ${data.id}`), /aysel@example\.com/);
    await app.tick();
    const [first, second] = app.get('mailer').sent;
    assert.deepEqual(first, second);
  });

  it('tədbirin qısa hesabatı', async () => {
    const app = makeApp();
    await app.makeEvent();
    await app.buy({ seats: ['B-1', 'B-2'] });
    await app.buy({ seats: ['D-1'] });
    assert.equal(
      await app.run('report:event yaz-konserti'),
      'Yaz konserti: 3/44 (7%)\n  parter: 2 × 60.00 AZN\n  balkon: 1 × 20.00 AZN',
    );
  });
});
