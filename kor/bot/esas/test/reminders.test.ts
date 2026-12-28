import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setup } from './helper.ts';

test('xatırlatma: vaxtı çatanda bir dəfə gəlir', async () => {
  const { bot, say, wait, pushed } = setup();
  assert.equal(await say('/xatırlat 15 dəqiqə sonra çayı söndür'), '27.12.2026 14:15 xatırladacağam: çayı söndür');
  wait(14);
  await bot.tick();
  assert.deepEqual(pushed(), []);
  wait(1);
  await bot.tick();
  await bot.tick();
  assert.deepEqual(pushed(), ['Xatırlatma: çayı söndür']);
  assert.equal(await say('/xatırlatmalar'), 'Xatırlatma yoxdur.');
});

test('xatırlatma: siyahı vaxta görə düzülür', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/xatırlat sabah 10 bank', '/xatırlat bugün 19 film', '/xatırlat 2026-12-30 08:00 uçuş']);
  assert.equal(await say('/xatırlatmalar'),
    '3 xatırlatma\n1. 27.12.2026 19:00 — film\n2. 28.12.2026 10:00 — bank\n3. 30.12.2026 08:00 — uçuş');
});

test('xatırlatma: hər gün təkrarlanan öz saatını saxlayır', async () => {
  const { bot, say, goTo, pushed } = setup();
  await say('/xatırlat hər gün 15:00 dərman');
  goTo('2026-12-27T11:07:00Z');
  await bot.tick();
  assert.deepEqual(pushed(), ['Xatırlatma: dərman']);
  assert.equal(await say('/xatırlatmalar'), '1 xatırlatma\n1. 28.12.2026 15:00 — dərman (hər gün)');
});

test('xatırlatma: bot bir neçə gün bağlı qalsa, bir dəfə gəlir', async () => {
  const { bot, say, goTo, pushed } = setup({ config: { digest: { enabled: false } } });
  await say('/xatırlat hər gün 15:00 dərman');
  goTo('2026-12-30T12:00:00Z');
  await bot.tick();
  assert.equal(pushed().length, 1);
  assert.match(await say('/xatırlatmalar'), /31\.12\.2026 15:00/);
});

test('xatırlatma: təxirə salınır', async () => {
  const { bot, say, wait, pushed } = setup();
  await say('/xatırlat 5 dəqiqə sonra zəng');
  await say('/xatırlatmalar');
  assert.match(await say('/təxirə 1 30'), /14:30/);
  wait(10);
  await bot.tick();
  assert.deepEqual(pushed(), []);
  assert.match(await say('/təxirə 1'), /14:20/);
});

test('xatırlatma: ləğv edilən gəlmir', async () => {
  const { bot, say, sayAll, wait, pushed } = setup();
  await sayAll(['/xatırlat 5 dəqiqə sonra zəng', '/xatırlatmalar']);
  assert.equal(await say('/sil 1'), 'Silindi.');
  wait(6);
  await bot.tick();
  assert.deepEqual(pushed(), []);
  assert.match(await say('/axtar zəng'), /tapılmadı/);
});

test('xatırlatma: keçmiş və anlaşılmayan vaxt', async () => {
  const { say } = setup();
  assert.equal(await say('/xatırlat bugün 9 idman'), 'Bu vaxt artıq keçib.');
  assert.equal(await say('/xatırlat bir ara idman'), 'Vaxtı başa düşmədim.');
});

test('xatırlatma: istifadəçinin öz dilində gəlir', async () => {
  const { bot, sayAll, wait, pushed } = setup();
  await sayAll(['/язык ru', '/напомни через 10 минут позвонить'], 'ivan');
  wait(10);
  await bot.tick();
  assert.deepEqual(pushed('ivan'), ['Напоминание: позвонить']);
});

test('yekun: axşam bir dəfə gəlir, günün rəqəmləri düzdür', async () => {
  const { bot, sayAll, goTo, pushed } = setup();
  await sayAll(['/qeyd bir', '/qeyd iki', '/xatırlat bugün 23:30 yat', '/xatırlat sabah 9 dur', '/xərc 8 manat nahar']);
  goTo('2026-12-27T16:59:00Z');
  await bot.tick();
  assert.deepEqual(pushed(), []);
  goTo('2026-12-27T17:00:00Z');
  await bot.tick();
  await bot.tick();
  assert.deepEqual(pushed(), ['27.12.2026 — günün yekunu\n2 qeyd\n1 xatırlatma\nXərc: 8,00 ₼']);
});

test('yekun: söndürüləndə gəlmir', async () => {
  const { bot, say, goTo, pushed } = setup({ config: { digest: { enabled: false } } });
  await say('/qeyd bir');
  goTo('2026-12-27T18:00:00Z');
  await bot.tick();
  assert.deepEqual(pushed(), []);
});

test('yekun: silinən qeyd sayılmır', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/qeyd bir', '/qeyd iki', '/qeydlər', '/sil 1', '/hə']);
  assert.match(await say('/bugün'), /\n1 qeyd\n/);
});

test('yekun: gecə yarısından sonra yeni gün başlayır', async () => {
  const { say, sayAll, goTo } = setup();
  await sayAll(['/qeyd axşamkı']);
  goTo('2026-12-27T20:30:00Z');
  await say('/qeyd gecəki');
  assert.equal(await say('/bugün'), '28.12.2026 — günün yekunu\n1 qeyd\n0 xatırlatma\nXərc: 0,00 ₼');
});
