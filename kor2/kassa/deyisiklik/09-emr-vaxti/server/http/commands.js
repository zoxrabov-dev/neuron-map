'use strict';

var fmt = require('../util/format');
var barcode = require('../catalog/barcode');
var Cart = require('../sales/cart');
var discounts = require('../sales/discounts');
var reports = require('../reports');
var AppError = require('../constants').AppError;

// Əmrin neçə dəfə çağırıldığını və cəmi neçə ms çəkdiyini yığır
function timed(stats, name, handler) {
  return function () {
    var started = Date.now();
    var entry = stats[name] = stats[name] || { count: 0, ms: 0 };
    try {
      return handler.apply(this, arguments);
    } finally {
      entry.count += 1;
      entry.ms += Date.now() - started;
    }
  };
}

function Commands(app) {
  this.app = app;
  this.map = {};
  this.carts = {};
  this.stats = {};
}

// open: daxil olmadan da işləyir
Commands.prototype.register = function (name, handler, open) {
  if (this.map[name]) throw new Error('Əmr iki dəfə yazılıb: ' + name);
  this.map[name] = { handler: timed(this.stats, name, handler), open: open === true };
};

Commands.prototype.cartOf = function (token) {
  if (!this.carts[token]) this.carts[token] = new Cart();
  return this.carts[token];
};

// handler(ctx, data) nəticəni (və ya Promise) qaytarır, handler(ctx, data, done) geri çağırır
Commands.prototype.run = function (name, token, data, cb) {
  var app = this.app;
  var command = this.map[name];
  var ctx = { app: app, commands: this, token: token, user: null, cart: null };

  function done(err, result) {
    if (!err) app.store.flush();
    cb(err, result);
  }

  try {
    if (!command) throw new AppError('UNKNOWN_COMMAND', name);
    if (!command.open) {
      ctx.user = app.staff.check(token);
      if (!app.staff.can(ctx.user, name)) throw new AppError('FORBIDDEN');
      ctx.cart = this.cartOf(token);
    }
    if (command.handler.length > 2) return command.handler(ctx, data || {}, done);
    Promise.resolve(command.handler(ctx, data || {})).then(function (result) { done(null, result); }, done);
  } catch (err) {
    done(err);
  }
};

function cartView(cart) {
  return {
    lines: cart.lines.map(function (line) {
      return {
        name: line.name,
        qty: line.qty,
        unit: line.unit,
        price: fmt.money(line.price),
        disc: line.disc ? '-' + fmt.money(line.disc) : '',
        sum: fmt.money(line.sum)
      };
    }),
    coupons: cart.coupons.map(function (c) { return c.code; }),
    discount: fmt.money(cart.discount()),
    total: fmt.money(cart.total())
  };
}

function saleView(app, sale) {
  return {
    no: sale.no,
    date: fmt.dateText(sale.at),
    total: fmt.money(sale.total),
    lines: app.returns.left(sale)
  };
}

function listStaff(ctx) {
  return ctx.app.store.find('cashiers', { active: true }).map(function (c) {
    return { id: c.id, name: c.name };
  });
}

function login(ctx, data) {
  var id = Number(data.id);
  var token = ctx.app.staff.login(id, data.pin);
  var user = ctx.app.store.get('cashiers', id);
  return { token: token, user: { id: id, name: user.name, role: user.role } };
}

function logout(ctx) {
  ctx.app.staff.logout(ctx.token);
  delete ctx.commands.carts[ctx.token];
}

function state(ctx) {
  return { shift: ctx.app.shifts.current(), cart: cartView(ctx.cart) };
}

function applyCoupon(ctx, data) {
  var app = ctx.app;
  var coupon = app.store.findOne('coupons', { code: String(data.code) });
  discounts.check(coupon, ctx.cart.total(), fmt.dayKey(app.clock()));
  ctx.cart.addCoupon(coupon);
  return { cart: cartView(ctx.cart) };
}

// Skaner nə oxuyubsa: mal, tərəzi etiketi, kupon və ya köhnə çek
function scan(ctx, data) {
  var app = ctx.app;
  var found = barcode.parse(data.code);
  if (found.kind === 'receipt') return { sale: saleView(app, app.returns.findSale(found.no)) };
  if (found.kind === 'coupon') return applyCoupon(ctx, { code: found.code });
  var product = app.catalog.byBarcode(found.kind === 'weight' ? found.plu : found.code);
  if (!product) throw new AppError('NOT_FOUND', found.code || found.plu);
  ctx.cart.add(product, found.kind === 'weight' ? found.qty : 1);
  return { cart: cartView(ctx.cart) };
}

function setQty(ctx, data) {
  ctx.cart.setQty(data.index, data.qty);
  return { cart: cartView(ctx.cart) };
}

