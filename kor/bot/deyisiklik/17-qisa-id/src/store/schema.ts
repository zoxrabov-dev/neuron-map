import type { Row } from '../core/types.ts';
import type { JsonStore } from './json-store.ts';

export const VERSION = 3;

export const TABLES = ['sessions', 'notes', 'reminders', 'expenses', 'counters', 'usage'] as const;

const PREFIX: Record<string, string> = {
  notes: 'n',
  reminders: 'r',
  expenses: 'x',
  usage: 'u',
};

export interface StoreData {
  version: number;
  seq: Record<string, number>;
  tables: Record<string, Row[]>;
}

export function emptyData(): StoreData {
  const tables: Record<string, Row[]> = {};
  for (const name of TABLES) tables[name] = [];
  return { version: VERSION, seq: {}, tables };
}

// 36-lıq say sistemi: böyük bazada da id qısa qalır (n_2s)
export function nextId(store: JsonStore, table: string): string {
  return `${PREFIX[table] ?? table}_${store.nextSeq(table).toString(36)}`;
}

type Step = (data: any) => void;

// Hər addım bazanı bir versiya irəli aparır
const STEPS: Record<number, Step> = {
  1(data) {
    // əvvəl məbləğ manatla, kəsr ədəd kimi yazılırdı
    for (const row of data.tables.expenses ?? []) {
      row.amount = Math.round(row.amount * 100);
      row.currency ??= 'AZN';
    }
  },
  2(data) {
    for (const row of data.tables.expenses ?? []) {
      if (row.date) {
        row.day = String(row.date).slice(0, 10);
        delete row.date;
      }
    }
    for (const row of data.tables.notes ?? []) row.pinned ??= false;
  },
};

export function migrate(raw: any): StoreData {
  const data = { version: 1, seq: {}, tables: {}, ...raw };
  while (data.version < VERSION) {
    STEPS[data.version]?.(data);
    data.version += 1;
  }
  for (const name of TABLES) data.tables[name] ??= [];
  return data;
}
