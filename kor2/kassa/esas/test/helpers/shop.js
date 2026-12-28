'use strict';

process.env.TZ = 'Asia/Baku';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../../server/app');
const config = require('../../server/config');
const Cart = require('../../server/sales/cart');

const GOODS = {
  corek: { barcode: '4760001000015', name: 'Çörək', category: 'Çörək', price: 70, vat: 'C', stock: 100 },
  sud: { barcode: '4760001000022', name: 'Süd 1 l', category: 'Süd məhsulları', price: 210, vat: 'A', stock: 40 },
  sokolad: { barcode: '4760001000039', name: 'Şokolad südlü', category: 'Şirniyyat', price: 345, vat: 'A', stock: 30 },
  saqqiz: { barcode: '4760001000053', name: 'Saqqız', category: 'Şirniyyat', price: 50, vat: 'A', stock: 200 },
  qehve: { barcode: '4760001000046', name: 'Qəhvə maşını', category: 'Texnika', price: 64550, vat: 'A', stock: 4 },
  pendir: { barcode: '00123', name: 'Pendir ağ', category: 'Süd məhsulları', price: 1290, vat: 'B', unit: 'kq', stock: 12 }
};

const STAFF = [
  { name: 'Aysel', role: 'kassir', pin: '1111' },
  { name: 'Rəşad', role: 'bas_kassir', pin: '2222' },
  { name: 'Nərgiz', role: 'mudir', pin: '3333' }
];

class Shop {
  constructor(options) {
    this.now = options.now || new Date(2026, 11, 27, 10, 0, 0);
    this.dir = options.dir || null;
    this.goods = {};
    this.staff = {};
  }

  // Saatı irəli çəkir: { days, hours, minutes }
  wait(step) {
    this.now = new Date(this.now.getTime() +
      ((step.days || 0) * 24 * 60 + (step.hours || 0) * 60 + (step.minutes || 0)) * 60000);
  }

  coupon(data) {
    return this.app.store.insert('coupons', { used: 0, ...data });
  }

  cart(items) {
    const cart = new Cart();
    items.forEach(([name, qty]) => cart.add(this.goods[name], qty));
    return cart;
  }

  // Növbə açıqdırsa satır; ödəniş yazılmayıbsa tam məbləğ nağddır
  sell(items, payments, who) {
    const cart = Array.isArray(items) ? this.cart(items) : items;
    return this.app.checkout.pay(
      cart,
      payments || [{ type: 'cash', amount: cart.total() }],
      this.staff[who || 'Aysel']
    );
  }

  login(name) {
    const person = STAFF.find(p => p.name === name);
    return this.app.staff.login(this.staff[name].id, person.pin);
  }

  run(token, command, data) {
    return new Promise((resolve, reject) => {
      this.app.commands.run(command, token, data || {}, (err, result) => (err ? reject(err) : resolve(result)));
    });
  }

  close() {
    return new Promise(resolve => this.app.store.close(resolve));
  }
}

function openShop(options = {}) {
  const shop = new Shop(options);
  return new Promise((resolve, reject) => {
    createApp({
      config: config.load(options.config),
      dir: shop.dir,
      clock: () => new Date(shop.now.getTime())
    }, (err, app) => {
      if (err) return reject(err);
      shop.app = app;
      if (!options.empty) {
        STAFF.forEach(p => { shop.staff[p.name] = app.staff.add(p); });
        Object.keys(GOODS).forEach(key => { shop.goods[key] = app.catalog.add(GOODS[key]); });
      }
      if (options.shift !== false && !options.empty) app.shifts.open(shop.staff.Aysel, 5000);
      resolve(shop);
    });
  });
}

// Test bitəndə silinən müvəqqəti qovluq
function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kassa-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  return dir;
}

function hasCode(code) {
  return err => err.code === code;
}

module.exports = { openShop, tempDir, hasCode, GOODS };
