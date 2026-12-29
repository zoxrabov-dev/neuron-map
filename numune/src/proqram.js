// Hamısını bir yerə yığan yer.
import fs from 'node:fs';
import { createHadise } from './hadise.js';
import { createSiyahi } from './siyahi.js';
import { qurBildiris } from './bildiris.js';
import { vereqYaz } from './vereq.js';
import { hesabatYaz } from './hesabat.js';

export function createProqram({ gonder }) {
  const ayar = JSON.parse(fs.readFileSync(new URL('../ayar/proqram.json', import.meta.url), 'utf8'));
  const hadise = createHadise();
  const planlar = [];
  hadise.dinle('plan.hazir', (p) => planlar.push(p));
  qurBildiris({ hadise, gonder });
  return {
    hadise,
    siyahi: createSiyahi({ hadise, ayar }),
    vereq: () => vereqYaz(planlar.at(-1)),
    hesabat: () => hesabatYaz(planlar),
  };
}
