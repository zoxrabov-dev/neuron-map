import type { Config } from '../core/config.ts';
import { BotError, type Expense, type ServiceDeps } from '../core/types.ts';
import { nextId } from '../store/schema.ts';
import { dayKey, monthKey } from '../util/dates.ts';
import { formatMoney, parseMoney } from '../util/money.ts';
import { normalize } from '../util/text.ts';

export type ExpenseService = ReturnType<typeof createExpenses>;

export interface Report {
  month: string;
  total: number;
  categories: Array<{ name: string; amount: number }>;
}

// Söz kateqoriyaya: birinci uyğun gələn qalib gəlir
const CATEGORIES: Record<string, string[]> = {
  transport: ['taksi', 'avtobus', 'metro', 'benzin', 'такси', 'метро', 'бензин', 'taxi', 'bus', 'fuel'],
  food: ['corek', 'yemek', 'market', 'cay', 'kofe', 'nahar', 'еда', 'обед', 'кофе', 'lunch', 'coffee', 'food'],
  home: ['kirayə', 'isiq', 'qaz', 'su', 'internet', 'аренда', 'свет', 'rent'].map(normalize),
  health: ['aptek', 'hekim', 'derman', 'аптека', 'врач', 'pharmacy', 'doctor'],
};

export function guessCategory(memo: string): string {
  const words = normalize(memo).split(' ');
  for (const [name, keys] of Object.entries(CATEGORIES)) {
    if (words.some((w) => keys.includes(w))) return name;
  }
  return 'other';
}

const CSV_HEAD = 'day;category;amount;memo';

export function createExpenses({ store, bus, clock }: ServiceDeps, config: Config) {
  const offset = (): number => config.get<number>('tzOffset', 240);

  async function insert(row: Omit<Expense, 'id'>): Promise<Expense> {
    const expense = { id: nextId(store, 'expenses'), ...row } as Expense;
    store.insert('expenses', expense);
    await bus.emit('expense.added', {
      id: expense.id,
      userId: expense.userId,
      amount: expense.amount,
      currency: expense.currency,
      day: expense.day,
      text: expense.memo,
    });
    return expense;
  }

  return {
    async add(userId: string, text: string): Promise<Expense> {
      const money = parseMoney(text, config.get<string>('currency', 'AZN'));
      if (!money || money.amount <= 0) throw new BotError('bad_amount');
      return insert({
        userId,
        amount: money.amount,
        currency: money.currency,
        category: guessCategory(money.rest),
        memo: money.rest,
        day: dayKey(clock(), offset()),
      });
    },

    async remove(userId: string, id: string): Promise<Expense> {
      const row = store.get<Expense>('expenses', id);
      if (!row || row.userId !== userId) throw new BotError('not_found', { id });
      store.remove('expenses', id);
      await bus.emit('expense.removed', { ...row, amount: -row.amount });
      return row;
    },

    recent(userId: string, count = 10): Expense[] {
      return store.find<Expense>('expenses', { userId }).slice(-count).reverse();
    },

    report(userId: string, month = monthKey(clock(), offset())): Report {
      const rows = store.find<Expense>('expenses', (x) => x.userId === userId && x.day.startsWith(month));
      const sums = new Map<string, number>();
      for (const row of rows) sums.set(row.category, (sums.get(row.category) ?? 0) + row.amount);
      const categories = [...sums]
        .map(([name, amount]) => ({ name, amount }))
        .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
      return { month, total: rows.reduce((sum, r) => sum + r.amount, 0), categories };
    },

    toCsv(userId: string): string {
      const rows = store.find<Expense>('expenses', { userId });
      const lines = rows.map((r) =>
        [r.day, r.category, formatMoney(r.amount, r.currency, 'en'), r.memo.replaceAll(';', ',')].join(';'));
      return [CSV_HEAD, ...lines].join('\n') + '\n';
    },

    async fromCsv(userId: string, csv: string): Promise<number> {
      const [head, ...lines] = csv.trim().split(/\r?\n/);
      if (head !== CSV_HEAD) throw new BotError('bad_csv');
      let added = 0;
      for (const line of lines) {
        const [day, category, amount, memo = ''] = line.split(';');
        const money = parseMoney(amount ?? '');
        if (!money || !/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
        await insert({ userId, amount: money.amount, currency: money.currency, category, memo, day });
        added += 1;
      }
      return added;
    },
  };
}
