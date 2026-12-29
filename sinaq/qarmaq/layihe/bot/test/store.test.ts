import assert from 'node:assert/strict';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { JsonStore } from '../src/store/json-store.ts';
import { migrate, nextId, VERSION } from '../src/store/schema.ts';
import { setup, tempDir } from './helper.ts';

test('baza: yazmaq, tapmaq, dəyişmək, silmək', () => {
  const store = new JsonStore(null);
  store.insert('notes', { id: 'n_1', userId: 'a', text: 'bir' });
  store.insert('notes', { id: 'n_2', userId: 'b', text: 'iki' });
  assert.equal(store.find('notes', { userId: 'a' }).length, 1);
  assert.equal(store.find('notes', (r) => r.text.includes('i')).length, 2);
  assert.equal(store.update('notes', 'n_1', { text: 'üç' } as any)?.text, 'üç');
  assert.equal(store.get('notes', 'n_1')?.text, 'üç');
  assert.equal(store.remove('notes', 'n_1'), true);
  assert.equal(store.remove('notes', 'n_1'), false);
  assert.equal(store.count('notes'), 1);
});

test('baza: təkrar id və naməlum cədvəl xəta verir', () => {
  const store = new JsonStore(null);
  store.insert('notes', { id: 'n_1' });
  assert.throws(() => store.insert('notes', { id: 'n_1' }), /təkrar id/);
  assert.throws(() => store.find('yoxdur'), /cədvəl yoxdur/);
});

test('baza: id-lər heç vaxt təkrarlanmır', () => {
  const store = new JsonStore(null);
  const ids = Array.from({ length: 40 }, () => nextId(store, 'notes'));
  assert.equal(new Set(ids).size, 40);
  assert.notEqual(nextId(store, 'expenses'), nextId(store, 'reminders'));
});

test('baza: fayla yazılır və təzədən oxunur', (t) => {
  const file = join(tempDir(t), 'alt', 'bot.json');
  const first = new JsonStore(file);
  assert.equal(first.flush(), false);
  first.insert('notes', { id: 'n_1', text: 'şəkər' });
  assert.equal(first.flush(), true);
  assert.equal(first.flush(), false);
  assert.equal(new JsonStore(file).get('notes', 'n_1')?.text, 'şəkər');
});

test('baza: köhnə versiya yenisinə keçir', () => {
  const data = migrate({
    version: 1,
    tables: {
      expenses: [{ id: 'x_1', userId: 'a', amount: 4.35, date: '2026-11-03T08:00:00Z' }],
      notes: [{ id: 'n_1', text: 'köhnə' }],
    },
  });
  assert.equal(data.version, VERSION);
  assert.deepEqual(data.tables.expenses[0], { id: 'x_1', userId: 'a', amount: 435, currency: 'AZN', day: '2026-11-03' });
  assert.equal(data.tables.notes[0].pinned, false);
  assert.deepEqual(data.tables.counters, []);
});

test('bot bağlanıb açılanda yazılar və söhbət yerində qalır', async (t) => {
  const dataDir = tempDir(t);
  const first = setup({ dataDir });
  await first.say('/dil ru');
  await first.say('/note купить чай');
  const second = setup({ dataDir });
  assert.equal(await second.say('/notes'), '1 заметка\n1. купить чай');
  assert.match(await second.say('/axtar чай'), /купить чай/);
});

test('arxiv: nüsxə çıxır və siyahıda görünür', async (t) => {
  const dataDir = tempDir(t);
  const { say, goTo } = setup({ dataDir });
  assert.equal(await say('/arxiv list', 'admin'), 'Nüsxə yoxdur.');
  assert.equal(await say('/arxiv', 'admin'), 'Nüsxə hazırdır: 27.12.2026');
  goTo('2026-12-28T10:00:00Z');
  await say('/arxiv', 'admin');
  assert.equal(await say('/arxiv list', 'admin'), '28.12.2026\n27.12.2026');
});

test('arxiv: yalnız son nüsxələr saxlanır, kənar fayla toxunulmur', async (t) => {
  const dataDir = tempDir(t);
  const { say, goTo } = setup({ dataDir, config: { backup: { keep: 2 } } });
  await say('/arxiv', 'admin');
  writeFileSync(join(dataDir, 'backups', 'oxu.txt'), 'qeyd');
  for (const day of [28, 29]) {
    goTo(`2026-12-${day}T10:00:00Z`);
    await say('/arxiv', 'admin');
  }
  assert.equal(await say('/arxiv list', 'admin'), '29.12.2026\n28.12.2026');
  assert.equal(readdirSync(join(dataDir, 'backups')).length, 3);
  assert.ok(existsSync(join(dataDir, 'backups', 'oxu.txt')));
});

test('arxiv: adi istifadəçiyə icazə yoxdur', async () => {
  const { say } = setup();
  assert.equal(await say('/arxiv'), 'Buna icazən yoxdur.');
});
