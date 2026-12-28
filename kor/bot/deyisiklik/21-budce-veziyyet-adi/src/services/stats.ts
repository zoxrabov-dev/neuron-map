import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Config } from '../core/config.ts';
import type { Clock, Expense, Note, Reminder, Row } from '../core/types.ts';
import type { EventBus } from '../core/bus.ts';
import type { JsonStore } from '../store/json-store.ts';
import { dayKey, localHour } from '../util/dates.ts';

export type BudgetState = 'ok' | 'near' | 'exceeded';

interface Deps {
  root: string;
  store: JsonStore;
  bus: EventBus;
  config: Config;
  clock: Clock;
}

export interface Digest {
  day: string;
  notes: number;
  reminders: number;
  spent: number;
}

const NEAR = 0.8;

export class Stats {
  #deps: Deps;
  #rates: Record<string, number> | null = null;

  constructor(deps: Deps) {
    this.#deps = deps;
    deps.bus.on('expense.*', (p) => this.#onExpense(p), { priority: 10 });
    deps.bus.on('*', (_, event) => this.#bump(`event:${event.name}`, 1), { priority: 20 });
    deps.bus.on('expense.added', (p) => this.#checkBudget(p), { priority: -10 });
  }

  #bump(id: string, by: number): void {
    const { store } = this.#deps;
    const value = (store.get('counters', id)?.value ?? 0) + by;
    store.upsert('counters', { id, value });
  }

  value(id: string): number {
    return this.#deps.store.get<Row>('counters', id)?.value ?? 0;
  }

  async #toBase(amount: number, currency: string): Promise<number> {
    this.#rates ??= JSON.parse(await readFile(join(this.#deps.root, 'ayar', 'mezenne.json'), 'utf8'));
    return Math.round(amount * (this.#rates![currency] ?? 1));
  }

  // Ayın cəmi əsas valyutada: spent:<istifadəçi>:<ay>
  async #onExpense(p: Expense): Promise<void> {
    const base = await this.#toBase(p.amount, p.currency);
    this.#bump(`spent:${p.userId}:${p.day.slice(0, 7)}`, base);
  }

  spent(userId: string, month: string): number {
    return this.value(`spent:${userId}:${month}`);
  }

  limit(userId: string): number {
    return this.value(`budget:${userId}`) || this.#deps.config.get<number>('budget.monthly', 0);
  }

  setLimit(userId: string, amount: number): void {
    this.#deps.store.upsert('counters', { id: `budget:${userId}`, value: amount });
  }

  budgetState(userId: string, month: string): BudgetState {
    const limit = this.limit(userId);
    const spent = this.spent(userId, month);
    if (!limit || spent < limit * NEAR) return 'ok';
    return spent > limit ? 'exceeded' : 'near';
  }

  async #checkBudget(p: Expense): Promise<void> {
    const month = p.day.slice(0, 7);
    const state = this.budgetState(p.userId, month);
    if (state === 'ok') return;
    await this.#deps.bus.emit('budget.alert', {
      userId: p.userId,
      state,
      spent: this.spent(p.userId, month),
      limit: this.limit(p.userId),
    });
  }

  // Günün yekunu: bu gün yazılan qeydlər, bu günə qalan xatırlatmalar, bu günün xərci
  digest(userId: string): Digest {
    const { store, config, clock } = this.#deps;
    const offset = config.get<number>('tzOffset', 240);
    const day = dayKey(clock(), offset);
    const isToday = (stamp: string): boolean => dayKey(new Date(stamp), offset) === day;
    return {
      day,
      notes: store.count('notes', (n: Note) => n.userId === userId && isToday(n.createdAt)),
      reminders: store.count('reminders', (r: Reminder) =>
        r.userId === userId && r.status === 'waiting' && isToday(r.dueAt)),
      spent: store
        .find<Expense>('expenses', { userId, day })
        .reduce((sum, x) => sum + x.amount, 0),
    };
  }

  // Yekun gündə bir dəfə, təyin olunmuş saatdan sonra göndərilir
  digestDue(): string[] {
    const { store, config, clock } = this.#deps;
    const offset = config.get<number>('tzOffset', 240);
    const hour = config.get<number>('digest.hour', 21);
    if (!config.get<boolean>('digest.enabled', true) || localHour(clock(), offset) < hour) return [];
    const day = dayKey(clock(), offset);
    const waiting = store.find('sessions').filter((s) => store.get('counters', `digest:${s.id}`)?.value !== day);
    for (const s of waiting) store.upsert('counters', { id: `digest:${s.id}`, value: day });
    return waiting.map((s) => s.id);
  }
}
