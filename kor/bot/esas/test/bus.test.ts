import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EventBus } from '../src/core/bus.ts';
import { compose } from '../src/core/pipeline.ts';

test('hadisə: adla və ulduzla abunə', async () => {
  const bus = new EventBus();
  const seen: string[] = [];
  bus.on('note.added', () => void seen.push('dəqiq'));
  bus.on('note.*', () => void seen.push('qrup'));
  bus.on('*', () => void seen.push('hamı'));
  bus.on('notebook.added', () => void seen.push('başqa'));
  await bus.emit('note.added');
  assert.deepEqual(seen, ['dəqiq', 'qrup', 'hamı']);
});

test('hadisə: yüksək üstünlük əvvəl çağırılır', async () => {
  const bus = new EventBus();
  const seen: number[] = [];
  bus.on('x', () => void seen.push(1), { priority: -1 });
  bus.on('x', () => void seen.push(2), { priority: 7 });
  bus.on('x', () => void seen.push(3));
  await bus.emit('x');
  assert.deepEqual(seen, [2, 3, 1]);
});

test('hadisə: bir dəfəlik abunə və abunədən çıxmaq', async () => {
  const bus = new EventBus();
  let once = 0;
  let many = 0;
  bus.once('x', () => void once++);
  const off = bus.on('x', () => void many++);
  await bus.emit('x');
  await bus.emit('x');
  off();
  await bus.emit('x');
  assert.deepEqual([once, many], [1, 2]);
  assert.equal(bus.listeners('x'), 0);
});

test('hadisə: bir dinləyicinin xətası o birilərini saxlamır', async () => {
  const bus = new EventBus();
  const errors: string[] = [];
  let reached = false;
  bus.on('bus.error', (p) => void errors.push(`${p.source}: ${p.message}`));
  bus.on('x', () => { throw new Error('sındı'); });
  bus.on('x', () => void (reached = true));
  await bus.emit('x');
  assert.ok(reached);
  assert.deepEqual(errors, ['x: sındı']);
});

test('hadisə: tarixçə son 50 hadisəni saxlayır', async () => {
  const bus = new EventBus();
  for (let i = 0; i < 60; i++) await bus.emit('x', { i });
  assert.equal(bus.history.length, 50);
  assert.equal(bus.history[0].payload.i, 10);
});

test('orta qatlar soğan kimi düzülür', async () => {
  const seen: string[] = [];
  const layer = (name: string) => async (_: any, next: () => Promise<void>) => {
    seen.push(`${name}>`);
    await next();
    seen.push(`<${name}`);
  };
  await compose([layer('a'), layer('b')], async () => void seen.push('son'))({} as any);
  assert.deepEqual(seen, ['a>', 'b>', 'son', '<b', '<a']);
});

test('next() iki dəfə çağırılsa, xəta verir', async () => {
  const run = compose([async (_, next) => { await next(); await next(); }], async () => {});
  await assert.rejects(run({} as any), /iki dəfə/);
});