function removeLine(ctx, data) {
  ctx.cart.remove(data.index);
  return { cart: cartView(ctx.cart) };
}

function overridePrice(ctx, data) {
  ctx.cart.setPrice(data.index, fmt.toCents(data.price));
  return { cart: cartView(ctx.cart) };
}

function parkCart(ctx, data) {
  var now = fmt.timestamp(ctx.app.clock());
  if (ctx.cart.isEmpty()) throw new AppError('EMPTY_CART');
  ctx.app.store.insert('parked', {
    title: data.title || 'Səbət ' + now.slice(11, 16),
    at: now,
    cashierId: ctx.user.id,
    cart: ctx.cart.toJSON()
  });
  ctx.cart.clear();
  return { cart: cartView(ctx.cart) };
}

function listParked(ctx) {
  return ctx.app.store.find('parked').map(function (row) {
    return { id: row.id, title: row.title, total: fmt.money(Cart.fromJSON(row.cart).total()) };
  });
}

function restoreCart(ctx, data) {
  if (!ctx.cart.isEmpty()) throw new AppError('BAD_INPUT', 'əvvəl cari səbəti bitirin');
  var row = ctx.app.store.remove('parked', Number(data.id));
  if (!row) throw new AppError('NOT_FOUND', 'səbət');
  ctx.cart = ctx.commands.carts[ctx.token] = Cart.fromJSON(row.cart);
  return { cart: cartView(ctx.cart) };
}

function paySale(ctx, data) {
  var app = ctx.app;
  var sale = app.checkout.pay(ctx.cart, data.payments, ctx.user);
  return {
    no: sale.no,
    change: fmt.money(sale.change),
    receipt: app.receipts.render(sale),
    low: app.stock.lowIn(sale.lines),
    cart: cartView(ctx.cart)
  };
}

function lastSales(ctx, data) {
  return reports.lastSales(ctx.app.store, data.count || 10).map(function (sale) {
    return { no: sale.no, date: fmt.dateText(sale.at), total: fmt.money(sale.total) };
  });
}

function reprintSale(ctx, data, done) {
  ctx.app.receipts.reprint(ctx.app.returns.findSale(data.no), done);
}

function createReturn(ctx, data) {
  var ret = ctx.app.returns.create(data.no, data.items, ctx.user, data.reason);
  return { no: ret.no, total: fmt.money(ret.total), method: ret.method };
}

function searchProducts(ctx, data) {
  return ctx.app.catalog.search(data.q, 20).map(function (p) {
    return { barcode: p.barcode, name: p.name, price: fmt.money(p.price), stock: p.stock, unit: p.unit };
  });
}

function setProductPrice(ctx, data) {
  var product = ctx.app.catalog.byBarcode(data.barcode);
  if (!product) throw new AppError('NOT_FOUND', data.barcode);
  ctx.app.catalog.setPrice(product.id, fmt.toCents(data.price), ctx.user.id);
  return { name: product.name, price: fmt.money(product.price) };
}

function receiveStock(ctx, data) {
  return ctx.app.stock.receive(data.csv, data.ref);
}

function openShift(ctx, data) {
  return { shift: ctx.app.shifts.open(ctx.user, fmt.toCents(data.float)) };
}

function closeShift(ctx, data, done) {
  ctx.app.shifts.close(fmt.toCents(data.counted), done);
}

function runReport(ctx, data) {
  return reports.run(ctx.app, data.name, data.from, data.to);
}

function reportCsv(ctx, data) {
  var body = reports.toCsv(runReport(ctx, data));
  return { file: data.name + '-' + fmt.dayKey(ctx.app.clock()) + '.csv', body: body };
}

module.exports = function createCommands(app) {
  var commands = new Commands(app);
  commands.register('staff.list', listStaff, true);
  commands.register('login', login, true);
  commands.register('logout', logout);
  commands.register('state', state);
  commands.register('scan', scan);
  commands.register('cart.qty', setQty);
  commands.register('cart.remove', removeLine);
  commands.register('cart.coupon', applyCoupon);
  commands.register('cart.park', parkCart);
  commands.register('cart.parked', listParked);
  commands.register('cart.restore', restoreCart);
  commands.register('price.override', overridePrice);
  commands.register('sale.pay', paySale);
  commands.register('sale.last', lastSales);
  commands.register('sale.reprint', reprintSale);
  commands.register('return.create', createReturn);
  commands.register('product.search', searchProducts);
  commands.register('product.price', setProductPrice);
  commands.register('stock.receive', receiveStock);
  commands.register('shift.open', openShift);
  commands.register('shift.close', closeShift);
  commands.register('report.run', runReport);
  commands.register('report.csv', reportCsv);
  return commands;
};
