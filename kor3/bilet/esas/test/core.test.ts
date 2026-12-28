import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EventBus } from '../src/core/bus.ts';
import { Container } from '../src/core/container.ts';
import { loadSettings } from '../src/core/settings.ts';

describe('konteyner', () => {
  it('xidmət bir dəfə qurulur', () => {
    let built = 0;
    const c = new Container().register('saat', () => ({ no: ++built }));
    assert.equal(built, 0);
    assert.equal(c.get('saat'), c.get('saat'));
    assert.equal(built, 1);
  });

  it('dövri asılılıq zənciri göstərilir', () => {
    const c = new Container().register('a', (x) => x.get('b')).register('b', (x) => x.get('a'));
    assert.throws(() => c.get('a'), /a > b > a/);
  });

  it('hazır obyekt qurulmuş xidməti əvəz edir', () => {
    const c = new Container().register('poçt', () => 'əsl');
    assert.equal(c.get('poçt'), 'əsl');
    c.value('poçt', 'saxta');
    assert.equal(c.get('poçt'), 'saxta');
  });

  it('naməlum və təkrar ad səhvdir', () => {
    const c = new Container().register('a', () => 1);
    assert.throws(() => c.get('b'), /b/);
    assert.throws(() => c.register('a', () => 2), /artıq/);
  });

  it('əməliyyat yazısı xidmətin metodunu çağırır', () => {
    const c = new Container().value('sayğac', { step: 2, add(n: number) { return n + this.step; } });
    assert.equal(c.action('sayğac.add')(5), 7);
    assert.throws(() => c.action('sayğac.yox'), /tapılmadı/);
  });
});

describe('hadisə şini', () => {
  it('dinləyənlər qeydiyyat sırası ilə bir-birini gözləyir', async () => {
    const bus = new EventBus();
    const seen: string[] = [];
    bus.on('a.b', async () => {
      await new Promise((resolve) => setImmediate(resolve));
      seen.push('birinci');
    });
    bus.on('a.b', () => seen.push('ikinci'));
    assert.equal(await bus.emit('a.b'), 2);
    assert.deepEqual(seen, ['birinci', 'ikinci']);
  });

  it('ulduz mövzunun bütün hadisələrini tutur', async () => {
    const bus = new EventBus();
    const seen: string[] = [];
    bus.on('order.*', (_payload, name) => seen.push(name));
    bus.on('*', (_payload, name) => seen.push(`*${name}`));
    await bus.emit('order.paid');
    await bus.emit('orders.paid');
    await bus.emit('order.refunded');
    assert.deepEqual(seen, ['order.paid', '*order.paid', '*orders.paid', 'order.refunded', '*order.refunded']);
  });

  it('bir dinləyənin xətası qalanını saxlamır', async () => {
    const bus = new EventBus();
    let reached = false;
    bus.on('a', () => {
      throw new Error('qırıldı');
    });
    bus.on('a', () => {
      reached = true;
    });
    await bus.emit('a');
    assert.equal(reached, true);
    assert.equal(bus.failures.length, 1);
  });

  it('once bir dəfə, ayrılan dinləyən heç vaxt çağırılmır', async () => {
    const bus = new EventBus();
    let once = 0;
    let gone = 0;
    bus.once('a', () => (once += 1));
    const off = bus.on('a', () => (gone += 1));
    await bus.emit('a');
    off();
    await bus.emit('a');
    assert.deepEqual([once, gone], [1, 1]);
  });
});

describe('ayarlar', () => {
  it('əlavə ayar qonşu ayarları silmir', () => {
    const settings = loadSettings({ refund: { partialPercent: 30 } });
    assert.equal(settings.get('refund.partialPercent'), 30);
    assert.equal(settings.get('refund.fullDays'), 7);
  });

  it('mühit dəyişəni ayarı əvəz edir', () => {
    const settings = loadSettings({}, { BILET_GATE__OPEN_MINUTES_BEFORE: '30', BILET_REFUND__KEEP_FEE: 'false', PATH: 'x' });
    assert.equal(settings.get('gate.openMinutesBefore'), 30);
    assert.equal(settings.get('refund.keepFee'), false);
  });

  it('olmayan ayar əvəzsiz istənəndə səhvdir', () => {
    const settings = loadSettings();
    assert.throws(() => settings.get('yox.belə'), /yox\.belə/);
    assert.equal(settings.get('yox.belə', 3), 3);
  });
});
