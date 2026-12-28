import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fill } from '../src/web/panel.ts';
import { setup } from './helper.ts';

const open = (bot: any, address: string) => bot.http('GET', address);

test('şablon: adi yer qorunur, üçqat yer olduğu kimi qalır', () => {
  assert.equal(fill('{{a}}|{{{a}}}|{{yox}}', { a: '<i>' }), '&lt;i&gt;|<i>|');
});

test('lövhə: rəqəmlər və yaxın xatırlatma görünür', async () => {
  const { bot, sayAll } = setup();
  await sayAll(['/qeyd bir', '/qeyd iki', '/xatırlat sabah 10 bank', '/xərc 12,50 taksi']);
  const page = open(bot, '/panel?user=aysel');
  assert.equal(page.status, 200);
  assert.match(page.body, /<b class="big">2<\/b>/);
  assert.match(page.body, /28\.12\.2026 10:00/);
  assert.match(page.body, /12,50 ₼/);
  assert.doesNotMatch(page.body, /\{\{|undefined|null/);
});

test('lövhə: silinən qeyd sayılmır və görünmür', async () => {
  const { bot, sayAll } = setup();
  await sayAll(['/qeyd qalan', '/qeyd gedən', '/qeydlər', '/sil 1', '/hə']);
  const { body } = open(bot, '/panel?user=aysel');
  assert.match(body, /<b class="big">1<\/b>/);
  assert.doesNotMatch(body, /gedən/);
});

test('lövhə: açıb baxmaq qeydi dəyişmir', async () => {
  const { bot, say } = setup();
  const text = 'Rəsul & Leyla üçün <təcili> bilet, saat yeddidə vağzalda görüşmək';
  await say(`/qeyd ${text}`);
  const first = open(bot, '/panel?user=aysel').body;
  assert.match(first, /Rəsul &amp; Leyla üçün &lt;təcili&gt;/);
  assert.equal(open(bot, '/panel?user=aysel').body, first);
  assert.equal(JSON.parse(open(bot, '/api/notes?user=aysel').body)[0].text, text);
});

test('lövhə: büdcənin hər vəziyyətinin öz rəngi var', async () => {
  const { bot, say } = setup();
  const css = open(bot, '/style/panel.css').body;
  await say('/büdcə 100');
  for (const cost of [10, 75, 40]) {
    await say(`/xərc ${cost} market`);
    const name = /class="card (budget-[\w-]+)"/.exec(open(bot, '/panel?user=aysel').body)?.[1];
    assert.ok(name && css.includes(`.${name} `), `üslub yoxdur: ${name}`);
  }
});

test('lövhə: istifadəçinin dilində açılır', async () => {
  const { bot, say } = setup();
  await say('/dil ru', 'ivan');
  assert.match(open(bot, '/panel?user=ivan').body, /<html lang="ru">[\s\S]*Панель Dost/);
});

test('ünvan: botun verdiyi keçid açılır', async () => {
  const { bot, say } = setup();
  const link = new URL(await say('/panel', 'nigar xanım'));
  assert.equal(open(bot, link.pathname + link.search).status, 200);
});

test('API: etiket və axtarış', async () => {
  const { bot, sayAll } = setup();
  await sayAll(['/qeyd boya #ev', '/qeyd hesabat #iş']);
  const get = (address: string) => JSON.parse(open(bot, address).body);
  assert.deepEqual(get('/api/notes?user=aysel&tag=ev').map((n: any) => n.text), ['boya #ev']);
  assert.deepEqual(get('/api/search?user=aysel&q=hesabat').map((h: any) => h.kind), ['note']);
});

test('API: naməlum ünvan və istifadəçisiz sorğu', () => {
  const { bot } = setup();
  assert.equal(open(bot, '/yox?user=a').status, 404);
  assert.equal(bot.http('POST', '/panel?user=a').status, 404);
  assert.equal(open(bot, '/panel').status, 400);
});
