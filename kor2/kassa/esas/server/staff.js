'use strict';

var crypto = require('crypto');
var AppError = require('./constants').AppError;

// Rol → icazə verilən əmrlər; "cart.*" bölmənin hamısıdır
var ROLES = {
  kassir: ['state', 'logout', 'scan', 'cart.*', 'sale.*', 'shift.*', 'product.search'],
  bas_kassir: ['state', 'logout', 'scan', 'cart.*', 'sale.*', 'shift.*', 'product.search',
    'price.*', 'return.*', 'report.*'],
  mudir: ['*']
};

function hashPin(pin) {
  return crypto.createHash('sha256').update('kassa:' + pin).digest('hex');
}

function Staff(store, config, clock) {
  this.store = store;
  this.clock = clock;
  this.idle = config.get('session.idle', 15) * 60000;
  this.attempts = config.get('session.attempts', 5);
  this.sessions = {};
  this.failed = {};
}

Staff.prototype.add = function (data) {
  if (!ROLES[data.role]) throw new AppError('BAD_INPUT', 'rol');
  if (!/^\d{4,6}$/.test(data.pin)) throw new AppError('BAD_INPUT', 'PIN 4–6 rəqəmdir');
  return this.store.insert('cashiers', {
    name: data.name,
    role: data.role,
    pin: hashPin(data.pin),
    active: true
  });
};

Staff.prototype.login = function (id, pin) {
  var cashier = this.store.get('cashiers', id);
  if (!cashier || !cashier.active) throw new AppError('LOGIN');
  if ((this.failed[id] || 0) >= this.attempts) throw new AppError('LOCKED');
  if (cashier.pin !== hashPin(pin)) {
    this.failed[id] = (this.failed[id] || 0) + 1;
    throw new AppError('LOGIN');
  }
  this.failed[id] = 0;
  var token = crypto.randomBytes(12).toString('hex');
  this.sessions[token] = { id: id, seen: this.clock().getTime() };
  return token;
};

// Boş qalma vaxtı hər əmrdə yenidən sayılır
Staff.prototype.check = function (token) {
  var session = this.sessions[token];
  var now = this.clock().getTime();
  if (!session || now - session.seen > this.idle) {
    delete this.sessions[token];
    throw new AppError('SESSION');
  }
  session.seen = now;
  return this.store.get('cashiers', session.id);
};

Staff.prototype.logout = function (token) {
  delete this.sessions[token];
};

Staff.prototype.can = function (cashier, command) {
  return ROLES[cashier.role].some(function (rule) {
    if (rule === '*' || rule === command) return true;
    return rule.slice(-2) === '.*' && command.indexOf(rule.slice(0, -1)) === 0;
  });
};

module.exports = Staff;
