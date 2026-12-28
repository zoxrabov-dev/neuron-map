'use strict';

var fmt = require('../util/format');
var discounts = require('./discounts');
var constants = require('../constants');

var AppError = constants.AppError;

function Cart() {
  this.lines = [];
  this.coupons = [];
}

Cart.prototype.findLine = function (product) {
  for (var i = 0; i < this.lines.length; i++) {
    var line = this.lines[i];
    if (line.productId === product.id && line.price === product.price) return i;
  }
  return -1;
};

Cart.prototype.lineAt = function (index) {
  var line = this.lines[index];
  if (!line) throw new AppError('NOT_FOUND', 'sətir');
  return line;
};

Cart.prototype.add = function (product, qty) {
  if (!(qty > 0)) throw new AppError('BAD_INPUT', 'say');
  var index = this.findLine(product);
  if (index < 0) {
    index = this.lines.push({
      productId: product.id,
      barcode: product.barcode,
      name: product.name,
      category: product.category,
      unit: product.unit,
      vat: product.vat,
      price: product.price,
      qty: 0,
      discount: 0,
      sum: 0
    }) - 1;
  }
  this.lines[index].qty = fmt.roundQty(this.lines[index].qty + qty);
  this.recalc();
  return this.lines[index];
};

Cart.prototype.setQty = function (index, qty) {
  var line = this.lineAt(index);
  if (!(qty >= 0)) throw new AppError('BAD_INPUT', 'say');
  if (line.unit === constants.UNIT.PIECE && qty % 1 !== 0) throw new AppError('BAD_INPUT', 'say tam olmalıdır');
  if (qty === 0) return this.remove(index);
  line.qty = fmt.roundQty(qty);
  this.recalc();
};

Cart.prototype.setPrice = function (index, price) {
  var line = this.lineAt(index);
  if (!(price > 0)) throw new AppError('BAD_INPUT', 'qiymət');
  line.price = price;
  this.recalc();
};

Cart.prototype.remove = function (index) {
  this.lineAt(index);
  this.lines.splice(index, 1);
  this.recalc();
};

Cart.prototype.addCoupon = function (coupon) {
  var used = this.coupons.some(function (c) { return c.code === coupon.code; });
  if (used) throw new AppError('COUPON', 'artıq vurulub');
  this.coupons.push(coupon);
  this.recalc();
};

Cart.prototype.recalc = function () {
  discounts.apply(this.lines, this.coupons);
  this.lines.forEach(function (line) {
    line.sum = discounts.gross(line) - line.discount;
  });
};

Cart.prototype.total = function () {
  var sum = 0;
  for (var i = 0; i < this.lines.length; i++) sum += this.lines[i].sum;
  return sum;
};

Cart.prototype.discount = function () {
  var sum = 0;
  for (var i = 0; i < this.lines.length; i++) sum += this.lines[i].discount;
  return sum;
};

Cart.prototype.isEmpty = function () {
  return this.lines.length === 0;
};

Cart.prototype.clear = function () {
  this.lines = [];
  this.coupons = [];
};

Cart.prototype.toJSON = function () {
  return { lines: this.lines, coupons: this.coupons };
};

// Kənara qoyulmuş səbəti bərpa edir
Cart.fromJSON = function (data) {
  var cart = new Cart();
  var copy = JSON.parse(JSON.stringify(data));
  cart.lines = copy.lines;
  cart.coupons = copy.coupons;
  cart.recalc();
  return cart;
};

module.exports = Cart;
