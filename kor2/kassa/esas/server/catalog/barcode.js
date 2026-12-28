'use strict';

var SCALE_PREFIX = '22';   // tərəzi etiketi: 22 + PLU (5) + qram (5) + yoxlama
var COUPON_PREFIX = '98';

function checkDigit(body) {
  var sum = 0;
  for (var i = 0; i < body.length; i++) {
    var fromRight = body.length - i;
    sum += Number(body.charAt(i)) * (fromRight % 2 === 1 ? 3 : 1);
  }
  return (10 - sum % 10) % 10;
}

function withCheck(body) {
  return body + checkDigit(body);
}

function isValid(code) {
  return /^(\d{8}|\d{13})$/.test(code) && withCheck(code.slice(0, -1)) === code;
}

// Skanerdən gələn mətnin nə olduğunu ayırır
function parse(raw) {
  var code = String(raw === undefined || raw === null ? '' : raw).trim();
  if (/^\d{8}-\d{4}$/.test(code)) return { kind: 'receipt', no: code };
  if (!isValid(code)) return { kind: 'unknown', code: code };
  if (code.length === 13 && code.slice(0, 2) === SCALE_PREFIX) {
    return { kind: 'weight', plu: code.slice(2, 7), qty: Number(code.slice(7, 12)) / 1000 };
  }
  if (code.length === 13 && code.slice(0, 2) === COUPON_PREFIX) {
    return { kind: 'coupon', code: code };
  }
  return { kind: 'item', code: code };
}

module.exports = { checkDigit: checkDigit, withCheck: withCheck, isValid: isValid, parse: parse };
