import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Model } from '../src/ai/model.ts';
import { parsePlan, resolveRefs } from '../src/ai/planner.ts';
import { setup } from './helper.ts';

const scripted = (plan: unknown): Model => ({
  name: 'sınaq',
  complete: async () => ({ text: '```json\n' + JSON.stringify(plan) + '\n```', tokens: { input: 10, output: 5 } }),
});

test('plan: model cavabından çıxarılır', () => {
  const plan = parsePlan('Budur:\n```json\n{"steps":[{"tool":"a"}],"say":"x"}\n```\nbitdi');
  assert.deepEqual(plan, { steps: [{ tool: 'a', args: {} }], say: 'x' });
  assert.equal(parsePlan('bilmirəm'), null);
  assert.equal(parsePlan('```json\n{pozuq\n```'), null);
});

test('plan: əvvəlki addımın nəticəsi öz növündə ötürülür', () => {
  const out = resolveRefs({ id: '$1.id', n: '$2.count', text: 'qiymət $5' }, [{ id: 'n_1' }, { count: 3 }]);
  assert.deepEqual(out, { id: 'n_1', n: 3, text: 'qiymət $5' });
});

test('plan: olmayan nəticə boş qalır', () => {
  assert.equal(resolveRefs({ id: '$3.id' }, []).id, undefined);
});

test('AI: adi cümlə ilə qeyd və bərkitmə', async () => {
  const { say } = setup();
  assert.equal(await say('Yadda saxla Aygün cümə gəlir'), 'Yadda saxladım: Aygün cümə gəlir');
  assert.equal(await say('yadda saxla kod 4512 və sancaqla'), 'Yadda saxladım və bərkitdim (n_2).');
  assert.equal(await say('/qeydlər'), '2 qeyd\n1. * kod 4512\n2. Aygün cümə gəlir');
});

test('AI: xatırlatma qurur', async () => {
  const { say } = setup();
  assert.equal(await say('Mənə xatırlat sabah 9:30 iclas var'), '28.12.2026 09:30 xatırladacağam: iclas var');
  assert.equal(await say('remind me in 2 hours stretch', 'tom', 'en'), 'I will remind you 27/12/2026 16:00: stretch');
});

test('AI: ayın xərcini deyir', async () => {
  const { say, sayAll } = setup();
  await sayAll(['/xərc 12,50 taksi', '/xərc 30 market']);
  assert.equal(await say('Bu ay nə qədər xərclədim?'), 'Bu ay 42,50 ₼ xərcləmisən.');
  assert.equal(await say('Сколько я потратил?'), 'В этом месяце потрачено 42,50 ₼.');
});

test('AI: tapdığını qeyd edir', async () => {
  const { say } = setup();
  await say('/xərc 40 maşın təmiri');
  assert.equal(await say('tap təmiri və qeyd elə'), 'Yadda saxladım: maşın təmiri');
});

test('AI: başa düşməyəndə açıq deyir', async () => {
  const { say } = setup();
  assert.equal(await say('ay işığında rəqs'), 'Bunu necə edəcəyimi bilmirəm.');
});

test('AI: uzun plan və naməlum alət icra olunmur', async () => {
  const step = { tool: 'note.add', args: { text: 'x' } };
  const long = setup({ model: scripted({ steps: Array(6).fill(step) }) });
  assert.equal(await long.say('et'), 'Bu iş çox uzundur (ən çoxu 5 addım).');
  assert.equal(await long.say('/qeydlər'), 'Qeyd yoxdur.');
  const full = setup({ model: scripted({ steps: Array(5).fill(step) }) });
  assert.equal(await full.say('et'), 'Hazırdır.');
  const odd = setup({ model: scripted({ steps: [{ tool: 'raket.at' }] }) });
  assert.equal(await odd.say('et'), 'Belə alət yoxdur: raket.at');
});

test('AI: günlük hədd bitir, sabah yenidən açılır', async () => {
  const model = scripted({ steps: [{ tool: 'note.add', args: { text: 'x' } }] });
  const { say, goTo } = setup({ model, config: { ai: { dailyTokens: 30 } } });
  assert.equal(await say('bir'), 'Hazırdır.');
  assert.equal(await say('iki'), 'Hazırdır.');
  assert.equal(await say('üç'), 'Bu günün AI həddi bitib.');
  assert.match(await say('/statistika'), /token: 30$/);
  goTo('2026-12-28T10:00:00Z');
  assert.equal(await say('dörd'), 'Hazırdır.');
});

test('AI: modelə bütün alətlər sadalanır', () => {
  const { bot } = setup();
  const prompt = bot.planner.buildPrompt('az');
  assert.match(prompt, /Bu gün: 2026-12-27/);
  assert.match(prompt, /- note\.add\(text\): qeyd yazır/);
});
