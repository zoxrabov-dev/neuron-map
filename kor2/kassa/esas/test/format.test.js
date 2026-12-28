'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
require('./helpers/shop');
const fmt = require('../server/util/format');
const text = require('../server/util/text');

describe('pul', () => {
  it('qəpiklər iki rəqəmlə yazılır', () => {
    assert.equal(fmt.money(0), '0.00');
    assert.equal(fmt.money(5), '0.05');
    assert.equal(fmt.money(1250), '12.50');
    assert.equal(fmt.money(-300), '-3.00');
  });

  it('nöqtə, vergül və boşluqla yazılan məbləğ oxunur', () => {
    assert.equal(fmt.toCents('12.5'), 1250);
    assert.equal(fmt.toCents('12,50'), 1250);
    assert.equal(fmt.toCents(' 7 '), 700);
    assert.equal(fmt.toCents(3.45), 345);
  });

  it('məbləğ olmayan mətn qəbul edilmir', () => {
    ['', 'abc', '1.234', '5 man', null, undefined].forEach(value => {
      assert.ok(Number.isNaN(fmt.toCents(value)), String(value));
    });
  });

  it('faiz və hissə hesablanır', () => {
    assert.equal(fmt.portion(1000, 15, 100), 150);
    assert.equal(fmt.portion(1290, 500, 1000), 645);
  });
});

describe('tarix', () => {
  it('sonrakı vaxtın yazısı mətn sırasında da sonradır', () => {
    const stamps = [
      new Date(2026, 8, 9, 23, 59, 59),
      new Date(2026, 9, 1, 0, 0, 0),
      new Date(2026, 9, 1, 9, 5, 0),
      new Date(2026, 9, 1, 10, 0, 0)
    ].map(fmt.timestamp);
    assert.deepEqual(stamps.slice().sort(), stamps);
  });

  it('günlərin fərqi ay və il keçidində düz çıxır', () => {
    assert.equal(fmt.daysBetween('2026-12-30', '2027-01-02'), 3);
    assert.equal(fmt.daysBetween('2028-02-28', '2028-03-01'), 2);
    assert.equal(fmt.daysBetween('2026-05-05', '2026-05-05'), 0);
  });
});

describe('mətn', () => {
  it('uzun cümlə sözün ortasından bölünmür', () => {
    const lines = text.wrap('Çeki on dörd gün saxlayın, sağ olun', 14);
    assert.ok(lines.every(l => l.length <= 14));
    assert.equal(lines.join(' '), 'Çeki on dörd gün saxlayın, sağ olun');
  });

  it('şablonda tanınmayan ad boş qalır', () => {
    assert.equal(text.fill('{{a}}-{{b}}-{{a}}', { a: 1 }), '1--1');
  });
});
