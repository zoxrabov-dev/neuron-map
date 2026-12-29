import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayKey, formatWhen, monthKey, parseWhen, toStamp } from '../src/util/dates.ts';
import { START } from './helper.ts';

const BAKU = 240;
const now = new Date(START);
const parse = (text: string): [string, string] | null => {
  const r = parseWhen(text, now, BAKU);
  return r && [toStamp(r.at), r.rest];
};

test('tarix: gün və ay açarı', () => {
  assert.equal(dayKey(now, BAKU), '2026-12-27');
  assert.equal(monthKey(now, BAKU), '2026-12');
  assert.equal(dayKey(new Date('2026-03-05T09:00:00Z'), BAKU), '2026-03-05');
});

test('tarix: göstərilən yazı dilə görə dəyişir', () => {
  assert.equal(formatWhen('2026-12-31T05:05:00Z', 'az', BAKU), '31.12.2026 09:05');
  assert.equal(formatWhen('2026-12-31T05:05:00Z', 'en', BAKU), '31/12/2026 09:05');
});

test('vaxt: nə qədər sonra', () => {
  assert.deepEqual(parse('15 dəqiqə sonra zəng et'), ['2026-12-27T10:15:00Z', 'zəng et']);
  assert.deepEqual(parse('через 2 часа выйти'), ['2026-12-27T12:00:00Z', 'выйти']);
  assert.deepEqual(parse('in 3 days pay rent'), ['2026-12-30T10:00:00Z', 'pay rent']);
});

test('vaxt: günün adı ilə', () => {
  assert.deepEqual(parse('sabah 9:30 iclas'), ['2026-12-28T05:30:00Z', 'iclas']);
  assert.deepEqual(parse('завтра в 11 врач'), ['2026-12-28T07:00:00Z', 'врач']);
  assert.deepEqual(parse('tomorrow at 7 gym'), ['2026-12-28T03:00:00Z', 'gym']);
});

test('vaxt: günorta və axşam saatları', () => {
  assert.deepEqual(parse('bugün 18:00 ailə'), ['2026-12-27T14:00:00Z', 'ailə']);
  assert.deepEqual(parse('sabah 12:15 nahar'), ['2026-12-28T08:15:00Z', 'nahar']);
});

test('vaxt: saat keçibsə, sabahkı gündür', () => {
  assert.deepEqual(parse('saat 9 dərman'), ['2026-12-28T05:00:00Z', 'dərman']);
  assert.deepEqual(parse('saat 20 film'), ['2026-12-27T16:00:00Z', 'film']);
});

test('vaxt: tarixlə, saatsız olanda səhər 9', () => {
  assert.deepEqual(parse('2026-12-31 10:00 hesabat'), ['2026-12-31T06:00:00Z', 'hesabat']);
  assert.deepEqual(parse('2026-12-31 hesabat'), ['2026-12-31T05:00:00Z', 'hesabat']);
});

test('vaxt: başa düşülməyəndə boş qayıdır', () => {
  assert.equal(parse('nə vaxtsa'), null);
  assert.equal(parse('saat 27 nəsə'), null);
});
