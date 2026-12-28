// Səsli əmrin və API-nin çağırdığı alətlər adla burada saxlanır
import { tapilmadi, yanlis } from '../ortaq/xeta.js';

const aletler = new Map();

export function aletQeyd(ad, { izah, parametrler = [], icra }) {
  if (aletler.has(ad)) throw new Error(`Alət təkrar qeyd olunub: ${ad}`);
  aletler.set(ad, { ad, izah, parametrler, icra });
}

export async function aletCagir(ad, arg, kontekst) {
  const alet = aletler.get(ad);
  if (!alet) throw tapilmadi('alet', ad);
  const catmayan = alet.parametrler.find((p) => arg[p] === undefined || arg[p] === '');
  if (catmayan) throw yanlis(catmayan);
  return alet.icra(arg, kontekst);
}

export function aletSiyahisi() {
  return [...aletler.values()].map(({ ad, izah, parametrler }) => ({ ad, izah, parametrler }));
}
