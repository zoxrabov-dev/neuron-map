import { readFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { KOK } from '../ortaq/ayar.ts';

export type Baza = DatabaseSync;

export function bazaAc(yol: string, otaqlar: { nomre: string; nov: string; mertebe: number }[]): Baza {
  const baza = new DatabaseSync(yol);
  if (yol !== ':memory:') baza.exec('PRAGMA journal_mode = WAL');
  baza.exec(readFileSync(path.join(KOK, 'baza', 'sxem.sql'), 'utf8'));

  const elave = baza.prepare('INSERT OR IGNORE INTO otaq (nomre, nov, mertebe) VALUES (?, ?, ?)');
  for (const otaq of otaqlar) elave.run(otaq.nomre, otaq.nov, otaq.mertebe);
  return baza;
}

// Ya hamısı yazılır, ya heç biri. İçəridə təzə əməliyyat açılmır, xaricdəkinə qoşulur.
export function emeliyyat<T>(baza: Baza, is: () => T): T {
  if (baza.isTransaction) return is();
  baza.exec('BEGIN IMMEDIATE');
  try {
    const netice = is();
    baza.exec('COMMIT');
    return netice;
  } catch (xeta) {
    baza.exec('ROLLBACK');
    throw xeta;
  }
}
