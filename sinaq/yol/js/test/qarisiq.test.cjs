const { test } = require('node:test'), { equal, rejects } = require('node:assert'), q = require('../src/qarisiq.cjs');
test('dövrə və generator', () => { let c = 0; for (const x of q.say(3)) c = q.emeller.topla(c, x); equal(c, 3); });
test('varis', () => { equal(new q.Usaq().salam(), 'usaq1'); });
test('eyni ad', () => { equal(q.emeller['iki-qat'](2), 4); });
test('eyni ad', () => { q.emeller.deyer = 5; });
test('atılan xəta', async () => { await rejects(q.default); });
test('atılan xəta düşür', async () => { await q.default(); });
test.todo('görüləcək', () => { q.emeller.topla(1, 1); throw new Error('x'); });
