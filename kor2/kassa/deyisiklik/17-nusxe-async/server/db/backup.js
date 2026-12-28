'use strict';

const fsp = require('fs').promises;
const path = require('path');

const DAY = /^\d{4}-\d\d-\d\d$/;

const folder = (dir, day) => path.join(dir, 'backup', day);

// Köhnə çağırışlar geri çağırış gözləyir
function toCallback(promise, cb) {
  promise.then(value => cb(null, value), cb);
}

async function days(dir) {
  try {
    const names = await fsp.readdir(path.join(dir, 'backup'));
    return names.filter(name => DAY.test(name)).sort();
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function copyAll(from, to) {
  await fsp.mkdir(to, { recursive: true });
  const names = await fsp.readdir(from);
  for (const name of names.filter(n => path.extname(n) === '.json')) {
    await fsp.copyFile(path.join(from, name), path.join(to, name));
  }
}

async function make(dir, day, keep) {
  await copyAll(dir, folder(dir, day));
  const all = await days(dir);
  for (const old of all.slice(0, Math.max(0, all.length - keep))) {
    await fsp.rm(folder(dir, old), { recursive: true });
  }
}

// Baza fayllarını backup/<gün>/ altına köçürür, artıq günləri silir
function run(dir, day, keep, cb) {
  toCallback(make(dir, day, keep), cb);
}

// Nüsxə olan günlər, köhnədən təzəyə
function list(dir, cb) {
  toCallback(days(dir), cb);
}

// Son nüsxəni bazanın yerinə qaytarır (kassa bağlı olanda)
async function restoreLast(dir) {
  const day = (await days(dir)).pop();
  if (!day) throw new Error('Ehtiyat nüsxə yoxdur');
  await copyAll(folder(dir, day), dir);
  return day;
}

module.exports = { run, list, restoreLast };
