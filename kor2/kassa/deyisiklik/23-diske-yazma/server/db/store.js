'use strict';

var fs = require('fs');
var path = require('path');

// Cədvəl → sütunlar; siyahıda olmayan sütun yazılmır
var TABLES = {
  products: ['id', 'barcode', 'name', 'category', 'price', 'unit', 'vat', 'stock', 'active', 'updatedAt'],
  cashiers: ['id', 'name', 'role', 'pin', 'active'],
  coupons: ['id', 'code', 'type', 'value', 'min', 'category', 'until', 'limit', 'used'],
  sales: ['id', 'no', 'at', 'shiftId', 'order', 'cashierId', 'lines', 'payments', 'discount', 'total', 'change', 'status'],
  returns: ['id', 'no', 'saleNo', 'at', 'shiftId', 'cashierId', 'lines', 'discount', 'total', 'method', 'reason'],
  shifts: ['id', 'cashierId', 'openedAt', 'closedAt', 'float', 'receipts', 'counted', 'expected', 'sales', 'refunds'],
  parked: ['id', 'title', 'at', 'cashierId', 'cart'],
  movements: ['id', 'productId', 'at', 'kind', 'qty', 'ref'],
  audit: ['id', 'at', 'who', 'event', 'text']
};

var WRITE_DELAY = 300;

function pick(row, columns) {
  var out = {};
  columns.forEach(function (column) {
    if (row[column] !== undefined) out[column] = row[column];
  });
  return out;
}

function matches(row, where) {
  if (typeof where === 'function') return where(row);
  return Object.keys(where).every(function (key) { return row[key] === where[key]; });
}

// dir yoxdursa hər şey yaddaşda qalır (nümayiş rejimi)
function Store(dir) {
  this.dir = dir || null;
  this.tables = {};
  this.dirty = {};
  this.waiting = [];
  this.writing = false;
  this.timer = null;
  Object.keys(TABLES).forEach(function (name) { this.tables[name] = []; }, this);
}

Store.prototype.fileOf = function (name) {
  return path.join(this.dir, name + '.json');
};

Store.prototype.open = function (cb) {
  var self = this;
  var names = Object.keys(TABLES);
  var left = names.length;
  var failed = null;
  if (!this.dir) return process.nextTick(cb);

  fs.mkdir(this.dir, { recursive: true }, function (err) {
    if (err) return cb(err);
    names.forEach(function (name) {
      fs.readFile(self.fileOf(name), 'utf8', function (err, json) {
        if (err && err.code !== 'ENOENT') failed = failed || err;
        if (!err) {
          try {
            self.tables[name] = JSON.parse(json);
          } catch (e) {
            failed = failed || new Error(name + '.json oxunmur: ' + e.message);
          }
        }
        if (--left === 0) cb(failed);
      });
    });
  });
};

Store.prototype.rows = function (table) {
  if (!this.tables[table]) throw new Error('Belə cədvəl yoxdur: ' + table);
  return this.tables[table];
};

Store.prototype.insert = function (table, row) {
  var rows = this.rows(table);
  var saved = pick(row, TABLES[table]);
  saved.id = rows.reduce(function (max, r) { return Math.max(max, r.id); }, 0) + 1;
  rows.push(saved);
  this.dirty[table] = true;
  return saved;
};

Store.prototype.update = function (table, id, patch) {
  var row = this.get(table, id);
  if (!row) return null;
  var clean = pick(patch, TABLES[table]);
  Object.keys(clean).forEach(function (key) {
    if (key !== 'id') row[key] = clean[key];
  });
  this.dirty[table] = true;
  return row;
};

Store.prototype.remove = function (table, id) {
  var rows = this.rows(table);
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].id === id) {
      this.dirty[table] = true;
      return rows.splice(i, 1)[0];
    }
  }
  return null;
};

Store.prototype.get = function (table, id) {
  return this.findOne(table, { id: id });
};

// where: obyekt (bərabərlik) və ya funksiya; boşdursa bütün sətirlər
Store.prototype.find = function (table, where) {
  var rows = this.rows(table);
  if (!where) return rows.slice();
  return rows.filter(function (row) { return matches(row, where); });
};

Store.prototype.findOne = function (table, where) {
  var rows = this.rows(table);
  for (var i = 0; i < rows.length; i++) {
    if (matches(rows[i], where)) return rows[i];
  }
  return null;
};

Store.prototype.last = function (table) {
  var rows = this.rows(table);
  return rows.length ? rows[rows.length - 1] : null;
};

Store.prototype.writeTable = function (name, cb) {
  var file = this.fileOf(name);
  fs.writeFile(file + '.tmp', JSON.stringify(this.tables[name], null, 1), function (err) {
    if (err) return cb(err);
    fs.rename(file + '.tmp', file, cb);
  });
};

// Hər satışda 4–5 fayl yazılırdı: dalbadal dəyişikliklər bir yazıya yığılır
Store.prototype.flush = function (cb) {
  var self = this;
  if (!this.timer) {
    this.timer = setTimeout(function () {
      self.timer = null;
      self.writeDirty();
    }, WRITE_DELAY);
  }
  if (cb) process.nextTick(cb);
};

// Dəyişən cədvəlləri diskə yazır; yazı gedirsə, o bitəndən sonra yenidən
Store.prototype.writeDirty = function (cb) {
  var self = this;
  if (cb) this.waiting.push(cb);
  if (this.writing) return;

  var names = this.dir ? Object.keys(this.dirty) : [];
  var callbacks = this.waiting;
  var left = names.length;
  var failed = null;
  this.waiting = [];
  this.dirty = {};
  this.writing = true;

  function finish() {
    self.writing = false;
    callbacks.forEach(function (fn) { fn(failed); });
    if (self.waiting.length || Object.keys(self.dirty).length) self.writeDirty();
  }

  if (!left) return process.nextTick(finish);
  names.forEach(function (name) {
    self.writeTable(name, function (err) {
      failed = failed || err;
      if (--left === 0) finish();
    });
  });
};

Store.prototype.close = function (cb) {
  clearTimeout(this.timer);
  this.timer = null;
  this.writeDirty(cb);
};

module.exports = { Store: Store, TABLES: TABLES };
