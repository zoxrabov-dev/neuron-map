'use strict';

var fmt = require('../util/format');
var constants = require('../constants');

var AppError = constants.AppError;
var PAYMENT = constants.PAYMENT;

function Checkout(app) {
  this.store = app.store;
  this.bus = app.bus;
  this.shifts = app.shifts;
  this.clock = app.clock;
}

// Çek nömrəsi: 20261227-0001, hər gün birdən başlayır
Checkout.prototype.nextNo = function (now) {
  var day = fmt.dayKey(now).replace(/-/g, '');
  var last = this.store.last('sales');
  var n = last && last.no.slice(0, 8) === day ? Number(last.no.slice(9)) + 1 : 1;
  return day + '-' + fmt.pad(n, 4);
};

// payments: [{ type: 'cash', amount: 1000 }]; qalıq yalnız nağddan verilir
Checkout.prototype.settle = function (total, payments) {
  var paid = 0;
  var cash = 0;
  (payments || []).forEach(function (p) {
    if (!constants.PAYMENT_TEXT[p.type] || !(p.amount > 0)) throw new AppError('BAD_INPUT', 'ödəniş');
    paid += p.amount;
    if (p.type === PAYMENT.CASH) cash += p.amount;
  });
  if (paid < total) throw new AppError('LOW_PAYMENT', fmt.money(total - paid));
  if (paid - total > cash) throw new AppError('BAD_INPUT', 'kartdan artıq çıxılır');
  return paid - total;
};

Checkout.prototype.pay = function (cart, payments, cashier) {
  var store = this.store;
  var shift = this.shifts.require();
  if (cart.isEmpty()) throw new AppError('EMPTY_CART');
  var total = cart.total();
  var change = this.settle(total, payments);
  var now = this.clock();

  var sale = store.insert('sales', {
    no: this.nextNo(now),
    at: fmt.timestamp(now),
    shiftId: shift.id,
    cashierId: cashier.id,
    lines: cart.lines,
    payments: payments,
    discount: cart.discount(),
    total: total,
    change: change,
    status: constants.SALE.DONE
  });
  cart.coupons.forEach(function (coupon) {
    store.update('coupons', coupon.id, { used: (coupon.used || 0) + 1 });
  });
  cart.clear();
  this.bus.emit('sale:completed', sale);
  return sale;
};

module.exports = Checkout;
