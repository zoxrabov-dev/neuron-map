import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setup } from './helper.ts';

test('qapı: silməzdən əvvəl soruşur, «yox» deyəndə qalır', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/qeyd vacib', '/qeydlər']);
  assert.equal(await say('/sil 1'), 'Qeyd silinsin? (hə / yox)');
  assert.equal(await say('/yox'), 'Oldu, etmədim.');
  assert.equal(await say('/qeydlər'), '1 qeyd\n1. vacib');
});

test('qapı: cavab adi sözlə də verilir', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/qeyd vacib', '/qeydlər', '/sil 1']);
  assert.equal(await say('Hə!'), 'Silindi.');
  assert.equal(await say('/qeydlər'), 'Qeyd yoxdur.');
});

test('qapı: razılıq bir dəfəlikdir', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/qeyd bir', '/qeyd iki', '/qeydlər', '/sil 1', '/hə']);
  assert.equal(await say('/hə'), 'Gözləyən sual yoxdur.');
  assert.match(await say('/qeydlər'), /^1 qeyd/);
});

test('qapı: sualın vaxtı keçir', async () => {
  const { say, sayAll, wait } = setup();
  await sayAll(['/qeyd bir', '/qeydlər', '/sil 1']);
  wait(3);
  assert.equal(await say('/hə'), 'Sualın vaxtı keçib, yenidən de.');
  assert.match(await say('/qeydlər'), /^1 qeyd/);
});

test('qapı: etibar edilən alət sualsız keçir, təhlükəli yenə soruşur', async () => {
  const { say, sayAll } = setup({ config: { gate: { trusted: ['note.remove', 'data.wipe'] } } });
  await sayAll(['/qeyd bir', '/qeydlər']);
  assert.equal(await say('/sil 1'), 'Silindi.');
  assert.match(await say('hər şeyi sil'), /Əminsən/);
});

test('qapı: qonaq yaza bilir, silə bilmir', async () => {
  const { bot, say } = setup();
  await say('/qeyd bir', 'qonaq');
  bot.store.update('sessions', 'qonaq', { role: 'guest' } as any);
  await say('/qeydlər', 'qonaq');
  assert.equal(await say('/sil 1', 'qonaq'), 'Buna icazən yoxdur.');
  assert.match(await say('/qeyd iki', 'qonaq'), /^Yazıldı/);
});

test('qapı: hər şeyi silmək yalnız öz yazılarına aiddir', async () => {
  const { say, sayAll } = setup();
  await say('/qeyd mənim', 'orxan');
  await sayAll(['/qeyd bir', '/xərc 5 taksi', 'hər şeyi sil']);
  assert.equal(await say('hə'), 'Bütün yazılar silindi.');
  assert.equal(await say('/qeydlər'), 'Qeyd yoxdur.');
  assert.match(await say('/axtar taksi'), /tapılmadı/);
  assert.match(await say('/qeydlər', 'orxan'), /mənim/);
});
