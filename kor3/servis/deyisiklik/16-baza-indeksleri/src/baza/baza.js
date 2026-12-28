import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const SXEM = new URL('./sxem.sql', import.meta.url);

export class Baza {
  #db;
  #hazir = new Map();
  #derinlik = 0;

  constructor(yol = ':memory:') {
    this.#db = new DatabaseSync(yol);
    this.#db.exec('PRAGMA foreign_keys = ON');
    this.#db.exec('PRAGMA busy_timeout = 2000');
    this.#db.exec(readFileSync(SXEM, 'utf8'));
  }

  #sorgu(sql) {
    if (!this.#hazir.has(sql)) this.#hazir.set(sql, this.#db.prepare(sql));
    return this.#hazir.get(sql);
  }

  biri(sql, ...deyerler) {
    return this.#sorgu(sql).get(...deyerler);
  }

  hamisi(sql, ...deyerler) {
    return this.#sorgu(sql).all(...deyerler);
  }

  icra(sql, ...deyerler) {
    return Number(this.#sorgu(sql).run(...deyerler).changes);
  }

  elave(cedvel, setir) {
    const sutunlar = Object.keys(setir);
    const yerler = sutunlar.map(() => '?').join(', ');
    const netice = this.#sorgu(`INSERT INTO ${cedvel} (${sutunlar.join(', ')}) VALUES (${yerler})`)
      .run(...Object.values(setir));
    return Number(netice.lastInsertRowid);
  }

  // İç-içə çağırılanda yalnız ən üstdəki bağlayır
  emeliyyat(is) {
    if (this.#derinlik > 0) return is();
    this.#db.exec('BEGIN');
    this.#derinlik += 1;
    try {
      const netice = is();
      this.#db.exec('COMMIT');
      return netice;
    } catch (xeta) {
      this.#db.exec('ROLLBACK');
      throw xeta;
    } finally {
      this.#derinlik -= 1;
    }
  }

  bagla() {
    this.#db.close();
  }
}
