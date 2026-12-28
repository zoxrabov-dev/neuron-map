import type { Services } from '../app.ts';
import { BotError, type Context, type Repeat } from '../core/types.ts';
import { formatWhen, parseWhen } from '../util/dates.ts';
import { formatMoney } from '../util/money.ts';
import type { ToolRegistry } from './registry.ts';

const REPEATS = ['none', 'daily', 'weekly'];

// Həm əmrlər, həm də planlayıcı bu alətləri adı ilə çağırır
export function registerTools(tools: ToolRegistry, s: Services): void {
  const offset = (): number => s.config.get<number>('tzOffset', 240);

  tools
    .add({
      name: 'note.add',
      about: 'qeyd yazır',
      risk: 'safe',
      params: { text: 'string' },
      run: (ctx, { text }) => s.notes.add(ctx.userId, text),
    })
    .add({
      name: 'note.pin',
      about: 'qeydi yuxarı bərkidir və ya açır',
      risk: 'safe',
      params: { id: 'string' },
      run: (ctx, { id }) => ({ id, pinned: s.notes.pin(ctx.userId, id) }),
    })
    .add({
      name: 'note.remove',
      about: 'qeydi silir',
      risk: 'ask',
      params: { id: 'string' },
      run: (ctx, { id }) => s.notes.remove(ctx.userId, id),
    })
    .add({
      name: 'reminder.create',
      about: 'vaxtı çatanda xəbər verir',
      risk: 'safe',
      params: { when: 'string', text: 'string?', repeat: 'string?' },
      async run(ctx, { when, text, repeat = 'none' }) {
        const parsed = parseWhen(when, ctx.now, offset());
        if (!parsed) throw new BotError('bad_time');
        if (!REPEATS.includes(repeat)) throw new BotError('bad_arg', { name: 'repeat', tool: 'reminder.create' });
        const row = await s.reminders.create(ctx.userId, text ?? parsed.rest, parsed.at, repeat as Repeat);
        return { ...row, when: formatWhen(row.dueAt, ctx.lang, offset()) };
      },
    })
    .add({
      name: 'reminder.cancel',
      about: 'xatırlatmanı ləğv edir',
      risk: 'safe',
      params: { id: 'string' },
      run: (ctx, { id }) => s.reminders.cancel(ctx.userId, id),
    })
    .add({
      name: 'expense.add',
      about: 'xərc yazır',
      risk: 'safe',
      params: { text: 'string' },
      async run(ctx, { text }) {
        const row = await s.expenses.add(ctx.userId, text);
        return { ...row, sum: formatMoney(row.amount, row.currency, ctx.lang) };
      },
    })
    .add({
      name: 'expense.remove',
      about: 'xərci silir',
      risk: 'ask',
      params: { id: 'string' },
      run: (ctx, { id }) => s.expenses.remove(ctx.userId, id),
    })
    .add({
      name: 'expense.report',
      about: 'ayın xərc hesabatını verir',
      risk: 'safe',
      params: { month: 'string?' },
      run(ctx, { month }) {
        const report = s.expenses.report(ctx.userId, month);
        return { ...report, sum: formatMoney(report.total, s.config.get('currency', 'AZN'), ctx.lang) };
      },
    })
    .add({
      name: 'search.all',
      about: 'qeyd, xatırlatma və xərclərdə axtarır',
      risk: 'safe',
      params: { query: 'string', limit: 'number?' },
      run(ctx, { query, limit = 5 }) {
        const hits = s.search.query(ctx.userId, query, limit);
        return { hits, count: hits.length, first: hits[0]?.text ?? '' };
      },
    })
    .add({
      name: 'data.wipe',
      about: 'istifadəçinin bütün yazılarını silir',
      risk: 'danger',
      params: {},
      run: (ctx) => wipe(ctx, s),
    });
}

function wipe(ctx: Context, s: Services): { count: number } {
  let count = 0;
  for (const table of ['notes', 'reminders', 'expenses']) {
    count += s.store.clear(table, { userId: ctx.userId });
  }
  s.search.rebuild(s.store);
  return { count };
}
