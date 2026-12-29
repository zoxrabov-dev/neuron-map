import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CommandRegistry } from '../src/commands/registry.ts';
import { setup } from './helper.ts';

test('əmr: adla, başqa dildə və hərfsiz yazılışla tapılır', () => {
  const registry = new CommandRegistry();
  const command = { name: 'spent', aliases: ['xərc', 'расход'], group: 'x', run() {} };
  registry.register(command);
  for (const text of ['/spent 5', '/XƏRC 5', '/xerc 5', '/Расход 5']) {
    assert.deepEqual(registry.resolve(text), { command, args: '5' });
  }
  assert.equal(registry.resolve('/yox'), null);
  assert.equal(registry.resolve('spent'), null);
});

test('əmr: eyni söz iki dəfə tutula bilməz', () => {
  const registry = new CommandRegistry();
  registry.register({ name: 'a', aliases: ['şam'], group: 'x', run() {} });
  assert.throws(() => registry.register({ name: 'sam', aliases: [], group: 'x', run() {} }), /tutulub/);
});

test('əmr: naməlum əmr və boş mesaj', async () => {
  const { say } = setup();
  assert.equal(await say('/uç göyə'), 'Belə əmr yoxdur: /uç');
  assert.equal(await say('   '), 'Mətn boşdur.');
});

test('gizli əmrlər köməkdə görünmür', async () => {
  const { say } = setup();
  assert.doesNotMatch(await say('/kömək'), /\/yes|\/no\b(?!te)/);
});

test('statistika: mesaj və qeyd sayı', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/qeyd bir', '/qeyd iki', '/qeydlər']);
  assert.equal(await say('/statistika'), 'Mesaj: 4, qeyd: 2, bu gün token: 0');
});

test('gözlənilməz xəta istifadəçiyə açılmır, qeyd olunur', async () => {
  const model = { name: 'qırıq', complete: async () => { throw new Error('şəbəkə yoxdur'); } };
  const { bot, say } = setup({ model });
  const crashes: string[] = [];
  bot.bus.on('app.crash', (p: any) => void crashes.push(p.message));
  assert.equal(await say('salam'), 'Nəsə alınmadı, bir az sonra yenidən yoxla.');
  assert.deepEqual(crashes, ['şəbəkə yoxdur']);
});
