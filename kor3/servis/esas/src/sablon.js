// Kiçik şablon dili: {{ad}}, {{cem|pul}}, {{#siyahi}}…{{/siyahi}}, {{^bos}}…{{/bos}}
import { readFileSync } from 'node:fs';
import { qacir } from './ortaq/metn.js';
import { formatla } from './ortaq/pul.js';
import { goster } from './ortaq/tarix.js';

const SUZGECLER = {
  pul: (qepik) => formatla(qepik),
  tarix: (metn) => goster(metn),
  saat: (deqiqe) => `${Math.floor(deqiqe / 60)}:${String(deqiqe % 60).padStart(2, '0')}`,
};

const ISARE = /\{\{([#^/]?)([\w.]+)(?:\|(\w+))?\}\}/g;
const agaclar = new Map();

function parcala(metn) {
  const kok = { usaqlar: [] };
  const yigin = [kok];
  let son = 0;
  for (const m of metn.matchAll(ISARE)) {
    const [butov, nov, yol, suzgec] = m;
    const ust = yigin.at(-1);
    ust.usaqlar.push(metn.slice(son, m.index));
    son = m.index + butov.length;
    if (nov === '/') {
      if (yigin.pop().yol !== yol) throw new Error(`Şablonda artıq bağlanış: ${yol}`);
    } else if (nov) {
      const bolme = { nov, yol, usaqlar: [] };
      ust.usaqlar.push(bolme);
      yigin.push(bolme);
    } else {
      ust.usaqlar.push({ yol, suzgec });
    }
  }
  if (yigin.length > 1) throw new Error(`Şablonda bağlanmayan bölmə: ${yigin.at(-1).yol}`);
  kok.usaqlar.push(metn.slice(son));
  return kok.usaqlar;
}

// Ad əvvəl ən içdəki sətirdə, sonra onu əhatə edənlərdə axtarılır
function deyerTap(yol, qatlar) {
  const [bas, ...qalan] = yol.split('.');
  const qat = qatlar.findLast((q) => q !== null && typeof q === 'object' && bas in q);
  return qalan.reduce((o, ad) => o?.[ad], qat?.[bas]);
}

function yaz(usaqlar, qatlar) {
  let cixis = '';
  for (const usaq of usaqlar) {
    if (typeof usaq === 'string') {
      cixis += usaq;
      continue;
    }
    const deyer = deyerTap(usaq.yol, qatlar);
    const bos = Array.isArray(deyer) ? deyer.length === 0 : !deyer;
    if (usaq.nov === '^') {
      if (bos) cixis += yaz(usaq.usaqlar, qatlar);
    } else if (usaq.nov === '#') {
      if (bos) continue;
      for (const qat of Array.isArray(deyer) ? deyer : [deyer]) cixis += yaz(usaq.usaqlar, [...qatlar, qat]);
    } else if (deyer !== undefined && deyer !== null) {
      cixis += qacir(usaq.suzgec ? SUZGECLER[usaq.suzgec](deyer) : deyer);
    }
  }
  return cixis;
}

export function doldur(metn, melumat) {
  return yaz(parcala(metn), [melumat]);
}

export function sablonla(ad, melumat) {
  if (!agaclar.has(ad)) {
    agaclar.set(ad, parcala(readFileSync(new URL(`../sablon/${ad}.html`, import.meta.url), 'utf8')));
  }
  return yaz(agaclar.get(ad), [melumat]);
}
