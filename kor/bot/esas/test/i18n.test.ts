import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { Translator } from '../src/i18n/translator.ts';
import { setup } from './helper.ts';

const DIL = join(import.meta.dirname, '..', 'dil');
const tr = new Translator(DIL);

test('dil: üç dil var', () => {
  assert.deepEqual(tr.languages, ['az', 'en', 'ru']);
});

test('dil: yerlik dəyərlə dolur, çatışmayan görünür', () => {
  assert.equal(tr.t('az', 'error.bad_ref', { ref: 4 }), 'Siyahıda 4 nömrəli sətir yoxdur.');
  assert.equal(tr.t('az', 'error.bad_ref'), 'Siyahıda {ref} nömrəli sətir yoxdur.');
});

test('dil: rus dilində say formaları', () => {
  const say = (n: number): string => tr.plural('ru', 'note.count', n);
  assert.deepEqual([1, 3, 5, 11, 22, 111].map(say),
    ['1 заметка', '3 заметки', '5 заметок', '11 заметок', '22 заметки', '111 заметок']);
});

test('dil: hər açar üç dildə də var', () => {
  const keys = (lang: string): string[] =>
    Object.keys(JSON.parse(readFileSync(join(DIL, `${lang}.json`), 'utf8'))).filter((k) => !k.endsWith('_few'));
  assert.deepEqual(keys('ru').sort(), keys('az').sort());
  assert.deepEqual(keys('en').sort(), keys('az').sort());
});

test('dil: yazının əlifbasından tanınır', async () => {
  const { say } = setup();
  assert.match(await say('/заметка купить хлеб'), /^Записано/);
  assert.match(await say('/qeyd çörək'), /^Yazıldı/);
});

test('dil: seçilmiş dil yadda qalır', async () => {
  const { say } = setup();
  assert.equal(await say('/dil english'), 'Language: English.');
  assert.equal(await say('/qeydlər'), 'No notes.');
  assert.match(await say('/lang fr'), /Available: az, en, ru/);
});

test('dil: kömək hər dildə açarsız, düz mətnlə çıxır', async () => {
  const { say } = setup();
  for (const lang of ['az', 'ru', 'en']) {
    await say(`/lang ${lang}`);
    const text = await say('/help');
    assert.doesNotMatch(text, /cmd\.|group\./);
    assert.ok(text.split('\n').length > 20);
  }
});
