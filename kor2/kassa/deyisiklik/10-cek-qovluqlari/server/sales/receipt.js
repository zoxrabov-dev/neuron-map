'use strict';

var fs = require('fs');
var path = require('path');
var fmt = require('../util/format');
var text = require('../util/text');
var constants = require('../constants');

var TEMPLATES = path.join(__dirname, '..', '..', 'templates');

function ReceiptPrinter(app) {
  this.config = app.config;
  this.store = app.store;
  this.dir = app.dir ? path.join(app.dir, 'receipts') : null;
}

ReceiptPrinter.prototype.attach = function (bus) {
  var self = this;
  bus.on('sale:completed', function printSale(sale) {
    self.save(sale, function (err) {
      if (err) console.error('Çek yazılmadı', sale.no, err.message);
    });
  });
};

// Hər günün çekləri öz qovluğunda: receipts/20261227/
ReceiptPrinter.prototype.fileOf = function (no) {
  return path.join(this.dir, no.slice(0, 8), no + '.txt');
};

function lineText(line, width) {
  var qty = line.unit === constants.UNIT.KG ? line.qty.toFixed(3) + ' kq' : line.qty + ' əd';
  var out = [
    line.name.length > width ? line.name.slice(0, width - 1) + '…' : line.name,
    text.columns('  ' + qty + ' x ' + fmt.money(line.price), fmt.money(line.sum + line.disc), width)
  ];
  if (line.disc) out.push(text.columns('  endirim', '-' + fmt.money(line.disc), width));
  return out.join('\n');
}

ReceiptPrinter.prototype.render = function (sale) {
  var cfg = this.config;
  var width = cfg.get('receipt.width', 32);
  var cashier = this.store.get('cashiers', sale.cashierId);
  var template = fs.readFileSync(path.join(TEMPLATES, cfg.get('receipt.template')), 'utf8');
  var money = sale.payments.map(function (p) {
    return text.columns(constants.PAYMENT_TEXT[p.type], fmt.money(p.amount), width);
  });
  if (sale.change) money.push(text.columns('Qalıq', fmt.money(sale.change), width));
  return text.fill(template, {
    shop: text.center(cfg.get('shop.name'), width),
    address: text.center(cfg.get('shop.address'), width),
    voen: cfg.get('shop.voen'),
    rule: text.repeat('-', width),
    no: sale.no,
    date: fmt.dateText(sale.at),
    cashier: cashier && cashier.name,
    shift: sale.shiftId,
    order: sale.order,
    lines: sale.lines.map(function (line) { return lineText(line, width); }).join('\n'),
    total: text.columns('YEKUN', fmt.money(sale.total), width),
    payments: money.join('\n'),
    footer: text.wrap(cfg.get('receipt.footer'), width).map(function (l) { return text.center(l, width); }).join('\n')
  });
};

ReceiptPrinter.prototype.save = function (sale, cb) {
  var body = this.render(sale);
  if (!this.dir) return cb(null);
  var file = this.fileOf(sale.no);
  fs.mkdir(path.dirname(file), { recursive: true }, function (err) {
    if (err) return cb(err);
    fs.writeFile(file, body, cb);
  });
};

// Köhnə çekin nüsxəsi; faylı yoxdursa bazadan yığılır
ReceiptPrinter.prototype.reprint = function (sale, cb) {
  var self = this;
  var mark = text.center('*** NÜSXƏ ***', this.config.get('receipt.width', 32)) + '\n';
  if (!this.dir) return cb(null, mark + this.render(sale));
  fs.readFile(this.fileOf(sale.no), 'utf8', function (err, body) {
    if (err && err.code !== 'ENOENT') return cb(err);
    cb(null, mark + (err ? self.render(sale) : body));
  });
};

module.exports = ReceiptPrinter;
