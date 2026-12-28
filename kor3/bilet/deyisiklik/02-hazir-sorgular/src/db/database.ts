import { DatabaseSync } from 'node:sqlite';
import type { StatementSync } from 'node:sqlite';
import { camelKeys, snakeKey } from '../lib/util.ts';

const MIGRATIONS = [
  `CREATE TABLE events (
     id TEXT PRIMARY KEY,
     title TEXT NOT NULL,
     hall TEXT NOT NULL,
     starts_at TEXT NOT NULL,
     base_cents INTEGER NOT NULL,
     status TEXT NOT NULL DEFAULT 'on_sale',
     created_at TEXT NOT NULL
   );
   CREATE TABLE zones (
     event_id TEXT NOT NULL,
     name TEXT NOT NULL,
     price_cents INTEGER NOT NULL,
     PRIMARY KEY (event_id, name)
   );
   CREATE TABLE seats (
     event_id TEXT NOT NULL,
     label TEXT NOT NULL,
     row_name TEXT NOT NULL,
     seat_no INTEGER NOT NULL,
     zone TEXT NOT NULL,
     status TEXT NOT NULL DEFAULT 'free',
     cart_id TEXT,
     held_until TEXT,
     PRIMARY KEY (event_id, label)
   );
   CREATE TABLE carts (
     id TEXT PRIMARY KEY,
     event_id TEXT NOT NULL,
     promo TEXT,
     expires_at TEXT NOT NULL,
     created_at TEXT NOT NULL
   );`,
  `CREATE TABLE orders (
     id TEXT PRIMARY KEY,
     event_id TEXT NOT NULL,
     buyer_name TEXT NOT NULL,
     buyer_email TEXT NOT NULL,
     locale TEXT NOT NULL,
     status TEXT NOT NULL,
     subtotal_cents INTEGER NOT NULL,
     discount_cents INTEGER NOT NULL,
     fee_cents INTEGER NOT NULL,
     total_cents INTEGER NOT NULL,
     payment_id TEXT,
     created_at TEXT NOT NULL,
     paid_at TEXT,
     refunded_at TEXT,
     refunded_cents INTEGER NOT NULL DEFAULT 0
   );
   CREATE TABLE order_items (
     order_id TEXT NOT NULL,
     label TEXT NOT NULL,
     zone TEXT NOT NULL,
     price_cents INTEGER NOT NULL
   );
   CREATE TABLE tickets (
     code TEXT PRIMARY KEY,
     order_id TEXT NOT NULL,
     event_id TEXT NOT NULL,
     label TEXT NOT NULL,
     status TEXT NOT NULL DEFAULT 'valid',
     issued_at TEXT NOT NULL,
     checked_at TEXT,
     gate TEXT
   );`,
  `CREATE TABLE jobs (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     name TEXT NOT NULL,
     payload TEXT NOT NULL,
     status TEXT NOT NULL DEFAULT 'waiting',
     attempts INTEGER NOT NULL DEFAULT 0,
     run_at TEXT NOT NULL,
     finished_at TEXT,
     last_error TEXT
   );
   CREATE TABLE deliveries (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     url TEXT NOT NULL,
     event TEXT NOT NULL,
     http_status INTEGER NOT NULL,
     at TEXT NOT NULL
   );
   CREATE INDEX seats_by_cart ON seats (cart_id);
   CREATE INDEX jobs_by_time ON jobs (status, run_at);`,
];

export class Database {
  #raw: DatabaseSync;
  #statements = new Map<string, StatementSync>();
  #inTransaction = false;

  constructor(file = ':memory:') {
    this.#raw = new DatabaseSync(file);
    this.migrate();
  }

  migrate(): number {
    const { user_version: version } = this.#raw.prepare('PRAGMA user_version').get() as { user_version: number };
    for (let next = version; next < MIGRATIONS.length; next += 1) {
      this.#raw.exec(MIGRATIONS[next]);
      this.#raw.exec(`PRAGMA user_version = ${next + 1}`);
    }
    return MIGRATIONS.length;
  }

  all<T = any>(sql: string, ...params: any[]): T[] {
    return this.prepared(sql).all(...params).map((row) => camelKeys<T>(row));
  }

  one<T = any>(sql: string, ...params: any[]): T | undefined {
    const row = this.prepared(sql).get(...params);
    return row ? camelKeys<T>(row) : undefined;
  }

  run(sql: string, ...params: any[]): number {
    return Number(this.prepared(sql).run(...params).changes);
  }

  // Obyektin sahələri eyni adlı sütunlara yazılır (startsAt → starts_at).
  insert(table: string, record: Record<string, any>): number {
    const keys = Object.keys(record);
    const columns = keys.map(snakeKey).join(', ');
    const marks = keys.map(() => '?').join(', ');
    const statement = this.prepared(`INSERT INTO ${table} (${columns}) VALUES (${marks})`);
    return Number(statement.run(...keys.map((key) => record[key])).lastInsertRowid);
  }

  update(table: string, id: string | number, changes: Record<string, any>): number {
    const keys = Object.keys(changes);
    const assignments = keys.map((key) => `${snakeKey(key)} = ?`).join(', ');
    return this.run(`UPDATE ${table} SET ${assignments} WHERE id = ?`, ...keys.map((key) => changes[key]), id);
  }

  transaction<T>(work: () => T): T {
    if (this.#inTransaction) return work();
    this.#raw.exec('BEGIN');
    this.#inTransaction = true;
    try {
      const result = work();
      this.#raw.exec('COMMIT');
      return result;
    } catch (error) {
      this.#raw.exec('ROLLBACK');
      throw error;
    } finally {
      this.#inTransaction = false;
    }
  }

  // Eyni sorğu bir dəfə hazırlanır.
  private prepared(sql: string): StatementSync {
    let statement = this.#statements.get(sql);
    if (!statement) {
      statement = this.#raw.prepare(sql);
      this.#statements.set(sql, statement);
    }
    return statement;
  }

  close(): void {
    this.#raw.close();
  }
}
