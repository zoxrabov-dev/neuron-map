'use strict';

var util = require('util');

var PAYMENT = { CASH: 'cash', CARD: 'card', GIFT: 'gift' };
var PAYMENT_TEXT = { cash: 'Nağd', card: 'Kart', gift: 'Hədiyyə kartı' };

var UNIT = { PIECE: 'əd', KG: 'kq' };

var SALE = { DONE: 'done', PARTIAL: 'partial', RETURNED: 'returned' };

// kod: [HTTP cavabı, kassirə görünən mətn]
var ERRORS = {
  BAD_INPUT: [400, 'Məlumat düz deyil'],
  LOGIN: [401, 'PIN səhvdir'],
  SESSION: [401, 'Yenidən daxil olun'],
  FORBIDDEN: [403, 'Bu əməliyyata icazəniz yoxdur'],
  NOT_FOUND: [404, 'Tapılmadı'],
  UNKNOWN_COMMAND: [404, 'Belə əmr yoxdur'],
  NO_SHIFT: [409, 'Növbə açılmayıb'],
  SHIFT_OPEN: [409, 'Növbə artıq açıqdır'],
  EMPTY_CART: [409, 'Səbət boşdur'],
  LOW_PAYMENT: [409, 'Ödəniş çatmır'],
  COUPON: [409, 'Kupon keçmir'],
  RETURN: [409, 'Qaytarma mümkün deyil'],
  LOCKED: [423, 'Giriş bağlanıb, müdiri çağırın']
};

function AppError(code, detail) {
  var known = ERRORS[code] || [500, 'Daxili xəta'];
  this.name = 'AppError';
  this.code = code;
  this.status = known[0];
  this.message = known[1] + (detail ? ': ' + detail : '');
  Error.captureStackTrace(this, AppError);
}
util.inherits(AppError, Error);

module.exports = {
  PAYMENT: PAYMENT,
  PAYMENT_TEXT: PAYMENT_TEXT,
  UNIT: UNIT,
  SALE: SALE,
  ERRORS: ERRORS,
  AppError: AppError
};
