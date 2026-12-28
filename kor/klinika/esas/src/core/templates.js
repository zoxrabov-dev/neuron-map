import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { escapeHtml } from '../util/text.js';

const TAG = /\{\{\{\s*([\w.]+)\s*\}\}\}|\{\{\s*([#/]?)\s*([\w.]+)(?:\s+([\w.]+))?(?:\s*\|\s*(\w+))?\s*\}\}/g;

// Şablonu ağaca çevirir: mətn, dəyər, each və if düyünləri
export function parse(source) {
  const root = { type: 'root', body: [] };
  const stack = [root];
  let target = root.body;
  let last = 0;

  for (const m of source.matchAll(TAG)) {
    if (m.index > last) target.push({ type: 'text', text: source.slice(last, m.index) });
    last = m.index + m[0].length;
    const [, raw, mark, word, argument, filter] = m;

    if (raw) {
      target.push({ type: 'raw', path: raw });
    } else if (mark === '#') {
      const node = { type: word, path: argument, body: [], otherwise: [] };
      target.push(node);
      stack.push(node);
      target = node.body;
    } else if (word === 'else' && !mark) {
      target = stack.at(-1).otherwise;
    } else if (mark === '/') {
      const closed = stack.pop();
      if (closed.type !== word) throw new Error(`Şablonda {{/${word}}} yerində deyil`);
      const parent = stack.at(-1);
      target = parent.otherwise?.length ? parent.otherwise : parent.body;
    } else {
      target.push({ type: 'value', path: word, filter });
    }
  }
  if (stack.length > 1) throw new Error(`Şablonda {{#${stack.at(-1).type}}} bağlanmayıb`);
  if (last < source.length) target.push({ type: 'text', text: source.slice(last) });
  return root.body;
}

function lookup(scopes, path) {
  if (path === 'this') return scopes[0];
  const [head, ...rest] = path.split('.');
  const scope = scopes.find((s) => s !== null && typeof s === 'object' && head in s);
  return rest.reduce((value, key) => value?.[key], scope?.[head]);
}

const truthy = (value) => (Array.isArray(value) ? value.length > 0 : Boolean(value));

export function renderNodes(nodes, scopes, filters) {
  let out = '';
  for (const node of nodes) {
    if (node.type === 'text') {
      out += node.text;
      continue;
    }
    const value = lookup(scopes, node.path);
    if (node.type === 'raw') out += value ?? '';
    else if (node.type === 'value') {
      if (node.filter && !filters[node.filter]) throw new Error(`Şablonda naməlum süzgəc: ${node.filter}`);
      out += escapeHtml(node.filter ? filters[node.filter](value) : value);
    } else if (node.type === 'each') {
      for (const item of value || []) out += renderNodes(node.body, [item, ...scopes], filters);
    } else if (node.type === 'if') {
      out += renderNodes(truthy(value) ? node.body : node.otherwise, scopes, filters);
    }
  }
  return out;
}

export function createTemplates(dir, filters = {}) {
  const cache = new Map();

  const load = (name) => {
    if (!cache.has(name)) cache.set(name, parse(readFileSync(join(dir, `${name}.html`), 'utf8')));
    return cache.get(name);
  };

  return {
    render: (name, data) => renderNodes(load(name), [data], filters),
    page(name, data) {
      return this.render('layout', { ...data, content: this.render(name, data) });
    },
  };
}
