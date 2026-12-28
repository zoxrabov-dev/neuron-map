'use strict';

const fmt = require('./util/format');
const { AppError } = require('./constants');

const reports = {};

function register(name, title, columns, build) {
  reports[name] = { title, columns, build };
}

function inRange(from, to) {
  return row => {
    const day = row.at.slice(0, 10);
    return day >= from && day <= to;
  };
}

// Sətirləri açara görə yığır: start(sətir) boş yekunu verir, add(yekun, sətir) toplayır
function groupBy(rows, keyOf, start, add) {
  const groups = new Map();
  rows.forEach(row => {
    const key = keyOf(row);
    if (!groups.has(key)) groups.set(key, start(row));
    add(groups.get(key), row);
  });
  return Array.from(groups.values());
}

function soldLines(app, from, to) {
  return app.store.find('sales', inRange(from, to)).flatMap(sale => sale.lines);
}

function daily(app, from, to) {
  const moves = app.store.find('sales', inRange(from, to))
    .map(s => ({ day: s.at.slice(0, 10), receipts: 1, sales: s.total, refunds: 0 }))
    .concat(app.store.find('returns', inRange(from, to))
      .map(r => ({ day: r.at.slice(0, 10), receipts: 0, sales: 0, refunds: r.total })));
  return groupBy(
    moves,
    m => m.day,
    m => ({ day: m.day, receipts: 0, sales: 0, refunds: 0, net: 0 }),
    (sum, m) => {
      sum.receipts += m.receipts;
      sum.sales += m.sales;
      sum.refunds += m.refunds;
      sum.net += m.sales - m.refunds;
    }
  ).sort((a, b) => (a.day < b.day ? -1 : 1));
}

function byCashier(app, from, to) {
  return groupBy(
    app.store.find('sales', inRange(from, to)),
    s => s.cashierId,
    s => ({ name: app.store.get('cashiers', s.cashierId).name, receipts: 0, total: 0 }),
    (sum, s) => {
      sum.receipts += 1;
      sum.total += s.total;
    }
  ).sort((a, b) => b.total - a.total);
}

function byProduct(app, from, to) {
  return groupBy(
    soldLines(app, from, to),
    line => line.productId,
    line => ({ name: line.name, qty: 0, total: 0 }),
    (sum, line) => {
      sum.qty = fmt.roundQty(sum.qty + line.qty);
      sum.total += line.sum;
    }
  ).sort((a, b) => b.total - a.total);
}

function byCategory(app, from, to) {
  return groupBy(
    soldLines(app, from, to),
    line => line.category,
    line => ({ category: line.category, goods: new Set(), total: 0 }),
    (sum, line) => {
      sum.goods.add(line.productId);
      sum.total += line.sum;
    }
  ).map(sum => ({ category: sum.category, goods: sum.goods.size, total: sum.total }))
    .sort((a, b) => b.total - a.total);
}

// ƏDV qiymətin içindədir
function vat(app, from, to) {
  return groupBy(
    soldLines(app, from, to),
    line => line.vat,
    line => ({ group: line.vat, rate: app.config.get('vat.' + line.vat, 0), turnover: 0, vat: 0 }),
    (sum, line) => {
      sum.turnover += line.sum;
      sum.vat += fmt.portion(line.sum, sum.rate, 100 + sum.rate);
    }
  ).sort((a, b) => (a.group < b.group ? -1 : 1));
}

function stockList(app) {
  return app.catalog.search('').map(p => ({
    barcode: p.barcode,
    name: p.name,
    stock: p.stock,
    unit: p.unit,
    value: fmt.portion(p.price, Math.round(p.stock * 1000), 1000)
  }));
}

register('daily', 'Günlük satış', [
  { key: 'day', title: 'Gün' },
  { key: 'receipts', title: 'Çek' },
  { key: 'sales', title: 'Satış', type: 'money' },
  { key: 'refunds', title: 'Qaytarma', type: 'money' },
  { key: 'net', title: 'Xalis', type: 'money' }
], daily);

register('cashier', 'Kassirlər üzrə', [
  { key: 'name', title: 'Kassir' },
  { key: 'receipts', title: 'Çek' },
  { key: 'total', title: 'Məbləğ', type: 'money' }
], byCashier);

register('product', 'Mallar üzrə', [
  { key: 'name', title: 'Mal' },
  { key: 'qty', title: 'Say', type: 'qty' },
  { key: 'total', title: 'Məbləğ', type: 'money' }
], byProduct);

register('category', 'Kateqoriyalar üzrə', [
  { key: 'category', title: 'Kateqoriya' },
  { key: 'goods', title: 'Mal növü' },
  { key: 'total', title: 'Məbləğ', type: 'money' }
], byCategory);

register('vat', 'ƏDV', [
  { key: 'group', title: 'Qrup' },
  { key: 'rate', title: 'Dərəcə, %' },
  { key: 'turnover', title: 'Dövriyyə', type: 'money' },
  { key: 'vat', title: 'ƏDV', type: 'money' }
], vat);

register('stock', 'Anbar qalığı', [
  { key: 'barcode', title: 'Barkod' },
  { key: 'name', title: 'Mal' },
  { key: 'stock', title: 'Qalıq', type: 'qty' },
  { key: 'unit', title: 'Vahid' },
  { key: 'value', title: 'Dəyəri', type: 'money' }
], stockList);

function run(app, name, from, to) {
  const report = reports[name];
  if (!report) throw new AppError('NOT_FOUND', 'hesabat ' + name);
  const today = fmt.dayKey(app.clock());
  const rows = report.build(app, from || today, to || from || today);
  const totals = {};
  report.columns.filter(c => c.type === 'money').forEach(c => {
    totals[c.key] = rows.reduce((sum, row) => sum + row[c.key], 0);
  });
  return { title: report.title, columns: report.columns, rows, totals };
}

// Excel üçün: ayırıcı ";", onluq vergül
function cell(value, type) {
  if (type === 'money') return fmt.money(value).replace('.', ',');
  if (type === 'qty') return String(value).replace('.', ',');
  const s = String(value);
  return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function toCsv(report) {
  const head = report.columns.map(c => c.title);
  const rows = report.rows.map(row => report.columns.map(c => cell(row[c.key], c.type)));
  return [head].concat(rows).map(cells => cells.join(';')).join('\r\n') + '\r\n';
}

function lastSales(store, count) {
  return store.find('sales').reverse().slice(0, count);
}

module.exports = { register, run, toCsv, lastSales };
