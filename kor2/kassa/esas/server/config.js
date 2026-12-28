'use strict';

var fs = require('fs');
var path = require('path');

var FILE = path.join(__dirname, '..', 'config', 'kassa.json');

function Config(values) {
  this.values = values;
}

// get('session.idle', 15)
Config.prototype.get = function (key, fallback) {
  var node = this.values;
  var parts = key.split('.');
  for (var i = 0; i < parts.length; i++) {
    if (!node || typeof node !== 'object' || node[parts[i]] === undefined) return fallback;
    node = node[parts[i]];
  }
  return node;
};

function merge(base, extra) {
  Object.keys(extra).forEach(function (key) {
    var value = extra[key];
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      base[key] = merge(base[key] || {}, value);
    } else {
      base[key] = value;
    }
  });
  return base;
}

function load(extra) {
  var values = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  if (process.env.KASSA_DATA) merge(values, { data: { dir: process.env.KASSA_DATA } });
  return new Config(merge(values, extra || {}));
}

module.exports = { Config: Config, load: load };
