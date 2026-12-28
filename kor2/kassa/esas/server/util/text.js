'use strict';

var PLAIN = { 'ə': 'e', 'ı': 'i', 'ö': 'o', 'ü': 'u', 'ğ': 'g', 'ş': 's', 'ç': 'c' };

function repeat(ch, n) {
  return n > 0 ? new Array(n + 1).join(ch) : '';
}

function center(s, width) {
  return repeat(' ', Math.floor((width - s.length) / 2)) + s;
}

// Solda ad, sağda məbləğ; sığmayan ad kəsilir
function columns(left, right, width) {
  var room = width - right.length - 1;
  if (left.length > room) left = left.slice(0, room - 1) + '…';
  return left + repeat(' ', width - left.length - right.length) + right;
}

function wrap(s, width) {
  var lines = [];
  var line = '';
  String(s).split(/\s+/).forEach(function (word) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? line + ' ' + word : word;
    }
  });
  if (line) lines.push(line);
  return lines;
}

// Axtarış üçün: "Süd Məhsulları" → "sud mehsullari"
function fold(s) {
  return String(s).toLocaleLowerCase('az').replace(/[əıöüğşç]/g, function (ch) {
    return PLAIN[ch];
  });
}

function fill(template, values) {
  return template.replace(/\{\{(\w+)\}\}/g, function (all, name) {
    var value = values[name];
    return value === undefined || value === null ? '' : String(value);
  });
}

module.exports = {
  repeat: repeat,
  center: center,
  columns: columns,
  wrap: wrap,
  fold: fold,
  fill: fill
};
