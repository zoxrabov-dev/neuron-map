'use strict';

var fmt = require('../util/format');
var constants = require('../constants');

var AppError = constants.AppError;

// Kuponlar bu ardıcıllıqla hesablanır
var ORDER = ['nplus', 'percent', 'fixed'];

var rules = {};

function define(type, rule) {
  rules[type] = rule;
}

function gross(line) {
  return fmt.portion(line.price, Math.round(line.qty * 1000), 1000);
}

function rest(line) {
  return gross(line) - line.discount;
}

function sumRest(lines) {
  return lines.reduce(function (sum, line) { return sum + rest(line); }, 0);
}

// Məbləği sətirlərə dəyərinə görə bölür
function share(lines, amount) {
  var base = sumRest(lines);
  var left = amount;
  if (!base) return;
  lines.forEach(function (line, i) {
    var part = i === lines.length - 1 ? left : fmt.portion(amount, rest(line), base);
    line.discount += part;
    left -= part;
  });
}

// value alana biri pulsuz: 2 → hər üçüncü
function freeEach(lines, coupon) {
  lines.forEach(function (line) {
    if (line.unit !== constants.UNIT.PIECE) return;
    line.discount += Math.floor(line.qty / (coupon.value + 1)) * line.price;
  });
}

function percentOff(lines, coupon) {
  lines.forEach(function (line) {
    line.discount += fmt.portion(rest(line), coupon.value, 100);
  });
}

function amountOff(lines, coupon) {
  share(lines, Math.min(coupon.value, sumRest(lines)));
}

define('nplus', freeEach);
define('percent', percentOff);
define('fixed', amountOff);

function apply(lines, coupons) {
  lines.forEach(function (line) { line.discount = 0; });
  ORDER.forEach(function (type) {
    coupons.forEach(function (coupon) {
      if (coupon.type !== type) return;
      var fit = lines.filter(function (line) {
        return !coupon.category || line.category === coupon.category;
      });
      if (fit.length) rules[type](fit, coupon);
    });
  });
}

// Kupon keçmirsə, səbəbi ilə xəta verir
function check(coupon, subtotal, day) {
  if (!coupon) throw new AppError('COUPON', 'belə kupon yoxdur');
  if (!rules[coupon.type]) throw new AppError('COUPON', 'növü tanınmır');
  if (coupon.until && coupon.until < day) throw new AppError('COUPON', 'vaxtı keçib');
  if (coupon.limit && (coupon.used || 0) >= coupon.limit) throw new AppError('COUPON', 'limit bitib');
  if (coupon.min && subtotal < coupon.min) {
    throw new AppError('COUPON', 'ən azı ' + fmt.money(coupon.min) + ' lazımdır');
  }
}

module.exports = { define: define, gross: gross, apply: apply, check: check };
