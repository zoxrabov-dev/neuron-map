import { toCamel, toSnake } from '../util/text.js';

export function fromRow(row) {
  if (!row) return null;
  return Object.fromEntries(Object.entries(row).map(([key, value]) => [toCamel(key), value]));
}

const toDb = (value) => {
  if (typeof value === 'boolean') return value ? 1 : 0;
  return value ?? null;
};

export class Repo {
  #statements = new Map();

  constructor(db, table) {
    this.db = db;
    this.table = table;
  }

  // Eyni sorğu mətni bir dəfə hazırlanır
  prepare(sql) {
    let statement = this.#statements.get(sql);
    if (!statement) {
      statement = this.db.prepare(sql);
      this.#statements.set(sql, statement);
    }
    return statement;
  }

  query(sql, ...params) {
    return this.prepare(sql).all(...params).map(fromRow);
  }

  one(sql, ...params) {
    return fromRow(this.prepare(sql).get(...params));
  }

  run(sql, ...params) {
    return this.prepare(sql).run(...params);
  }

  get(id) {
    return this.one(`SELECT * FROM ${this.table} WHERE id = ?`, id);
  }

  insert(data) {
    const keys = Object.keys(data);
    const columns = keys.map(toSnake).join(', ');
    const marks = keys.map(() => '?').join(', ');
    const result = this.run(
      `INSERT INTO ${this.table} (${columns}) VALUES (${marks})`,
      ...keys.map((key) => toDb(data[key])),
    );
    return this.get(Number(result.lastInsertRowid));
  }

  update(id, changes) {
    const keys = Object.keys(changes);
    if (keys.length) {
      const sets = keys.map((key) => `${toSnake(key)} = ?`).join(', ');
      this.run(`UPDATE ${this.table} SET ${sets} WHERE id = ?`, ...keys.map((key) => toDb(changes[key])), id);
    }
    return this.get(id);
  }

  where(filter) {
    const keys = Object.keys(filter);
    const test = keys.map((key) => `${toSnake(key)} = ?`).join(' AND ');
    return this.query(`SELECT * FROM ${this.table} WHERE ${test} ORDER BY id`, ...keys.map((key) => toDb(filter[key])));
  }

  first(filter) {
    return this.where(filter)[0] ?? null;
  }

  all(orderBy = 'id') {
    return this.query(`SELECT * FROM ${this.table} ORDER BY ${toSnake(orderBy)}`);
  }

  count() {
    return this.one(`SELECT COUNT(*) AS total FROM ${this.table}`).total;
  }
}
