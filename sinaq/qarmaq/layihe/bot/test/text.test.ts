import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatMoney, parseMoney } from '../src/util/money.ts';
import { escapeHtml, extractTags, normalize, tokenize, truncate } from '../src/util/text.ts';

test('mətn: Azərbaycan hərfləri müqayisədə sadələşir', () => {
  assert.equal(normalize('  «İşıq  Pulu!» '), 'isiq pulu');
  assert.equal(normalize('Ёлка'), 'елка');
});

test('mətn: sözlərə bölmək', () => {
  assert.deepEqual(tokenize('Çörək və süd, 2026-payız üçün'), ['corek', 'sud', '2026', 'payiz']);
});

test('mətn: etiketlər təkrarsız çıxır', () => {
  assert.deepEqual(extractTags('al #Ev #iş və yenə #ev'), ['ev', 'is']);
});

test('mətn: uzun yazı qısalır, qısa olduğu kimi qalır', () => {
  assert.equal(truncate('salam', 10), 'salam');
  assert.equal(truncate('salam dünya', 7), 'salam…');
});

test('mətn: HTML işarələri qorunur', () => {
  assert.equal(escapeHtml('<b a="1">&'), '&lt;b a=&quot;1&quot;&gt;&amp;');
});

test('pul: müxtəlif yazılışlar', () => {
  const read = (text: string) => {
    const m = parseMoney(text);
    return m && [m.amount, m.currency, m.rest];
  };
  assert.deepEqual(read('12,50 manat taksi'), [1250, 'AZN', 'taksi']);
  assert.deepEqual(read('$7 coffee'), [700, 'USD', 'coffee']);
  assert.deepEqual(read('300 рублей метро'), [30000, 'RUB', 'метро']);
  assert.deepEqual(read('5.5 çörək'), [550, 'AZN', 'çörək']);
  assert.equal(read('taksi'), null);
});

test('pul: göstərilən yazı', () => {
  assert.equal(formatMoney(1205, 'AZN', 'az'), '12,05 ₼');
  assert.equal(formatMoney(-990, 'RUB', 'ru'), '-9,90 ₽');
  assert.equal(formatMoney(70000, 'USD', 'en'), '700.00 USD');
});
