import { readFileSync } from 'node:fs';
import { DILLER, t } from '../dil.js';
import { sade } from '../ortaq/metn.js';
import { ServisXetasi } from '../ortaq/xeta.js';
import { aletCagir } from './qeydiyyat.js';
import './emrler.js';

const YER = new URL('../../metn/sesli.json', import.meta.url);

// 'anbarda * varmı' → /^anbarda\s*(.+?)\s*varmi$/
function naxisQur(ifade) {
  const hisseler = sade(ifade).split('*').map((h) => h.trim());
  return new RegExp(`^${hisseler.join('\\s*(.+?)\\s*')}$`);
}

const naxislar = JSON.parse(readFileSync(YER, 'utf8')).flatMap(({ ifade, ...emr }) =>
  ifade.map((i) => ({ ...emr, naxis: naxisQur(i) })));

export function anla(metn, dil) {
  const deyilen = sade(metn).replace(/[.,!?]+/g, '').trim();
  for (const n of naxislar) {
    if (n.dil !== dil) continue;
    const uygun = n.naxis.exec(deyilen);
    if (uygun) return { alet: n.alet, arg: n.sahe ? { [n.sahe]: uygun[1] } : {} };
  }
  return null;
}

// Əmr deyilən dildə cavablanır; dil seçilməyibsə, hərfə görə tanınır
export async function sesliIcra(metn, kontekst) {
  const dil = DILLER.includes(kontekst.dil) ? kontekst.dil : /[а-яё]/i.test(metn) ? 'ru' : 'az';
  const emr = anla(metn, dil);
  if (!emr) return { metn: t(dil, 'sesli.anlamadim'), alet: null };
  try {
    return { metn: await aletCagir(emr.alet, emr.arg, { ...kontekst, dil }), alet: emr.alet };
  } catch (xeta) {
    if (!(xeta instanceof ServisXetasi)) throw xeta;
    return { metn: t(dil, `xeta.${xeta.kod}`, xeta.melumat), alet: emr.alet, xeta: xeta.kod };
  }
}
