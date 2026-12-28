'use strict';

var fmt = require('../util/format');
var text = require('../util/text');
var barcode = require('./barcode');
var constants = require('../constants');

var AppError = constants.AppError;
var UNIT = constants.UNIT;

module.exports = function createCatalog(store, bus, clock) {
  var recent = {};   // barkod → axırıncı tapılan mal

  // Çəkilən malın barkodu tərəzidəki PLU-dur (5 rəqəm)
  function checkCode(code, unit) {
    var ok = unit === UNIT.KG ? /^\d{5}$/.test(code) : barcode.isValid(code);
    if (!ok) throw new AppError('BAD_INPUT', 'barkod ' + code);
  }

  // Kassada eyni mallar dalbadal vurulur, cədvəl hər dəfə gəzilməsin
  function byBarcode(code) {
    var key = String(code);
    var known = recent[key];
    if (known && known.active && known.barcode === key) return known;
    var product = store.findOne('products', { barcode: key, active: true });
    if (product) recent[key] = product;
    return product;
  }

  function add(data) {
    var name = String(data.name || '').trim();
    var unit = data.unit || UNIT.PIECE;
    if (!name) throw new AppError('BAD_INPUT', 'malın adı');
    if (!(data.price > 0)) throw new AppError('BAD_INPUT', 'qiymət');
    checkCode(data.barcode, unit);
    if (byBarcode(data.barcode)) throw new AppError('BAD_INPUT', 'bu barkod var');
    return store.insert('products', {
      barcode: data.barcode,
      name: name,
      category: data.category || 'Digər',
      price: data.price,
      unit: unit,
      vat: data.vat || 'A',
      stock: data.stock || 0,
      active: true,
      updatedAt: fmt.timestamp(clock())
    });
  }

  function need(id) {
    var product = store.get('products', id);
    if (!product) throw new AppError('NOT_FOUND', 'mal');
    return product;
  }

  function setPrice(id, price, who) {
    var product = need(id);
    var old = product.price;
    if (!(price > 0)) throw new AppError('BAD_INPUT', 'qiymət');
    store.update('products', id, { price: price, updatedAt: fmt.timestamp(clock()) });
    bus.emit('product:price', { name: product.name, from: old, to: price, who: who });
    return product;
  }

  function retire(id) {
    need(id);
    return store.update('products', id, { active: false });
  }

  // Bütün sözlər ad, kateqoriya və ya barkodda olmalıdır
  function search(query, limit) {
    var words = text.fold(query || '').split(/\s+/).filter(Boolean);
    var found = store.find('products', function (p) {
      var hay = text.fold(p.name + ' ' + p.category + ' ' + p.barcode);
      return p.active && words.every(function (w) { return hay.indexOf(w) >= 0; });
    });
    found.sort(function (a, b) { return a.name.localeCompare(b.name, 'az'); });
    return limit ? found.slice(0, limit) : found;
  }

  return {
    byBarcode: byBarcode,
    add: add,
    setPrice: setPrice,
    retire: retire,
    search: search
  };
};
