'use strict';

// Pul hər yerdə tam qəpiklə gəzir, mətnə yalnız göstərəndə çevrilir

function pad(n, width) {
  var s = String(n);
  while (s.length < width) s = '0' + s;
  return s;
}

// 1234567 → "12 345.67"
function money(cents) {
  var abs = Math.abs(cents);
  var whole = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+$)/g, ' ');
  return (cents < 0 ? '-' : '') + whole + '.' + pad(abs % 100, 2);
}

// "12.5", "12,50", 12.5 → 1250; pul deyilsə NaN
function toCents(value) {
  var s = String(value === undefined || value === null ? '' : value);
  s = s.replace(/\s/g, '').replace(',', '.');
  if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return NaN;
  return Math.round(parseFloat(s) * 100);
}

// Məbləğin payı: 10 % → portion(sum, 10, 100), 355 qram → portion(price, 355, 1000)
function portion(amount, part, whole) {
  return Math.round(amount * part / whole);
}

function roundQty(qty) {
  return Math.round(qty * 1000) / 1000;
}

function dayKey(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2);
}

function timestamp(d) {
  return dayKey(d) + 'T' + pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2) + ':' + pad(d.getSeconds(), 2);
}

// "2026-12-27T16:27:05" → "27.12.2026 16:27"
function dateText(ts) {
  return ts.slice(8, 10) + '.' + ts.slice(5, 7) + '.' + ts.slice(0, 4) + ' ' + ts.slice(11, 16);
}

function dayNumber(day) {
  var p = day.split('-');
  return Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2])) / 86400000;
}

function daysBetween(from, to) {
  return dayNumber(to) - dayNumber(from);
}

module.exports = {
  pad: pad,
  money: money,
  toCents: toCents,
  portion: portion,
  roundQty: roundQty,
  dayKey: dayKey,
  timestamp: timestamp,
  dateText: dateText,
  daysBetween: daysBetween
};
