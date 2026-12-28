import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { AppError } from './errors.js';

const LIMIT = 1024 * 1024;

const TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
};

async function readText(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > LIMIT) throw new AppError('bad_request', 413);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export async function readBody(req) {
  const text = await readText(req);
  const type = (req.headers['content-type'] || '').split(';')[0];
  if (type === 'application/json') {
    try {
      return JSON.parse(text);
    } catch {
      throw new AppError('bad_request');
    }
  }
  if (type === 'application/x-www-form-urlencoded') {
    return Object.fromEntries(new URLSearchParams(text));
  }
  return text;
}

export function readCookies(req) {
  const cookies = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const at = part.indexOf('=');
    if (at > 0) cookies[part.slice(0, at).trim()] = decodeURIComponent(part.slice(at + 1).trim());
  }
  return cookies;
}

export function setCookie(res, name, value, maxAge) {
  res.setHeader('set-cookie', `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`);
}

function send(res, status, type, body, headers = {}) {
  res.writeHead(status, { 'content-type': type, ...headers });
  res.end(body);
}

export const sendJson = (res, body, status = 200) => send(res, status, 'application/json; charset=utf-8', JSON.stringify(body));
export const sendHtml = (res, body, status = 200) => send(res, status, 'text/html; charset=utf-8', body);

export function sendCsv(res, name, body) {
  send(res, 200, 'text/csv; charset=utf-8', `\uFEFF${body}`, {
    'content-disposition': `attachment; filename="${name}"`,
  });
}

export function redirect(res, to) {
  res.writeHead(303, { location: to });
  res.end();
}

export async function sendStatic(res, publicDir, path) {
  const file = normalize(join(publicDir, path));
  const type = TYPES[extname(file)];
  if (!type || !file.startsWith(normalize(publicDir) + sep)) throw new AppError('not_found', 404);
  try {
    send(res, 200, type, await readFile(file), { 'cache-control': 'max-age=300' });
  } catch {
    throw new AppError('not_found', 404);
  }
}
