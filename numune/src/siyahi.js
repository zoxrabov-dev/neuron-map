import { fasile } from './vaxt.js';

export function createSiyahi({ hadise, ayar }) {
  const setirler = [];

  function cem() {
    const hamisi = setirler.reduce((c, s) => c + s.deqiqe * s.say, 0);
    return hamisi >= ayar.fasileHeddi ? fasile(hamisi, ayar.fasileFaizi) : hamisi;
  }

  function elave(ad, deqiqe, say = 1) {
    setirler.push({ ad, deqiqe, say });
    hadise.xeber('siyahi.deyisdi', { cem: cem(), say: setirler.length });
  }

  function bagla(kim) {
    const plan = { kim, cem: cem(), setirler: [...setirler] };
    setirler.length = 0;
    hadise.xeber('plan.hazir', plan);
    return plan;
  }

  return { elave, cem, bagla, setirler };
}
