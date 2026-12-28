'use strict';

var fmt = require('./util/format');
var UNIT = require('./constants').UNIT;

function Stock(app) {
  this.store = app.store;
  this.catalog = app.catalog;
  this.clock = app.clock;
  this.limit = app.config.get('stock.low', 5);
}

Stock.prototype.attach = function (bus) {
  bus.on('sale:completed', this.onSale.bind(this));
  bus.on('return:created', this.onReturn.bind(this));
};

Stock.prototype.move = function (productId, qty, kind, ref) {
  var product = this.store.get('products', productId);
  this.store.insert('movements', {
    productId: productId,
    at: fmt.timestamp(this.clock()),
    kind: kind,
    qty: qty,
    ref: ref
  });
  return this.store.update('products', productId, { stock: fmt.roundQty(product.stock + qty) });
};

Stock.prototype.onSale = function (sale) {
  sale.lines.forEach(function (line) {
    this.move(line.productId, -line.qty, 'sale', sale.no);
  }, this);
};

Stock.prototype.onReturn = function (ret) {
  ret.lines.forEach(function (line) {
    this.move(line.productId, line.qty, 'return', ret.no);
  }, this);
};

// Təchizatçının siyahısı: barkod;ad;kateqoriya;say;satış qiyməti
Stock.prototype.receive = function (csv, ref) {
  var self = this;
  var result = { added: 0, updated: 0, errors: [] };
  String(csv).split(/\r?\n/).forEach(function (row, i) {
    if (!row.trim()) return;
    var cells = row.split(';').map(function (c) { return c.trim(); });
    var qty = Number(String(cells[3]).replace(',', '.'));
    var price = fmt.toCents(cells[4]);
    if (!(qty > 0) || !(price > 0)) {
      result.errors.push(i + 1);
      return;
    }
    var product = self.catalog.byBarcode(cells[0]);
    if (product) {
      self.store.update('products', product.id, { price: price });
      result.updated += 1;
    } else {
      product = self.catalog.add({
        barcode: cells[0],
        name: cells[1],
        category: cells[2],
        price: price,
        unit: cells[0].length === 5 ? UNIT.KG : UNIT.PIECE
      });
      result.added += 1;
    }
    self.move(product.id, qty, 'receive', ref);
  });
  return result;
};

// Satışdan sonra azalan mallar (kassirə xəbərdarlıq)
Stock.prototype.lowIn = function (lines) {
  var self = this;
  return lines.map(function (line) {
    return self.store.get('products', line.productId);
  }).filter(function (product) {
    return product.stock <= self.limit;
  }).map(function (product) {
    return product.name;
  });
};

Stock.prototype.history = function (productId) {
  return this.store.find('movements', { productId: productId });
};

module.exports = Stock;
