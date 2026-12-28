import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

// Yarımçıq fayl qalmasın: əvvəl yanına yazılır, sonra adı dəyişir
export function metnYaz(yol, metn) {
  mkdirSync(dirname(yol), { recursive: true });
  const muveqqeti = `${yol}.yeni`;
  writeFileSync(muveqqeti, metn);
  renameSync(muveqqeti, yol);
}

export function jsonOxu(yol, ilkin) {
  if (!existsSync(yol)) return ilkin;
  return JSON.parse(readFileSync(yol, 'utf8'));
}

export function jsonYaz(yol, deyer) {
  metnYaz(yol, `${JSON.stringify(deyer, null, 2)}\n`);
}

export function siyahi(qovluq, naxis) {
  if (!existsSync(qovluq)) return [];
  return readdirSync(qovluq).filter((ad) => naxis.test(ad)).sort();
}
