'use strict';

var fmt = require('./util/format');
var text = require('./util/text');
var backup = require('./db/backup');
var AppError = require('./constants').AppError;

function Shifts(app) {
  this.store = app.store;
  this.bus = app.bus;
  this.config = app.config;
  this.clock = app.clock;
  this.dir = app.dir;
}

Shifts.prototype.attach = function (bus) {
  bus.on('sale:completed', this.onSale.bind(this));
};

Shifts.prototype.current = function () {
  return this.store.findOne('shifts', { closedAt: null });
};

Shifts.prototype.require = function () {
  var shift = this.current();
  if (!shift) throw new AppError('NO_SHIFT');
  return shift;
};

Shifts.prototype.open = function (cashier, float) {
  if (this.current()) throw new AppError('SHIFT_OPEN');
  if (!(float >= 0)) throw new AppError('BAD_INPUT', 'kassadakı pul');
  var shift = this.store.insert('shifts', {
    cashierId: cashier.id,
    openedAt: fmt.timestamp(this.clock()),
    closedAt: null,
    float: float,
    saleCount: 0
  });
  this.bus.emit('shift:opened', shift);
  return shift;
};

Shifts.prototype.onSale = function (sale) {
  var shift = this.store.get('shifts', sale.shiftId);
  this.store.update('shifts', shift.id, { saleCount: shift.saleCount + 1 });
  this.store.update('sales', sale.id, { order: shift.saleCount });
};

Shifts.prototype.summary = function (shift) {
  var sum = { sales: 0, discount: 0, returns: 0, refunds: 0, cash: 0, card: 0, gift: 0 };
  this.store.find('sales', { shiftId: shift.id }).forEach(function (sale) {
    sum.sales += sale.total;
    sum.discount += sale.discount;
    sale.payments.forEach(function (p) { sum[p.type] += p.amount; });
    sum.cash -= sale.change;
  });
  this.store.find('returns', { shiftId: shift.id }).forEach(function (ret) {
    sum.returns += 1;
    sum.refunds += ret.total;
    sum.discount -= ret.discount;
    sum[ret.method] -= ret.total;
  });
  sum.expected = shift.float + sum.cash;
  return sum;
};

Shifts.prototype.zText = function (shift, sum) {
  var width = this.config.get('receipt.width', 32);
  var rule = text.repeat('=', width);
  var difference = shift.counted - sum.expected;
  function row(name, cents) {
    return text.columns(name, fmt.money(cents), width);
  }
  var lines = [
    text.center('Z-HESABAT № ' + shift.id, width),
    'Açılıb:    ' + fmt.dateText(shift.openedAt),
    'Bağlanıb:  ' + fmt.dateText(shift.closedAt),
    rule,
    text.columns('Çek sayı', String(shift.saleCount), width),
    row('Satış', sum.sales),
    row('Endirim', sum.discount),
    text.columns('Qaytarma sayı', String(sum.returns), width),
    row('Qaytarılan', sum.refunds),
    rule,
    row('Nağd', sum.cash),
    row('Kart', sum.card),
    row('Hədiyyə kartı', sum.gift),
    rule,
    row('Növbənin əvvəlində', shift.float),
    row('Kassada olmalı', sum.expected),
    row('Sayılan', shift.counted),
    row('Fərq', difference)
  ];
  if (Math.abs(difference) > this.config.get('shift.tolerance', 0)) lines.push('DİQQƏT: fərq yol verilən həddən çoxdur');
  return lines.join('\n');
};

// Növbəni bağlayır, bazanı diskə yazıb ehtiyat nüsxə çıxarır
Shifts.prototype.close = function (counted, cb) {
  var self = this;
  var shift = this.require();
  var now = this.clock();
  if (!(counted >= 0)) throw new AppError('BAD_INPUT', 'sayılan pul');
  cb = cb || function () {};

  var sum = this.summary(shift);
  this.store.update('shifts', shift.id, {
    closedAt: fmt.timestamp(now),
    counted: counted,
    expected: sum.expected,
    sales: sum.sales,
    refunds: sum.refunds
  });
  this.bus.emit('shift:closed', shift);
  var result = { shift: shift, summary: sum, text: this.zText(shift, sum) };
  this.store.flush(function (err) {
    if (err || !self.dir) return cb(err, result);
    backup.run(self.dir, fmt.dayKey(now), self.config.get('data.backups', 14), function (err) {
      cb(err, result);
    });
  });
};

module.exports = Shifts;
