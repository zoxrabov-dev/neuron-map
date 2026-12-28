// Brauzer kodunu Node-da yoxlamaq üçün kiçik sənəd modeli

const VOID = new Set(['meta', 'link', 'input', 'br', 'img', 'hr']);
const UNESCAPE = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const unescape = (text) => text.replace(/&(amp|lt|gt|quot|#39);/g, (c) => UNESCAPE[c]);
const dashed = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

class Text {
  constructor(text) {
    this.text = text;
  }

  get textContent() {
    return this.text;
  }
}

function parseSelector(selector) {
  return selector.trim().split(/\s+/).map((part) => {
    const tests = [];
    for (const m of part.matchAll(/([\w-]+)|\.([\w-]+)|#([\w-]+)|\[([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]/g)) {
      if (m[4]) tests.push((el) => (m[5] === undefined ? el.hasAttribute(m[4]) : el.getAttribute(m[4]) === m[5]));
      else if (m[3]) tests.push((el) => el.getAttribute('id') === m[3]);
      else if (m[2]) tests.push((el) => el.classList.contains(m[2]));
      else tests.push((el) => el.tagName === m[1].toUpperCase());
    }
    return (el) => tests.every((test) => test(el));
  });
}

function fits(el, steps) {
  if (!steps.at(-1)(el)) return false;
  let i = steps.length - 2;
  for (let up = el.parentNode; up && i >= 0; up = up.parentNode) {
    if (up instanceof Element && steps[i](up)) i -= 1;
  }
  return i < 0;
}

class ClassList {
  constructor(el) {
    this.el = el;
  }

  get names() {
    return (this.el.getAttribute('class') || '').split(/\s+/).filter(Boolean);
  }

  [Symbol.iterator]() {
    return this.names[Symbol.iterator]();
  }

  contains(name) {
    return this.names.includes(name);
  }

  add(name) {
    if (!this.contains(name)) this.el.setAttribute('class', [...this.names, name].join(' '));
  }

  remove(name) {
    this.el.setAttribute('class', this.names.filter((n) => n !== name).join(' '));
  }

  toggle(name, on = !this.contains(name)) {
    if (on) this.add(name);
    else this.remove(name);
    return on;
  }
}

class Element {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.attrs = new Map();
    this.childNodes = [];
    this.parentNode = null;
    this.handlers = {};
    this.classList = new ClassList(this);
    this.dataset = new Proxy({}, {
      get: (_, key) => this.getAttribute(`data-${dashed(String(key))}`) ?? undefined,
      set: (_, key, value) => {
        this.setAttribute(`data-${dashed(key)}`, value);
        return true;
      },
    });
  }

  getAttribute(name) {
    return this.attrs.has(name) ? this.attrs.get(name) : null;
  }

  setAttribute(name, value) {
    this.attrs.set(name, String(value));
  }

  hasAttribute(name) {
    return this.attrs.has(name);
  }

  removeAttribute(name) {
    this.attrs.delete(name);
  }

  get className() {
    return this.getAttribute('class') || '';
  }

  set className(value) {
    this.setAttribute('class', value);
  }

  get value() {
    if (this.tagName !== 'SELECT') return this.getAttribute('value') || '';
    if (this.picked !== undefined) return this.picked;
    const options = this.querySelectorAll('option');
    const chosen = options.find((o) => o.hasAttribute('selected')) || options[0];
    return chosen ? chosen.getAttribute('value') : '';
  }

  set value(value) {
    if (this.tagName === 'SELECT') this.picked = String(value);
    else this.setAttribute('value', value);
  }

  get textContent() {
    return this.childNodes.map((n) => n.textContent).join('');
  }

  set textContent(text) {
    this.childNodes = text === '' ? [] : [new Text(String(text))];
  }

  append(...nodes) {
    for (const node of nodes) {
      node.parentNode = this;
      this.childNodes.push(node);
    }
  }

  remove() {
    const list = this.parentNode.childNodes;
    list.splice(list.indexOf(this), 1);
    this.parentNode = null;
  }

  get descendants() {
    return this.childNodes.flatMap((n) => (n instanceof Element ? [n, ...n.descendants] : []));
  }

  querySelectorAll(selector) {
    const steps = parseSelector(selector);
    return this.descendants.filter((el) => fits(el, steps));
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }

  closest(selector) {
    const steps = parseSelector(selector);
    for (let el = this; el instanceof Element; el = el.parentNode) if (fits(el, steps)) return el;
    return null;
  }

  addEventListener(type, handler) {
    (this.handlers[type] ||= []).push(handler);
  }

  // Hadisəni yuxarı qaldırır, bütün işləyicilərin bitməsini gözləyir
  async fire(type) {
    const event = { type, target: this, prevented: false, preventDefault() { this.prevented = true; } };
    for (let el = this; el; el = el.parentNode) {
      for (const handler of el.handlers[type] || []) await handler(event);
    }
    return event;
  }
}

export function parseHtml(html) {
  const doc = new Element('#document');
  doc.createElement = (tag) => new Element(tag);
  let current = doc;
  const pattern = /<!--.*?-->|<!doctype[^>]*>|<\/([\w-]+)\s*>|<([\w-]+)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*\/?>|([^<]+)/gis;
  for (const [, closing, opening, attrs, text] of html.matchAll(pattern)) {
    if (text !== undefined) {
      const node = new Text(unescape(text));
      node.parentNode = current;
      current.childNodes.push(node);
    } else if (closing) {
      if (current.tagName !== closing.toUpperCase()) throw new Error(`HTML pozuqdur: </${closing}>, açıq olan ${current.tagName}`);
      current = current.parentNode;
    } else if (opening) {
      const el = new Element(opening);
      for (const [, name, value] of attrs.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) el.setAttribute(name, unescape(value || ''));
      current.append(el);
      if (!VOID.has(opening.toLowerCase())) current = el;
    }
  }
  if (current !== doc) throw new Error(`HTML pozuqdur: ${current.tagName} bağlanmayıb`);
  return doc;
}
