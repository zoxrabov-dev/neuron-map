import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Hadiseler } from '../src/ortaq/hadise.ts';
import { doldur, Lugat } from '../src/ortaq/metn.ts';
import { bankdanOxu, bankMeblegi, bol, edvAyir, faiz, pulYaz } from '../src/ortaq/pul.ts';
import { deqiqeEkle, geceler, gunDuzgun, gunEkle, gunFerqi, heftesonu, Saat, tarixYaz } from '../src/ortaq/tarix.ts';

describe('tarix', () => {
  it('gün ay və il sərhədini keçir', () => {
    assert.equal(gunEkle('2026-12-31', 1), '2027-01-01');
    assert.equal(gunEkle('2028-02-28', 1), '2028-02-29');
    assert.equal(gunEkle('2026-03-01', -1), '2026-02-28');
  });

  it('çıxış günü gecə sayılmır', () => {
    assert.deepEqual(geceler('2026-02-27', '2026-03-02'), ['2026-02-27', '2026-02-28', '2026-03-01']);
    assert.deepEqual(geceler('2026-03-10', '2026-03-10'), []);
  });

  it('iki gün arasındakı fərq günlə hesablanır', () => {
    assert.equal(gunFerqi('2026-03-10', '2026-04-10'), 31);
    assert.equal(gunFerqi('2026-03-10', '2026-03-08'), -2);
  });

  it('həftəsonu cümə və şənbə gecəsidir', () => {
    const hefte = ['2026-03-09', '2026-03-10', '2026-03-11', '2026-03-12', '2026-03-13', '2026-03-14', '2026-03-15'];
    assert.deepEqual(hefte.filter(heftesonu), ['2026-03-13', '2026-03-14']);
  });

  it('tarix qonağın dilində yazılır', () => {
    assert.equal(tarixYaz('2026-12-24'), '24.12.2026');
    assert.equal(tarixYaz('2026-12-24', 'en'), '24 Dec 2026');
  });

  it('olmayan gün qəbul edilmir', () => {
    assert.equal(gunDuzgun('2026-02-28'), true);
    for (const yanlis of ['2026-02-30', '2026-2-3', '24.12.2026', '', null]) assert.equal(gunDuzgun(yanlis), false);
  });

  it('dəqiqə əlavə ediləndə gün də dəyişir', () => {
    assert.equal(deqiqeEkle('2026-03-10T23:50', 20), '2026-03-11T00:10');
  });

  it('saat otelin yerli vaxtını göstərir', () => {
    const baki = (ms: number) => deqiqeEkle(new Date(ms).toISOString().slice(0, 16), 4 * 60);
    const evvel = baki(Date.now());
    const indi = new Saat().indi();
    assert.ok(evvel <= indi && indi <= baki(Date.now()), indi);
  });
});

describe('pul', () => {
  it('qəpiklər vergüldən sonra iki rəqəmlə yazılır', () => {
    assert.equal(pulYaz(4550), '45,50 ₼');
    assert.equal(pulYaz(5), '0,05 ₼');
  });

  it('minliklər ayrılır', () => {
    assert.match(pulYaz(123456700), /^1\s234\s567,00 ₼$/);
    assert.equal(pulYaz(123456700, 'en'), 'AZN 1,234,567.00');
  });

  it('mənfi məbləğdə işarə əvvəldə durur', () => {
    assert.equal(pulYaz(-50), '-0,50 ₼');
    assert.equal(pulYaz(-1250, 'en'), '-AZN 12.50');
  });

  it('faiz qəpiyə yuvarlanır', () => {
    assert.equal(faiz(9999, 15), 1500);
    assert.equal(faiz(10000, 0), 0);
  });

  it('ƏDV qiymətin içindən ayrılır', () => {
    assert.equal(edvAyir(11800, 18), 1800);
  });

  it('bölünməyən qəpik itmir', () => {
    assert.deepEqual(bol(1000, 3), [334, 333, 333]);
  });

  it('bankın yazılışı qəpiyə çevrilir', () => {
    assert.equal(bankdanOxu('150.5'), 15050);
    assert.equal(bankMeblegi(15050), '150.50');
    assert.ok(Number.isNaN(bankdanOxu('12,50')));
  });
});

describe('hadisə', () => {
  it('dinləyicilər yazılma sırası ilə çağırılır', () => {
    const hadiseler = new Hadiseler();
    const sira: string[] = [];
    hadiseler.dinle('x', () => sira.push('bir'));
    hadiseler.dinle('x', () => sira.push('iki'));
    hadiseler.yay('x');
    assert.deepEqual(sira, ['bir', 'iki']);
  });

  it('imtina edən daha eşitmir', () => {
    const hadiseler = new Hadiseler();
    let say = 0;
    const imtina = hadiseler.dinle('x', () => say++);
    hadiseler.yay('x');
    imtina();
    hadiseler.yay('x');
    assert.equal(say, 1);
  });

  it('ulduz bütün hadisələri adı ilə eşidir', () => {
    const hadiseler = new Hadiseler();
    const adlar: string[] = [];
    hadiseler.dinle('*', (_veri, ad) => adlar.push(ad));
    hadiseler.yay('a', { x: 1 });
    hadiseler.yay('b');
    assert.deepEqual(adlar, ['a', 'b']);
  });
});

describe('mətn', () => {
  it('iki dildə eyni mətnlər var', () => {
    const lugat = new Lugat();
    assert.deepEqual(lugat.acarlar('en').sort(), lugat.acarlar('az').sort());
  });

  it('dəyərlər mətnin içinə düşür', () => {
    assert.equal(new Lugat().tap('az', 'xeta.tutum_asilib', { tutum: 2 }), 'Otaq 2 nəfərlikdir.');
  });

  it('olmayan mətnin yerində açar görünür', () => {
    assert.equal(new Lugat().tap('en', 'xeta.bele_sey_yoxdur'), 'xeta.bele_sey_yoxdur');
  });

  it('şablonda siyahı hər element üçün təkrarlanır', () => {
    const netice = doldur('<ul>{{#adlar}}<li>{{ad}} ({{otel}})</li>{{/adlar}}</ul>', { otel: 'Qala', adlar: [{ ad: 'A' }, { ad: 'B' }] });
    assert.equal(netice.replace(/\s*\n\s*/g, ''), '<ul><li>A (Qala)</li><li>B (Qala)</li></ul>');
  });

  it('şablona düşən HTML zərərsizləşir', () => {
    assert.equal(doldur('<b>{{ad}}</b>', { ad: '<script>&"' }), '<b>&lt;script&gt;&amp;&quot;</b>');
  });
});
