import test from 'node:test';
import assert from 'node:assert/strict';
import { merge } from '../src/core/config.js';
import { createBus } from '../src/core/events.js';
import { Router } from '../src/core/router.js';
import { parse, renderNodes } from '../src/core/templates.js';
import { AppError, describeError } from '../src/core/errors.js';
import { openDatabase } from '../src/db/open.js';
import { Repo } from '../src/db/repo.js';
import { createJobs } from '../src/jobs.js';
import { ROOT } from '../src/app.js';
import { join } from 'node:path';

const render = (source, data, filters) => renderNodes(parse(source), [data], filters);

test('hadisə: uyğun dinləyicilər yazılma sırası ilə çağırılır', () => {
  const bus = createBus();
  const seen = [];
  bus.on('a.b', () => seen.push('tam'));
  bus.on('a.*', (_, name) => seen.push(name));
  bus.on('*', () => seen.push('hamı'));
  bus.on('a.c', () => seen.push('başqa'));
  bus.emit('a.b', {});
  assert.deepEqual(seen, ['tam', 'a.b', 'hamı']);
});

test('marşrut: ünvandakı parametr oxunur', () => {
  const router = new Router().get('/doctors/:id', () => 'həkim').get('/files/:name.csv', () => 'csv');
  assert.deepEqual(router.match('GET', '/doctors/7').params, { id: '7' });
  assert.deepEqual(router.match('GET', '/files/g%C9%99lir.csv').params, { name: 'gəlir' });
  assert.equal(router.match('GET', '/files/gelir.csv').handler(), 'csv');
});

test('marşrut: ünvan var, üsul uyğun deyilsə 405, ünvan yoxdursa 404', () => {
  const router = new Router().get('/a', () => 1).post('/b', () => 2);
  assert.equal(router.match('POST', '/a').status, 405);
  assert.equal(router.match('GET', '/yox').status, 404);
  assert.equal(router.match('POST', '/b').status, 200);
});

test('şablon: dəyər zərərsizləşir, xam dəyər olduğu kimi qalır', () => {
  assert.equal(render('{{a}}|{{{a}}}|{{b.c}}', { a: '<i>', b: { c: 3 } }), '&lt;i&gt;|<i>|3');
});

test('şablon: şərt və təkrar iç-içə işləyir', () => {
  const source = '{{#each rows}}{{#if on}}[{{#each tags}}{{this}}{{/each}}]{{else}}-{{#if off}}x{{/if}}y{{/if}}{{/each}}';
  assert.equal(render(source, { rows: [{ on: 1, tags: ['a', 'b'] }, { on: 0, off: 1 }, { on: 0 }] }), '[ab]-xy-y');
});

test('şablon: iç sahədə olmayan ad çöldən götürülür', () => {
  assert.equal(render('{{#each rows}}{{n}}{{unit}} {{/each}}', { unit: 'kq', rows: [{ n: 1 }, { n: 2, unit: 'q' }] }), '1kq 2q ');
});

test('şablon: süzgəc tətbiq olunur, naməlum süzgəc xəta verir', () => {
  assert.equal(render('{{a|up}}', { a: 'x' }, { up: (v) => v.toUpperCase() }), 'X');
  assert.throws(() => render('{{a|yox}}', { a: 'x' }, {}), /naməlum süzgəc/);
});

test('şablon: bağlanmayan blok xəta verir', () => {
  assert.throws(() => parse('{{#if a}}x'), /bağlanmayıb/);
});

test('ayar: iç bölmə tək açarla əvəz olunanda qalanı qalır', () => {
  assert.deepEqual(merge({ a: { b: 1, c: 2 }, d: [1] }, { a: { b: 5 }, d: [2] }), { a: { b: 5, c: 2 }, d: [2] });
});

test('xəta: bizim xəta mətni ilə, yad xəta ümumi mətnlə göstərilir', () => {
  const texts = { error: { slot_taken: 'Tutulub', internal: 'Xəta' } };
  assert.deepEqual(describeError(new AppError('slot_taken', 409), texts), { status: 409, body: { ok: false, code: 'slot_taken', message: 'Tutulub' } });
  assert.equal(describeError(new TypeError('gizli'), texts).body.message, 'Xəta');
});

test('baza: sətir əlavə olunur, dəyişir və axtarılır', (t) => {
  const db = openDatabase(':memory:', join(ROOT, 'miqrasiya'));
  t.after(() => db.close());
  const patients = new Repo(db, 'patients');
  const first = patients.insert({ fullName: 'Əli', phone: '994501' });
  patients.insert({ fullName: 'Vəli', phone: '994502', vip: true });
  assert.equal(first.vip, 0);
  patients.update(first.id, { fullName: 'Əli Məmmədov', vip: true });
  assert.equal(patients.get(first.id).fullName, 'Əli Məmmədov');
  assert.deepEqual(patients.where({ vip: true }).map((p) => p.phone), ['994501', '994502']);
  assert.equal(patients.first({ phone: '000' }), null);
});

test('işlər: hər iş öz fasiləsi ilə təkrarlanır, xəta o birini saxlamır', () => {
  let now = 0;
  const errors = [];
  const jobs = createJobs({
    config: { jobs: [{ name: 'tez', everyMinutes: 1 }, { name: 'pis', everyMinutes: 1 }, { name: 'gec', everyMinutes: 5 }] },
    clock: () => new Date(now),
    onError: (error, name) => errors.push(name),
  });
  jobs.define('tez', () => 't');
  jobs.define('pis', () => { throw new Error('x'); });
  jobs.define('gec', () => 'g');
  assert.deepEqual(jobs.tick(), { tez: 't', pis: null, gec: 'g' });
  now += 61 * 1000;
  assert.deepEqual(jobs.tick(), { tez: 't', pis: null });
  assert.deepEqual(errors, ['pis', 'pis']);
});
