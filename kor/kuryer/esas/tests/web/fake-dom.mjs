// Testlər üçün kiçik DOM: element, seçici, hadisə, sadə HTML oxuma.
import { readFileSync } from "node:fs";

const VOID = new Set(["input", "meta", "link", "br", "img"]);
const dashed = (name) => name.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

class ClassList {
  constructor(node) { this.node = node; }
  get list() { return this.node.className.split(/\s+/).filter(Boolean); }
  contains(name) { return this.list.includes(name); }
  add(name) { if (!this.contains(name)) this.node.className = [...this.list, name].join(" "); }
  remove(name) { this.node.className = this.list.filter((n) => n !== name).join(" "); }
  toggle(name, on = !this.contains(name)) { on ? this.add(name) : this.remove(name); return on; }
}

class FakeText {
  constructor(text) { this.text = text; this.parentNode = null; }
  get textContent() { return this.text; }
}

export class FakeElement {
  constructor(doc, tag) {
    this.ownerDocument = doc;
    this.tagName = tag.toUpperCase();
    this.attributes = {};
    this.childNodes = [];
    this.parentNode = null;
    this.style = {};
    this.handlers = {};
    this.value = "";
    this.checked = false;
    this.classList = new ClassList(this);
    this.dataset = new Proxy({}, {
      get: (_, name) => this.attributes["data-" + dashed(String(name))],
      set: (_, name, value) => { this.attributes["data-" + dashed(name)] = String(value); return true; },
    });
  }

  get children() { return this.childNodes.filter((n) => n instanceof FakeElement); }
  get className() { return this.attributes.class ?? ""; }
  set className(value) { this.attributes.class = value; }
  get id() { return this.attributes.id ?? ""; }
  get textContent() { return this.childNodes.map((n) => n.textContent).join(""); }
  set textContent(text) { this.replaceChildren(String(text)); }
  set innerHTML(html) { this.replaceChildren(); parseInto(this, html); }

  setAttribute(name, value) { this.attributes[name] = value; if (name === "value") this.value = value; }
  getAttribute(name) { return this.attributes[name] ?? null; }

  append(...nodes) {
    for (const node of nodes) {
      if (node instanceof FakeFragment) { this.append(...node.childNodes); continue; }
      const child = typeof node === "object" ? node : new FakeText(String(node));
      child.parentNode = this;
      this.childNodes.push(child);
    }
  }
  appendChild(node) { this.append(node); return node; }
  replaceChildren(...nodes) {
    for (const child of this.childNodes) child.parentNode = null;
    this.childNodes = [];
    this.append(...nodes);
  }

  matches(selector) {
    const parts = selector.match(/^[a-z0-9]+|#[\w-]+|\.[\w-]+|\[[^\]]+\]/gi) ?? [];
    return parts.length > 0 && parts.every((part) => {
      if (part[0] === "#") return this.id === part.slice(1);
      if (part[0] === ".") return this.classList.contains(part.slice(1));
      if (part[0] === "[") {
        const [, name, , value] = part.match(/^\[([\w-]+)(="?([^"\]]*)"?)?\]$/);
        return name in this.attributes && (value === undefined || this.attributes[name] === value);
      }
      return this.tagName === part.toUpperCase();
    });
  }
  closest(selector) {
    let node = this;
    while (node instanceof FakeElement && !node.matches(selector)) node = node.parentNode;
    return node instanceof FakeElement ? node : null;
  }
  *walk() {
    for (const child of this.children) { yield child; yield* child.walk(); }
  }
  querySelectorAll(selector) {
    const steps = selector.trim().split(/\s+/);
    const last = steps.pop();
    return [...this.walk()].filter((node) => {
      if (!node.matches(last)) return false;
      let up = node;
      for (const step of [...steps].reverse()) {
        up = up.parentNode?.closest?.(step);
        if (!up) return false;
      }
      return true;
    });
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }

  get elements() {
    const named = {};
    for (const node of this.walk()) if (node.attributes.name) named[node.attributes.name] = node;
    return named;
  }
  reset() { for (const node of Object.values(this.elements)) { node.value = ""; node.checked = false; } }

  addEventListener(type, fn) { (this.handlers[type] ??= []).push(fn); }

  /** Hadisə yuxarı qalxır; bütün işləyicilər bitəndə tamamlanır */
  async fire(type, extra = {}) {
    const event = { type, target: this, preventDefault() {}, ...extra };
    const pending = [];
    for (let node = this; node; node = node.parentNode) {
      for (const fn of node.handlers?.[type] ?? []) pending.push(fn(event));
    }
    await Promise.all(pending);
  }
}

class FakeFragment extends FakeElement {
  constructor(doc) { super(doc, "fragment"); }
}

export class FakeDocument extends FakeElement {
  constructor() { super(null, "document"); this.ownerDocument = this; }
  createElement(tag) { return new FakeElement(this, tag); }
  createDocumentFragment() { return new FakeFragment(this); }
  getElementById(id) { return this.querySelector("#" + id); }
}

const unescape = (text) => text.replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, "&");

function parseInto(root, html) {
  let current = root;
  for (const [, comment, close, open, attrs, text] of html.matchAll(
    /(<!--[\s\S]*?-->|<![^>]*>)|<\/([\w]+)>|<([\w]+)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*\/?>|([^<]+)/g,
  )) {
    if (comment) continue;
    if (close) { current = current.parentNode ?? root; continue; }
    if (text !== undefined) { if (text.trim()) current.append(unescape(text)); continue; }
    const node = new FakeElement(root.ownerDocument, open);
    for (const [, name, , value] of attrs.matchAll(/([\w-]+)(="([^"]*)")?/g)) {
      node.setAttribute(name, unescape(value ?? ""));
    }
    current.append(node);
    if (!VOID.has(open.toLowerCase())) current = node;
  }
}

export function parseDocument(html) {
  const doc = new FakeDocument();
  parseInto(doc, html);
  return doc;
}

export const openPage = () =>
  parseDocument(readFileSync(new URL("../../web/index.html", import.meta.url), "utf8"));

export function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

/** Vaxtı gözləməyən taymer: run() yığılanları işlədir */
export function manualTimers() {
  let queue = [];
  return {
    setTimeout(fn) { queue.push(fn); return fn; },
    clearTimeout(fn) { queue = queue.filter((item) => item !== fn); },
    async run() { const now = queue; queue = []; await Promise.all(now.map((fn) => fn())); },
  };
}
