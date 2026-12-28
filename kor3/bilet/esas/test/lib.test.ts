import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addMinutes,
  csvLine,
  dayOf,
  daysBetween,
  escapeHtml,
  formatDate,
  formatMoney,
  parseCsv,
  percentOf,
  slugify,
  toJson,
} from '../src/lib/util.ts';
import { email, integer, list, optional, shape, text, validate, ValidationError } from '../src/lib/validate.ts';
import type { Rule } from '../src/lib/validate.ts';

describe('pul', () => {
  it('qəpik iki rəqəmlə yazılır', () => {
    assert.equal(formatMoney(1250), '12.50 AZN');
    assert.equal(formatMoney(5), '0.05 AZN');
  });

  it('mənfi məbləğ və başqa valyuta', () => {
    assert.equal(formatMoney(-990, 'USD'), '-9.90 USD');
  });

  it('faiz ən yaxın qəpiyə yuvarlaqlaşır', () => {
    assert.equal(percentOf(1000, 15), 150);
    assert.equal(percentOf(999, 5), 50);
    assert.equal(percentOf(990, 1), 10);
  });
});

describe('vaxt', () => {
  it('dəqiqə əlavə edəndə gün keçir', () => {
    assert.equal(Date.parse(addMinutes('2026-05-01T23:50:00Z', 15)), Date.parse('2026-05-02T00:05:00Z'));
    assert.equal(Date.parse(addMinutes(new Date('2026-05-01T10:00:00Z'), -90)), Date.parse('2026-05-01T08:30:00Z'));
  });

  it('gün yerli vaxtla hesablanır', () => {
    assert.equal(dayOf('2026-05-01T21:30:00.000Z'), '2026-05-01');
    assert.equal(dayOf('2026-05-01T21:30:00.000Z', 240), '2026-05-02');
  });

  it('tarix gün.ay.il saat:dəqiqə yazılır', () => {
    assert.equal(formatDate('2026-05-20T15:00:00.000Z', 240), '20.05.2026 19:00');
  });

  it('günlərin fərqi tam günlə sayılır', () => {
    assert.equal(daysBetween('2026-05-01T10:00:00Z', '2026-05-08T10:00:00Z'), 7);
    assert.equal(daysBetween('2026-05-01T10:00:00Z', '2026-05-08T09:59:00Z'), 6);
  });
});

describe('mətn', () => {
  it('JSON-da böyük tam ədəd və tarix itmir', () => {
    const value = { cəmi: 12n, vaxt: new Date('2026-05-01T10:00:00Z'), ad: 'Şəki' };
    assert.deepEqual(JSON.parse(toJson(value)), { cəmi: 12, vaxt: '2026-05-01T10:00:00.000Z', ad: 'Şəki' });
  });

  it('CSV xanası lazım olanda dırnağa alınır', () => {
    assert.equal(csvLine(['a', 'b;c', 'd "e"', 5, null]), 'a;"b;c";"d ""e""";5;');
  });

  it('CSV oxunanda eyni xanalar qayıdır', () => {
    const cells = ['Əli "Qəhrəman"', 'x;y', 'iki\nsətir', ''];
    assert.deepEqual(parseCsv(`${csvLine(cells)}\nbir;iki\n`), [cells, ['bir', 'iki']]);
  });

  it('ad ünvan üçün latın hərflərinə çevrilir', () => {
    assert.equal(slugify('Şənlik: İçəri Şəhər — 2026!'), 'senlik-iceri-seher-2026');
  });

  it('HTML işarələri zərərsizləşdirilir', () => {
    assert.equal(escapeHtml('<b>"A" & B</b>'), '&lt;b&gt;&quot;A&quot; &amp; B&lt;/b&gt;');
    assert.equal(escapeHtml(undefined), '');
  });
});

function check(rule: Rule, value: unknown) {
  const issues: string[] = [];
  const result = rule(value, 'sahə', issues);
  return { result, ok: issues.length === 0, issues };
}

describe('qaydalar', () => {
  it('mətn kənar boşluqlardan təmizlənir və uzunluğu yoxlanır', () => {
    assert.deepEqual(check(text({ min: 2 }), '  Əli '), { result: 'Əli', ok: true, issues: [] });
    assert.equal(check(text({ min: 2 }), ' a ').ok, false);
    assert.equal(check(text({ max: 3 }), 'abcd').ok, false);
    assert.equal(check(text(), 12).ok, false);
  });

  it('ədəd mətn kimi də gələ bilər', () => {
    assert.deepEqual(check(integer({ min: 1, max: 8 }), '4'), { result: 4, ok: true, issues: [] });
    assert.equal(check(integer(), '3.5').ok, false);
    assert.equal(check(integer({ max: 8 }), 9).ok, false);
  });

  it('boş mətn və boş dəyər ədəd sayılmır', () => {
    assert.equal(check(integer(), '').ok, false);
    assert.equal(check(integer(), null).ok, false);
  });

  it('e-poçtun quruluşu yoxlanır', () => {
    assert.equal(check(email(), ' ali@example.com ').result, 'ali@example.com');
    assert.equal(check(email(), 'ali@example').ok, false);
    assert.equal(check(email(), undefined).ok, false);
  });

  it('siyahıda səhv elementin yeri göstərilir', () => {
    const { issues } = check(list(text({ min: 3 }), { max: 2 }), ['A-1', 'x']);
    assert.equal(issues.length, 1);
    assert.match(issues[0], /^sahə\[1\]/);
    assert.equal(check(list(text(), { max: 2 }), ['a', 'b', 'c']).ok, false);
  });

  it('məcburi olmayan sahə boşdursa əvəzi götürülür', () => {
    assert.equal(check(optional(text(), 'Əsas'), '').result, 'Əsas');
    assert.equal(check(optional(text(), 'Əsas'), 'VIP').result, 'VIP');
  });

  it('sxemdə olmayan sahə nəticəyə düşmür', () => {
    const rule = shape({ name: text() });
    assert.deepEqual(check(rule, { name: 'Əli', admin: true }).result, { name: 'Əli' });
  });
});

describe('sorğu sxemləri', () => {
  it('bütün səhvlər birdən qayıdır', () => {
    assert.throws(
      () => validate('checkout.pay', { name: 'A', email: 'yox', token: '' }),
      (error: unknown) => error instanceof ValidationError && error.issues.length === 3,
    );
  });

  it('olmayan sxem səhvdir', () => {
    assert.throws(() => validate('yoxdur', {}), /yoxdur/);
  });
});
