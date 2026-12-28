import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { novbeQur } from '../src/novbe.js';
import { muveqqetiQovluq } from './komek/app.mjs';

const USTALAR = [
  { ad: 'A', bacariq: ['yag'], derece: 1 },
  { ad: 'B', bacariq: ['yag', 'asqi'], derece: 1 },
  { ad: 'C', bacariq: ['yag', 'asqi'], derece: 1 },
];

const yeni = (t, fayl = join(muveqqetiQovluq(t), 'novbe.json')) => ({ fayl, novbe: novbeQur({ fayl, siyahi: USTALAR }) });

describe('usta növbəsi', () => {
  it('iş dövrə ilə paylanır', (t) => {
    const { novbe } = yeni(t);
    assert.deepEqual([1, 2, 3, 4].map(() => novbe.ver('yag').ad), ['A', 'B', 'C', 'A']);
  });

  it('işi bilməyən ustaya düşmür', (t) => {
    const { novbe } = yeni(t);
    assert.deepEqual([1, 2, 3].map(() => novbe.ver('asqi').ad), ['B', 'C', 'B']);
  });

  it('yükü az olan qabağa keçir', (t) => {
    const { novbe } = yeni(t);
    for (let i = 0; i < 3; i += 1) novbe.ver('yag');
    novbe.burax('C');
    assert.equal(novbe.ver('yag').ad, 'C');
    assert.equal(novbe.yuk('C'), 1);
  });

  it('izində olan növbəyə düşmür, qayıdanda düşür', (t) => {
    const { novbe } = yeni(t);
    novbe.izin('A');
    assert.equal(novbe.ver('yag').ad, 'B');
    novbe.izin('A', false);
    assert.equal(novbe.izindedir('A'), false);
    assert.equal(novbe.ver('yag').ad, 'C');
    assert.equal(novbe.ver('yag').ad, 'A');
  });

  it('işi bilən yoxdursa, işdə olana verilir', (t) => {
    const { novbe } = yeni(t);
    assert.equal(novbe.ver('kuzov').ad, 'A');
  });

  it('hamı izindədirsə, usta təyin olunmur', (t) => {
    const { novbe } = yeni(t);
    for (const u of USTALAR) novbe.izin(u.ad);
    assert.equal(novbe.ver('yag'), null);
  });

  it('proqram yenidən açılanda növbə yerindən davam edir', (t) => {
    const { novbe, fayl } = yeni(t);
    novbe.ver('yag');
    novbe.ver('yag');
    const sonraki = novbeQur({ fayl, siyahi: USTALAR });
    assert.equal(sonraki.yuk('A'), 1);
    assert.equal(sonraki.ver('yag').ad, 'C');
  });

  it('siyahıda olmayan usta xətadır', (t) => {
    const { novbe } = yeni(t);
    assert.throws(() => novbe.izin('Kamran'), { kod: 'TAPILMADI' });
  });
});
