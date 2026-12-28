'use strict';

// index.html-i və skriptlərini brauzersiz açan kiçik səhifə; sorğular birbaşa kassanın özünə gedir

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { dispatch } = require('../../server/http/server');

const PUBLIC = path.join(__dirname, '..', '..', 'public');
const VOID = new Set(['meta', 'link', 'input', 'br', 'hr', 'img']);

class ClassList {
  constructor(el) { this.el = el; }
  list() { return this.el.className.split(/\s+/).filter(Boolean); }
  contains(name) { return this.list().includes(name); }
  add(name) { if (!this.contains(name)) this.el.className = this.list().concat(name).join(' '); }
  remove(name) { this.el.className = this.list().filter(c => c !== name).join(' '); }
  toggle(name, on) {
    const want = on === undefined ? !this.contains(name) : on;
    if (want) this.add(name); else this.remove(name);
    return want;
  }
}

class Target {
  constructor() { this.listeners = {}; }
  addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); }
  dispatchEvent(event) {
    event.target = event.target || this;
    event.preventDefault = event.preventDefault || (() => {});
    (this.listeners[event.type] || []).slice().forEach(fn => fn.call(this, event));
    if (this.parentNode) this.parentNode.dispatchEvent(event);
  }
}

class Element extends Target {
  constructor(tag, page) {
    super();
    this.tagName = tag.toUpperCase();
    this.page = page;
    this.attributes = {};
    this.childNodes = [];
    this.parentNode = null;
    this.disabled = false;
    this.classList = new ClassList(this);
  }
  getAttribute(name) { return name in this.attributes ? this.attributes[name] : null; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  get id() { return this.getAttribute('id') || ''; }
  set id(value) { this.setAttribute('id', value); }
  get className() { return this.getAttribute('class') || ''; }
  set className(value) { this.setAttribute('class', value); }
  get children() { return this.childNodes.filter(n => n instanceof Element); }
  appendChild(node) {
    this.childNodes.push(node);
    node.parentNode = this;
    return node;
  }
  get textContent() {
    return this.childNodes.map(n => (n instanceof Element ? n.textContent : n.text)).join('');
  }
  set textContent(value) {
    this.childNodes = [{ text: value === null || value === undefined ? '' : String(value) }];
  }
  set innerHTML(html) {
    this.childNodes = [];
    parseInto(this, html, this.page);
  }
  get value() {
    if (this.tagName === 'SELECT') {
      const options = this.children;
      const chosen = options.find(o => o.value === this.typed) || options[0];
      return chosen ? chosen.value : '';
    }
    if (this.typed !== undefined) return this.typed;
    const given = this.getAttribute('value');
    if (given !== null) return given;
    return this.tagName === 'OPTION' ? this.textContent : '';
  }
  set value(value) { this.typed = String(value); }
  focus() { this.page.document.activeElement = this; }
  click() { if (!this.disabled) this.dispatchEvent({ type: 'click' }); }
}

function parseInto(root, html, page) {
  let at = root;
  const token = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(\/?)([a-z0-9]+)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*\/?>|([^<]+)/gi;
  for (let m = token.exec(html); m; m = token.exec(html)) {
    if (m[4] !== undefined) {
      at.childNodes.push({ text: m[4] });
    } else if (m[2] && m[1]) {
      at = at.parentNode || root;
    } else if (m[2]) {
      const el = new Element(m[2], page);
      m[3].replace(/([\w-]+)(?:="([^"]*)")?/g, (all, name, value) => el.setAttribute(name, value || ''));
      at.appendChild(el);
      if (!VOID.has(m[2].toLowerCase())) at = el;
    }
  }
}

function walk(el, fn) {
  el.children.forEach(child => {
    fn(child);
    walk(child, fn);
  });
}

function matchOne(el, simple) {
  return (simple.match(/[.#]?[\w-]+|\*|:[\w-]+/g) || []).every(part => {
    if (part === '*') return true;
    if (part[0] === '.') return el.classList.contains(part.slice(1));
    if (part[0] === '#') return el.id === part.slice(1);
    if (part[0] === ':') return part === ':disabled' && el.disabled;
    return el.tagName === part.toUpperCase();
  });
}

function matchSelector(el, selector) {
  const parts = selector.split(/\s+/);
  if (!matchOne(el, parts.pop())) return false;
  let up = el.parentNode;
  while (parts.length) {
    while (up instanceof Element && !matchOne(up, parts[parts.length - 1])) up = up.parentNode;
    if (!(up instanceof Element)) return false;
    parts.pop();
    up = up.parentNode;
  }
  return true;
}

// Ekran üçün display qaydaları, yazıldığı sıra ilə
function displayRules(css) {
  const rules = [];
  css.replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
    .replace(/([^{}]+)\{([^{}]*)\}/g, (all, selectors, body) => {
      const m = /(?:^|[;\s])display\s*:\s*([\w-]+)/.exec(body);
      if (m) selectors.split(',').forEach(s => rules.push({ selector: s.trim(), display: m[1] }));
    });
  return rules;
}

class Page {
  constructor(shop) {
    this.shop = shop;
    this.time = 1000000;
    this.pending = 0;
    this.answers = [];
    this.document = new Target();
    this.document.activeElement = null;
    this.document.createElement = tag => new Element(tag, this);
    this.document.getElementById = id => this.find(el => el.id === id);
    this.root = new Element('html', this);
    parseInto(this.root, fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8'), this);
    this.root.parentNode = this.document;
    this.rules = displayRules(this.linked('LINK', 'href').join('\n'));
    this.runScripts();
  }

  find(test) {
    let found = null;
    walk(this.root, el => { if (!found && test(el)) found = el; });
    return found;
  }

  // Səhifədə göstərilən faylların mətni
  linked(tag, attribute) {
    const out = [];
    walk(this.root, el => {
      const file = el.tagName === tag && el.getAttribute(attribute);
      if (file) out.push(fs.readFileSync(path.join(PUBLIC, file), 'utf8'));
    });
    return out;
  }

  runScripts() {
    const page = this;
    const win = {
      document: this.document,
      console,
      setTimeout: () => 0,
      clearTimeout: () => {},
      prompt: () => page.answers.shift() || null,
      XMLHttpRequest: class {
        constructor() { this.headers = {}; }
        open(method, url) { this.method = method; this.url = url; }
        setRequestHeader(name, value) { this.headers[name.toLowerCase()] = value; }
        send(body) {
          page.pending += 1;
          dispatch(page.shop.app, { method: this.method, url: this.url, headers: this.headers, body }, out => {
            page.pending -= 1;
            this.status = out.status;
            this.responseText = out.body;
            this.onload();
          });
        }
      }
    };
    win.window = win;
    vm.createContext(win);
    win.Date = class extends Date {
      static now() { return page.time; }
    };
    this.linked('SCRIPT', 'src').forEach(code => vm.runInContext(code, win));
  }

  async settle() {
    for (let i = 0; i < 500; i++) {
      await new Promise(resolve => setImmediate(resolve));
      if (!this.pending) return;
    }
    throw new Error('Sorğu bitmədi');
  }

  el(id) {
    const el = this.document.getElementById(id);
    if (!el) throw new Error('Səhifədə yoxdur: ' + id);
    return el;
  }

  text(id) { return this.el(id).textContent.trim(); }

  // Düyməni üstündəki yazısı ilə basır
  async press(label) {
    const button = this.find(el => el.tagName === 'BUTTON' && el.textContent.trim() === label && this.shown(el));
    if (!button) throw new Error('Ekranda belə düymə yoxdur: ' + label);
    button.click();
    await this.settle();
  }

  async key(name) {
    this.time += 500;
    this.document.dispatchEvent({ type: 'keydown', key: name });
    await this.settle();
  }

  // Skaner: düymələr arası 5 ms, sonda Enter
  async scan(code, gap = 5) {
    this.time += 500;
    code.split('').concat('Enter').forEach(key => {
      this.time += gap;
      this.document.dispatchEvent({ type: 'keydown', key });
    });
    await this.settle();
  }

  type(id, value) {
    this.el(id).value = value;
    this.el(id).dispatchEvent({ type: 'input' });
  }

  choose(id, label) {
    const option = this.el(id).children.find(o => o.textContent.trim() === label);
    if (!option) throw new Error('Siyahıda yoxdur: ' + label);
    this.el(id).value = option.value;
  }

  // window.prompt-a veriləcək cavab
  answer(value) { this.answers.push(value); }

  shown(el) {
    for (let up = el; up instanceof Element; up = up.parentNode) {
      const last = this.rules.filter(r => matchSelector(up, r.selector)).pop();
      if (last && last.display === 'none') return false;
    }
    return true;
  }

  visible(id) { return this.shown(this.el(id)); }

  rows(id) { return this.el(id).children.map(tr => tr.children.map(td => td.textContent)); }

  async login(name, pin) {
    this.choose('login-name', name);
    this.type('login-pin', pin);
    await this.press('Daxil ol');
  }
}

async function openPage(shop) {
  const page = new Page(shop);
  await page.settle();
  return page;
}

module.exports = { openPage };
