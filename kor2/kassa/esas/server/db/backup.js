'use strict';

var fs = require('fs');
var path = require('path');

function eachSeries(items, step, cb) {
  var i = 0;
  (function next(err) {
    if (err || i >= items.length) return cb(err || null);
    step(items[i++], next);
  })();
}

function folder(dir, day) {
  return path.join(dir, 'backup', day);
}

// Nüsxə olan günlər, köhnədən təzəyə
function list(dir, cb) {
  fs.readdir(path.join(dir, 'backup'), function (err, names) {
    if (err) return cb(err.code === 'ENOENT' ? null : err, []);
    cb(null, names.filter(function (n) { return /^\d{4}-\d\d-\d\d$/.test(n); }).sort());
  });
}

function prune(dir, keep, cb) {
  list(dir, function (err, days) {
    if (err) return cb(err);
    var old = days.slice(0, Math.max(0, days.length - keep));
    eachSeries(old, function (day, next) {
      fs.rm(folder(dir, day), { recursive: true }, next);
    }, cb);
  });
}

// Baza fayllarını backup/<gün>/ altına köçürür
function run(dir, day, keep, cb) {
  fs.mkdir(folder(dir, day), { recursive: true }, function (err) {
    if (err) return cb(err);
    fs.readdir(dir, function (err, names) {
      if (err) return cb(err);
      var files = names.filter(function (n) { return path.extname(n) === '.json'; });
      eachSeries(files, function (name, next) {
        fs.copyFile(path.join(dir, name), path.join(folder(dir, day), name), next);
      }, function (err) {
        if (err) return cb(err);
        prune(dir, keep, cb);
      });
    });
  });
}

// Son nüsxəni bazanın yerinə qaytarır (kassa bağlı olanda)
function restoreLast(dir) {
  return new Promise(function (resolve, reject) {
    list(dir, function (err, days) {
      if (err) return reject(err);
      if (!days.length) return reject(new Error('Ehtiyat nüsxə yoxdur'));
      var day = days[days.length - 1];
      fs.promises.cp(folder(dir, day), dir, { recursive: true, force: true })
        .then(function () { resolve(day); }, reject);
    });
  });
}

module.exports = { run: run, list: list, restoreLast: restoreLast };
