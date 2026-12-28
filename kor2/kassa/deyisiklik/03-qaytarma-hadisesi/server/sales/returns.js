'use strict';

var fmt = require('../util/format');
var constants = require('../constants');

var AppError = constants.AppError;

// Satış sətrinin saya görə bölünən sahəsi → qaytarma sənədindəki cəmi
var PRORATED = { sum: 'total', disc: 'discount' };

module.exports = function createReturns(app) {
  var store = app.store;

  function findSale(no) {
    var sale = store.findOne('sales', { no: String(no) });
    if (!sale) throw new AppError('NOT_FOUND', 'çek ' + no);
    return sale;
  }

  function blank() {
    var out = { qty: 0 };
    Object.keys(PRORATED).forEach(function (field) { out[field] = 0; });
    return out;
  }

  // Bu çekdən əvvəl qaytarılanlar, satışın sətirləri sırası ilə
  function taken(sale) {
    var done = sale.lines.map(blank);
    store.find('returns', { saleNo: sale.no }).forEach(function (ret) {
      ret.lines.forEach(function (line) {
        Object.keys(blank()).forEach(function (field) { done[line.line][field] += line[field]; });
      });
    });
    return done;
  }

  function left(sale) {
    var done = taken(sale);
    return sale.lines.map(function (line, i) {
      return { line: i, name: line.name, unit: line.unit, qty: fmt.roundQty(line.qty - done[i].qty) };
    });
  }

  function takeLine(sale, before, item) {
    var line = sale.lines[item.line];
    if (!line) throw new AppError('NOT_FOUND', 'sətir');
    var rest = fmt.roundQty(line.qty - before.qty);
    if (!(item.qty > 0) || item.qty > rest) throw new AppError('RETURN', line.name + ', qalan ' + rest);
    var out = { line: item.line, productId: line.productId, name: line.name, qty: item.qty };
    Object.keys(PRORATED).forEach(function (field) {
      out[field] = item.qty === rest ? line[field] - before[field] : fmt.portion(line[field], item.qty, line.qty);
    });
    return out;
  }

  // items: [{ line: 0, qty: 1 }] — line satışdakı sətrin sırasıdır
  function create(no, items, cashier, reason) {
    var shift = app.shifts.require();
    var sale = findSale(no);
    var now = app.clock();
    var age = fmt.daysBetween(sale.at.slice(0, 10), fmt.dayKey(now));
    if (age > app.config.get('returns.days', 14)) throw new AppError('RETURN', 'vaxtı keçib');
    if (!items || !items.length) throw new AppError('BAD_INPUT', 'mal seçilməyib');

    var done = taken(sale);
    var draft = {
      no: 'Q' + (store.find('returns').length + 1),
      saleNo: sale.no,
      at: fmt.timestamp(now),
      shiftId: shift.id,
      cashierId: cashier.id,
      lines: items.map(function (item) { return takeLine(sale, done[item.line], item); }),
      method: sale.payments[0].type,
      reason: reason || ''
    };
    Object.keys(PRORATED).forEach(function (field) {
      draft[PRORATED[field]] = draft.lines.reduce(function (sum, line) { return sum + line[field]; }, 0);
    });
    var ret = store.insert('returns', draft);
    var all = left(sale).every(function (l) { return l.qty === 0; });
    store.update('sales', sale.id, { status: all ? constants.SALE.RETURNED : constants.SALE.PARTIAL });
    app.bus.emit('return:created', ret);
    return ret;
  }

  return { findSale: findSale, left: left, create: create };
};
