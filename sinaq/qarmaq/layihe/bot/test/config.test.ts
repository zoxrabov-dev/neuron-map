import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Config, fromEnv } from '../src/core/config.ts';
import { setup } from './helper.ts';

test('ayar: nöqtəli yolla oxunur, yoxdursa ehtiyat qiymət', () => {
  const config = new Config({ a: { b: 5 }, list: [1] });
  assert.equal(config.get('a.b'), 5);
  assert.equal(config.get('a.c', 7), 7);
  assert.equal(config.get('x.y.z', 'yox'), 'yox');
  assert.deepEqual(config.get('list'), [1]);
});

test('ayar: mühit dəyişəni ayar ağacına çevrilir', () => {
  assert.deepEqual(fromEnv({ BOT_limits__perMinute: '5', BOT_lang: 'ru', BOT_digest__enabled: 'false', PATH: 'x' }), {
    limits: { perMinute: 5 }, lang: 'ru', digest: { enabled: false },
  });
});

test('ayar: işləyəndə dəyişmək olur', () => {
  const config = new Config({ a: { b: 1 } });
  config.set('a.b', 2);
  config.set('n.m', 3);
  assert.deepEqual([config.get('a.b'), config.get('n.m')], [2, 3]);
});

test('ayar: mühitdən gələn əsas dil cavablara təsir edir', async () => {
  const { say } = setup({ env: { BOT_lang: 'en' } });
  assert.equal(await say('/notes'), 'No notes.');
});

test('hədd: dəqiqədə icazə veriləndən çox mesaj keçmir', async () => {
  const { say, wait } = setup({ config: { limits: { perMinute: 3 } } });
  for (let i = 0; i < 3; i++) assert.equal(await say('/qeydlər'), 'Qeyd yoxdur.');
  assert.equal(await say('/qeydlər'), 'Çox tez-tez yazırsan, 60 saniyə gözlə.');
  assert.equal(await say('/qeydlər', 'orxan'), 'Qeyd yoxdur.');
  wait(1);
  assert.equal(await say('/qeydlər'), 'Qeyd yoxdur.');
});

test('hədd: sıfır yazılsa, hədd yoxdur', async () => {
  const { say } = setup({ config: { limits: { perMinute: 0 } } });
  for (let i = 0; i < 30; i++) assert.equal(await say('/qeydlər'), 'Qeyd yoxdur.');
});

test('hədd: xəbərdarlıq istifadəçinin seçdiyi dildədir', async () => {
  const { say } = setup({ config: { limits: { perMinute: 2 } } });
  await say('/dil ru', 'ivan');
  await say('/notes', 'ivan');
  assert.match(await say('/notes', 'ivan'), /^Слишком часто, подожди \d+ сек\.$/);
});

test('hədd: admin üçün hədd yoxdur', async () => {
  const { say } = setup({ config: { limits: { perMinute: 2 } } });
  for (let i = 0; i < 6; i++) assert.equal(await say('/notes', 'admin'), 'Qeyd yoxdur.');
});
