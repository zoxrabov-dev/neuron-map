import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Row } from '../core/types.ts';
import { emptyData, migrate, type StoreData } from './schema.ts';

export type Where = Record<string, unknown> | ((row: any) => boolean);

function test(row: Row, where?: Where): boolean {
  if (!where) return true;
  if (typeof where === 'function') return where(row);
  return Object.entries(where).every(([field, value]) => row[field] === value);
}

// Sadə JSON bazası: hər cədvəl bir siyahıdır. file = null olanda yalnız yaddaşda qalır.
export class JsonStore {
  #file: string | null;
  #data: StoreData;
  #dirty = false;

  constructor(file: string | null) {
    this.#file = file;
    this.#data = file && existsSync(file)
      ? migrate(JSON.parse(readFileSync(file, 'utf8')))
      : emptyData();
  }

  #table(name: string): Row[] {
    const table = this.#data.tables[name];
    if (!table) throw new Error(`cədvəl yoxdur: ${name}`);
    return table;
  }

  nextSeq(name: string): number {
    this.#data.seq[name] = (this.#data.seq[name] ?? 0) + 1;
    this.#dirty = true;
    return this.#data.seq[name];
  }

  insert<T extends Row>(name: string, row: T): T {
    const table = this.#table(name);
    if (table.some((r) => r.id === row.id)) throw new Error(`təkrar id: ${name}/${row.id}`);
    table.push(structuredClone(row));
    this.#dirty = true;
    return row;
  }

  get<T extends Row>(name: string, id: string): T | null {
    const row = this.#table(name).find((r) => r.id === id);
    return row ? (structuredClone(row) as T) : null;
  }

  find<T extends Row>(name: string, where?: Where): T[] {
    return this.#table(name)
      .filter((row) => test(row, where))
      .map((row) => structuredClone(row) as T);
  }

  count(name: string, where?: Where): number {
    return this.#table(name).filter((row) => test(row, where)).length;
  }

  update<T extends Row>(name: string, id: string, patch: Partial<T>): T | null {
    const row = this.#table(name).find((r) => r.id === id);
    if (!row) return null;
    Object.assign(row, structuredClone(patch));
    this.#dirty = true;
    return structuredClone(row) as T;
  }

  upsert<T extends Row>(name: string, row: T): T {
    return this.update<T>(name, row.id, row) ?? this.insert(name, row);
  }

  remove(name: string, id: string): boolean {
    const table = this.#table(name);
    const index = table.findIndex((r) => r.id === id);
    if (index < 0) return false;
    table.splice(index, 1);
    this.#dirty = true;
    return true;
  }

  clear(name: string, where?: Where): number {
    const table = this.#table(name);
    const keep = table.filter((row) => !test(row, where));
    const removed = table.length - keep.length;
    this.#data.tables[name] = keep;
    if (removed) this.#dirty = true;
    return removed;
  }

  flush(): boolean {
    if (!this.#file || !this.#dirty) return false;
    mkdirSync(dirname(this.#file), { recursive: true });
    // yazı yarımçıq qalsa, köhnə fayl salamat olsun
    const draft = `${this.#file}.yeni`;
    writeFileSync(draft, JSON.stringify(this.#data) + '\n');
    renameSync(draft, this.#file);
    this.#dirty = false;
    return true;
  }

  // Günün nüsxəsi: <qovluq>/bot-2026-01-31.json, köhnələrdən yalnız son `keep` qalır
  snapshot(dir: string, day: string, keep = 7): string {
    mkdirSync(dir, { recursive: true });
    const file = join(dir, `bot-${day}.json`);
    writeFileSync(file, JSON.stringify(this.#data));
    const old = readdirSync(dir).filter((f) => f.startsWith('bot-')).sort().slice(0, -keep);
    for (const name of old) rmSync(join(dir, name));
    return file;
  }
}
