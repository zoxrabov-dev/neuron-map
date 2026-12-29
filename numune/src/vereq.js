import fs from 'node:fs';
import { vaxt } from './vaxt.js';

const sablon = fs.readFileSync(new URL('../sablon/vereq.html', import.meta.url), 'utf8');

export function vereqYaz(plan) {
  const yer = { kim: plan.kim, cem: vaxt(plan.cem), say: String(plan.setirler.length) };
  return sablon.replace(/{{(\w+)}}/g, (_, ad) => yer[ad] ?? '');
}
