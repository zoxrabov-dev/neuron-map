'use strict';

var fs = require('fs');
var http = require('http');
var path = require('path');
var AppError = require('../constants').AppError;

var PUBLIC = path.join(__dirname, '..', '..', 'public');
var MAX_BODY = 1024 * 1024;
var MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8'
};

function sendJson(cb, status, value) {
  cb({ status: status, type: 'application/json; charset=utf-8', body: JSON.stringify(value) });
}

function sendError(cb, err) {
  if (!err.status) console.error(err);
  sendJson(cb, err.status || 500, {
    ok: false,
    code: err.status ? err.code : 'INTERNAL',
    message: err.message
  });
}

function runCommand(app, req, name, cb) {
  var data;
  if (req.method !== 'POST') return sendJson(cb, 405, { ok: false, code: 'METHOD', message: 'Yalnız POST' });
  try {
    data = req.body ? JSON.parse(req.body) : {};
  } catch (e) {
    return sendError(cb, new AppError('BAD_INPUT', 'JSON'));
  }
  app.commands.run(name, req.headers['x-kassa-token'], data, function (err, result) {
    if (err) return sendError(cb, err);
    sendJson(cb, 200, { ok: true, result: result === undefined ? null : result });
  });
}

// Printer köməkçisi çekin mətnini buradan götürür
function sendReceipt(app, no, cb) {
  var file = path.join(app.dir || '', 'receipts', no.slice(0, 6), no + '.txt');
  fs.readFile(file, 'utf8', function (err, body) {
    if (err) return sendError(cb, new AppError('NOT_FOUND', 'çek ' + no));
    cb({ status: 200, type: 'text/plain; charset=utf-8', body: body });
  });
}

function sendStatic(name, cb) {
  var file = path.join(PUBLIC, name === '/' ? 'index.html' : name);
  if (file.indexOf(PUBLIC + path.sep) !== 0) return sendError(cb, new AppError('NOT_FOUND', name));
  fs.readFile(file, 'utf8', function (err, body) {
    if (err) return sendError(cb, new AppError('NOT_FOUND', name));
    cb({ status: 200, type: MIME[path.extname(file)] || 'application/octet-stream', body: body });
  });
}

// req: { method, url, headers, body } → cb({ status, type, body })
function dispatch(app, req, cb) {
  var where = decodeURIComponent(req.url.split('?')[0]);
  var m;
  if ((m = /^\/api\/([\w.]+)$/.exec(where))) return runCommand(app, req, m[1], cb);
  if ((m = /^\/cek\/([\w-]+)\.txt$/.exec(where))) return sendReceipt(app, m[1], cb);
  sendStatic(where, cb);
}

function createServer(app) {
  return http.createServer(function (req, res) {
    var chunks = [];
    var size = 0;
    req.on('data', function (chunk) {
      size += chunk.length;
      if (size > MAX_BODY) return req.destroy();
      chunks.push(chunk);
    });
    req.on('end', function () {
      dispatch(app, {
        method: req.method,
        url: req.url,
        headers: req.headers,
        body: Buffer.concat(chunks).toString('utf8')
      }, function (out) {
        res.writeHead(out.status, { 'Content-Type': out.type, 'Cache-Control': 'no-store' });
        res.end(out.body);
      });
    });
  });
}

module.exports = { createServer: createServer, dispatch: dispatch };
