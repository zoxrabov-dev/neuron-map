import { readFileSync } from 'node:fs';

export const DILLER = ['az', 'ru'];
const lugetler = new Map();

function luget(dil) {
  if (!lugetler.has(dil)) {
    const yer = new URL(`../metn/${dil}.json`, import.meta.url);
    lugetler.set(dil, JSON.parse(readFileSync(yer, 'utf8')));
  }
  return lugetler.get(dil);
}

export function t(dil, acar, deyerler = {}) {
  const secilen = DILLER.includes(dil) ? dil : DILLER[0];
  const metn = luget(secilen)[acar] ?? luget(DILLER[0])[acar];
  if (metn === undefined) return acar;
  return metn.replace(/\{(\w+)\}/g, (butov, ad) => (ad in deyerler ? String(deyerler[ad]) : butov));
}
