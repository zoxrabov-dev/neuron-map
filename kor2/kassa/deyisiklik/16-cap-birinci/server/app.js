'use strict';

var path = require('path');
var EventEmitter = require('events').EventEmitter;
var config = require('./config');
var Store = require('./db/store').Store;
var Staff = require('./staff');
var Stock = require('./stock');
var Shifts = require('./shifts');
var Checkout = require('./sales/checkout');
var ReceiptPrinter = require('./sales/receipt');
var attachAudit = require('./audit');
var createCatalog = require('./catalog/products');
var createReturns = require('./sales/returns');
var createCommands = require('./http/commands');
var createServer = require('./http/server').createServer;

// options: { config, dir, clock }; dir === null → yalnız yaddaşda
function createApp(options, cb) {
  var cfg = options.config || config.load();
  var app = {
    config: cfg,
    dir: options.dir === undefined ? path.resolve(cfg.get('data.dir')) : options.dir,
    clock: options.clock || function () { return new Date(); },
    bus: new EventEmitter()
  };
  app.store = new Store(app.dir);
  app.staff = new Staff(app.store, cfg, app.clock);
  app.catalog = createCatalog(app.store, app.bus, app.clock);
  app.stock = new Stock(app);
  app.shifts = new Shifts(app);
  app.checkout = new Checkout(app);
  app.returns = createReturns(app);
  app.receipts = new ReceiptPrinter(app);
  app.commands = createCommands(app);

  // Müştəri gözləməsin: çek hamıdan qabaq çapa gedir
  app.receipts.attach(app.bus);
  app.shifts.attach(app.bus);
  app.stock.attach(app.bus);
  attachAudit(app.bus, app.store, app.clock);

  app.store.open(function (err) { cb(err, app); });
  return app;
}

function start() {
  createApp({}, function (err, app) {
    if (err) {
      console.error('Baza açılmadı:', err.message);
      process.exit(1);
    }
    if (!app.store.find('cashiers').length) {
      app.staff.add({ name: 'Müdir', role: 'mudir', pin: '0000' });
      console.log('İlk giriş: Müdir, PIN 0000');
    }
    var host = app.config.get('http.host', '127.0.0.1');
    var port = app.config.get('http.port', 8090);
    createServer(app).listen(port, host, function () {
      console.log('Kassa açıqdır: http://' + host + ':' + port);
    });
    process.on('SIGINT', function () {
      app.store.close(function () { process.exit(0); });
    });
  });
}

if (require.main === module) start();

module.exports = { createApp: createApp };
