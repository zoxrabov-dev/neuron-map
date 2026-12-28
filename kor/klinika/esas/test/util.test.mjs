import test from 'node:test';
import assert from 'node:assert/strict';
import * as dates from '../src/util/dates.js';
import { formatMoney, parseMoney, percentOf, withDiscount } from '../src/util/money.js';
import { cleanName, escapeHtml, fillText, normalizePhone, toCsv } from '../src/util/text.js';

test('tarix: ay və il sərhədindən gün əlavə olunur', () => {
  assert.equal(dates.addDays('2026-02-28', 1), '2026-03-01');
  assert.equal(dates.addDays('2026-01-01', -1), '2025-12-31');
  assert.equal(dates.daysBetween('2026-02-27', '2026-03-02'), 3);
});

test('tarix: həftənin günü 1-dən 7-yə qədərdir', () => {
  assert.equal(dates.weekdayOf('2026-03-02'), 1);
  assert.equal(dates.weekdayOf('2026-03-08'), 7);
});

test('tarix: vaxt damğası yığılır və açılır', () => {
  const stamp = dates.joinStamp('2026-03-02', '09:30');
  assert.deepEqual(dates.splitStamp(stamp), { date: '2026-03-02', time: '09:30' });
});

test('tarix: damğa gecəyarısından keçəndə gün dəyişir', () => {
  const late = dates.shiftStamp(dates.joinStamp('2026-03-02', '23:30'), 60);
  assert.deepEqual(dates.splitStamp(late), { date: '2026-03-03', time: '00:30' });
  const early = dates.shiftStamp(dates.joinStamp('2026-03-02', '00:10'), -20);
  assert.deepEqual(dates.splitStamp(early), { date: '2026-03-01', time: '23:50' });
});

test('tarix: iki damğa arası dəqiqə hesablanır', () => {
  assert.equal(dates.minutesBetween(dates.joinStamp('2026-03-01', '23:00'), dates.joinStamp('2026-03-02', '01:15')), 135);
});

test('tarix: yanlış tarix və saat qəbul edilmir', () => {
  assert.equal(dates.isDate('2026-02-30'), false);
  assert.equal(dates.isDate('02.03.2026'), false);
  assert.equal(dates.isDate('2028-02-29'), true);
  assert.equal(dates.isTime('24:00'), false);
  assert.equal(dates.isTime('7:05'), true);
});

test('tarix: insan üçün gün, ay, il sırası ilə yazılır', () => {
  assert.equal(dates.formatDate('2026-03-02'), '02.03.2026');
});

test('pul: qəpik manat kimi yazılır', () => {
  assert.equal(formatMoney(1250), '12,50 ₼');
  assert.equal(formatMoney(5), '0,05 ₼');
  assert.equal(formatMoney(-300), '-3,00 ₼');
});

test('pul: yazılan məbləğ qəpiyə çevrilir', () => {
  assert.equal(parseMoney('12'), 1200);
  assert.equal(parseMoney('12,5'), 1250);
  assert.equal(parseMoney(' 1 250.07 ₼ '), 125007);
  assert.equal(parseMoney(40), 4000);
});

test('pul: anlaşılmayan məbləğ rədd olunur', () => {
  for (const bad of ['', 'on manat', '1,234', '-5', undefined]) assert.ok(Number.isNaN(parseMoney(bad)), String(bad));
});

test('pul: faiz qəpiyə yuvarlanır', () => {
  assert.equal(percentOf(6050, 15), 908);
  assert.equal(withDiscount(4000, 10), 3600);
});

test('mətn: HTML işarələri zərərsizləşir', () => {
  assert.equal(escapeHtml(`<b class="x">Əli & 'Vəli'</b>`), '&lt;b class=&quot;x&quot;&gt;Əli &amp; &#39;Vəli&#39;&lt;/b&gt;');
  assert.equal(escapeHtml(null), '');
});

test('mətn: telefon nömrəsi bir şəklə salınır', () => {
  assert.equal(normalizePhone('050 123-45-67'), '994501234567');
  assert.equal(normalizePhone('501234567'), '994501234567');
  assert.equal(normalizePhone('+994 (50) 123 45 67'), '994501234567');
  assert.equal(normalizePhone('+90 532 111 22 33'), '905321112233');
});

test('mətn: ölkə kodu iki sıfırla da tanınır', () => {
  assert.equal(normalizePhone('00994501234567'), '994501234567');
  assert.equal(normalizePhone('0090 532 111 22 33'), '905321112233');
});

test('mətn: ad artıq boşluqdan təmizlənir', () => {
  assert.equal(cleanName('  Əli   Məmmədov '), 'Əli Məmmədov');
});

test('mətn: cümlədəki yerlər doldurulur', () => {
  assert.equal(fillText('{a} və {b}{c}', { a: 1, b: 'iki' }), '1 və iki');
});

test('mətn: CSV-də dırnaq və yeni sətir qorunur', () => {
  assert.equal(toCsv(['qeyd'], [['o "sakit" ol'], ['a\nb']]), 'qeyd\r\n"o ""sakit"" ol"\r\n"a\nb"\r\n');
});
