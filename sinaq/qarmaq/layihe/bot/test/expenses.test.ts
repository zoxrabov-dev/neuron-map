import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setup } from './helper.ts';

test('xərc: məbləğ və növ cümlədən çıxır', async () => {
  const { say } = setup();
  assert.equal(await say('/xərc 12,50 manat taksi evə'), '12,50 ₼ yazıldı — yol.');
  assert.equal(await say('/расход 3 маната кофе'), 'Записано 3,00 ₼ — еда.');
  assert.equal(await say('/xərc 20 kitab'), '20,00 ₼ yazıldı — başqa.');
});

test('xərc: məbləğsiz yazı qəbul olunmur', async () => {
  const { say } = setup();
  assert.equal(await say('/xərc taksi'), 'Məbləği başa düşmədim.');
  assert.equal(await say('/xərc 0 taksi'), 'Məbləği başa düşmədim.');
});

test('hesabat: növlərə görə, böyükdən kiçiyə', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/xərc 5 taksi', '/xərc 30 market', '/xərc 7 metro']);
  assert.equal(await say('/hesabat'), '2026-12: cəmi 42,00 ₼\nyemək: 30,00 ₼\nyol: 12,00 ₼');
});

test('hesabat: ayın son gecəsi yazılan xərc yeni aya düşür', async () => {
  const { say, goTo } = setup();
  goTo('2026-12-31T19:30:00Z');
  await say('/xərc 10 taksi');
  goTo('2026-12-31T20:30:00Z');
  await say('/xərc 4 metro');
  assert.match(await say('/hesabat 2026-12'), /cəmi 10,00/);
  assert.match(await say('/hesabat 2027-01'), /cəmi 4,00/);
});

test('xərc: silinəndə hesabat və büdcə azalır', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/xərc 5 taksi', '/xərc 30 market', '/xərclər', '/sil 1', '/hə']);
  assert.match(await say('/hesabat'), /cəmi 5,00/);
  assert.match(await say('/büdcə 100'), /5,00 ₼ \/ 100,00 ₼/);
});

test('büdcə: vəziyyət üç pilləlidir', async () => {
  const { say } = setup();
  assert.equal(await say('/büdcə 100 manat'), 'Büdcə qaydasındadır: 0,00 ₼ / 100,00 ₼');
  await say('/xərc 85 market');
  assert.equal(await say('/büdcə'), 'Büdcə bitmək üzrədir: 85,00 ₼ / 100,00 ₼');
  await say('/xərc 16 taksi');
  assert.equal(await say('/büdcə'), 'Büdcə aşılıb: 101,00 ₼ / 100,00 ₼');
});

test('büdcə: həddi keçən xərcdən dərhal sonra xəbər gəlir', async () => {
  const { say, pushed } = setup();
  await say('/büdcə 50');
  await say('/xərc 20 market');
  assert.deepEqual(pushed(), []);
  await say('/xərc 45 benzin');
  assert.deepEqual(pushed(), ['Büdcə aşılıb: 65,00 ₼ / 50,00 ₼']);
});

test('büdcə: ilk xərc həddi keçsə də xəbər gəlir', async () => {
  const { say, pushed } = setup();
  await say('/büdcə 10');
  await say('/xərc 9 nahar');
  assert.deepEqual(pushed(), ['Büdcə bitmək üzrədir: 9,00 ₼ / 10,00 ₼']);
});

test('büdcə: başqa valyuta əsas valyutaya çevrilir', async () => {
  const { say } = setup();
  await say('/xərc $10 internet');
  assert.match(await say('/büdcə 100'), /^Büdcə qaydasındadır: 17,00 ₼/);
});

test('CSV: çıxarılan fayl eyni məbləğlərlə geri oxunur', async () => {
  const { bot, say, sayAll } = setup();
  await sayAll(['/xərc 1250 kirayə; yanvar', '/xərc 3,40 metro', '/xərc $2 kofe']);
  const csv = bot.http('GET', '/export.csv?user=aysel').body;
  assert.equal(await say(`/idxal ${csv}`, 'orxan'), '3 xərc götürüldü');
  const pick = (user: string) => bot.store.find('expenses', { userId: user })
    .map((x) => [x.day, x.category, x.amount, x.currency]);
  assert.deepEqual(pick('orxan'), pick('aysel'));
  assert.match(await say('/büdcə', 'orxan'), /1256,80/);
});

test('CSV: yad fayl rədd edilir, pozuq sətir keçilir', async () => {
  const { say } = setup();
  assert.equal(await say('/idxal a,b,c'), 'Fayl uyğun deyil.');
  assert.equal(await say('/idxal day;category;amount;memo\ndünən;food;5;x\n2026-12-01;food;5 AZN;x'), '1 xərc götürüldü');
});
