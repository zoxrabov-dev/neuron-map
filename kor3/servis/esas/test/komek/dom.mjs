// Testə çatan qədər DOM: HTML oxuma, sadə selektor, sinif, data-*, hadisə
import { readFileSync } from 'node:fs';
import { isle, marsrutlariQur } from '../../src/http/server.js';

const BAGLANMAYAN = new Set(['input', 'meta', 'link', 'br', 'hr', 'img', '!doctype']);
const deve = (ad) => ad.replace(/[A-Z]/g, (h) => `-${h.toLowerCase()}`);
const coz = (metn) => metn.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replaceAll('&amp;', '&');

class Duyun {
  constructor(teq, atributlar = {}) {
    this.teq = teq;
    this.atributlar = atributlar;
    this.usaqlar = [];
    this.ata = null;
    this.dinleyenler = [];
  }

  get tagName() { return this.teq.toUpperCase(); }
  get id() { return this.atributlar.id ?? ''; }
  get name() { return this.atributlar.name ?? ''; }
  get type() { return this.atributlar.type ?? 'text'; }

  get value() {
    if (this.yazilan !== undefined) return this.yazilan;
    if (this.teq === 'select') return this.querySelector('option')?.atributlar.value ?? '';
    return this.atributlar.value ?? '';
  }

  set value(v) { this.yazilan = String(v); }

  get textContent() { return this.usaqlar.map((u) => (typeof u === 'string' ? u : u.textContent)).join(''); }
  set textContent(v) { this.usaqlar = [String(v)]; }

  set innerHTML(html) {
    this.usaqlar = [];
    oxu(html, this);
  }

  get dataset() {
    return new Proxy(this.atributlar, { get: (a, ad) => a[`data-${deve(ad)}`] });
  }

  get classList() {
    const sinifler = () => (this.atributlar.class ?? '').split(/\s+/).filter(Boolean);
    const yaz = (s) => { this.atributlar.class = s.join(' '); };
    return {
      contains: (ad) => sinifler().includes(ad),
      add: (ad) => yaz([...new Set([...sinifler(), ad])]),
      remove: (ad) => yaz(sinifler().filter((s) => s !== ad)),
      toggle(ad, hal = !this.contains(ad)) { this[hal ? 'add' : 'remove'](ad); return hal; },
    };
  }

  matches(selektor) {
    return selektor.split(',').some((s) => {
      const hisseler = s.trim().split(/\s+/);
      if (!sadeUygun(this, hisseler.pop())) return false;
      let ust = this.ata;
      while (hisseler.length && ust) {
        if (sadeUygun(ust, hisseler.at(-1))) hisseler.pop();
        ust = ust.ata;
      }
      return hisseler.length === 0;
    });
  }

  closest(selektor) {
    let d = this;
    while (d && !d.matches(selektor)) d = d.ata;
    return d ?? null;
  }

  querySelectorAll(selektor) {
    return this.usaqlar.flatMap((u) => (typeof u === 'string' ? [] : [...(u.matches(selektor) ? [u] : []), ...u.querySelectorAll(selektor)]));
  }

  querySelector(selektor) { return this.querySelectorAll(selektor)[0] ?? null; }
  addEventListener(nov, fn) { this.dinleyenler.push({ nov, fn }); }

  dispatchEvent({ type }) {
    const hadise = { type, target: this, preventDefault() {} };
    for (let d = this; d; d = d.ata) for (const { nov, fn } of d.dinleyenler) if (nov === type) fn(hadise);
    return true;
  }

  click() { this.dispatchEvent({ type: 'click' }); }
}

class Sened extends Duyun {
  getElementById(id) { return this.querySelector(`#${id}`); }
  get title() { return this.querySelector('title').textContent; }
  set title(v) { this.querySelector('title').textContent = v; }
}

function sadeUygun(d, selektor) {
  if (d instanceof Sened) return false;
  for (const [hisse] of selektor.matchAll(/\[[^\]]+\]|[#.]?[\w-]+/g)) {
    if (hisse[0] === '#' && d.id !== hisse.slice(1)) return false;
    if (hisse[0] === '.' && !d.classList.contains(hisse.slice(1))) return false;
    if (hisse[0] === '[') {
      const [, ad, deyer] = /^\[([\w-]+)(?:="?([^"\]]*)"?)?\]$/.exec(hisse);
      if (!(ad in d.atributlar) || (deyer !== undefined && d.atributlar[ad] !== deyer)) return false;
    }
    if (/^\w/.test(hisse) && d.teq !== hisse) return false;
  }
  return true;
}

function oxu(html, kok) {
  let indiki = kok;
  const isare = /<script[^>]*>[\s\S]*?<\/script>|<(\/?)([a-z!][\w-]*)([^>]*)>|([^<]+)/gi;
  for (const [, baglanis, teq, atributlar, metn] of html.matchAll(isare)) {
    if (metn !== undefined) indiki.usaqlar.push(coz(metn));
    else if (!teq) continue;
    else if (baglanis) indiki = indiki.ata;
    else {
      const d = new Duyun(teq.toLowerCase(), Object.fromEntries(
        [...atributlar.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map(([, ad, deyer = '']) => [ad, coz(deyer)])));
      d.ata = indiki;
      indiki.usaqlar.push(d);
      if (!BAGLANMAYAN.has(d.teq)) indiki = d;
    }
  }
}

const publicOxu = (ad) => readFileSync(new URL(`../../public/${ad}`, import.meta.url), 'utf8');

export function sehifeAc() {
  const document = new Sened('sened');
  oxu(publicOxu('index.html'), document);
  const gizleden = [...publicOxu('stil.css').matchAll(/([^{}]+)\{([^}]*)\}/g)]
    .filter(([, , qayda]) => /display:\s*none/.test(qayda))
    .map(([, selektor]) => selektor.trim());
  const gorunur = (d) => {
    for (let x = d; x; x = x.ata) if (gizleden.some((s) => x.matches(s))) return false;
    return true;
  };
  return { document, gorunur };
}

// Brauzerin fetch-i yerinə: sorğu birbaşa serverin marşrutlarına gedir
export function saxtaFetch(app) {
  const marsrutlar = marsrutlariQur(app);
  return async (yol, { method, body }) => {
    const cavab = await isle(marsrutlar, { usul: method, yol, govde: body && JSON.parse(body) });
    return { ok: cavab.status < 400, status: cavab.status, json: async () => JSON.parse(cavab.metn) };
  };
}
