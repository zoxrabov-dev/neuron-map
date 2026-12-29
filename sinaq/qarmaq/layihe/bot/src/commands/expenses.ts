import type { Services } from '../app.ts';
import { BotError } from '../core/types.ts';
import { monthKey } from '../util/dates.ts';
import { formatMoney, parseMoney } from '../util/money.ts';
import type { CommandRegistry } from './registry.ts';

export function expenseCommands(registry: CommandRegistry, { expenses, stats, tools, config, clock }: Services): void {
  const base = (): string => config.get<string>('currency', 'AZN');
  const thisMonth = (): string => monthKey(clock(), config.get<number>('tzOffset', 240));

  registry.register({
    name: 'spent',
    aliases: ['xərc', 'расход'],
    group: 'expenses',
    async run(ctx, args) {
      const result = await tools.invoke(ctx, 'expense.add', { text: args });
      if (result.status !== 'done') return;
      const { sum, category } = result.data;
      ctx.reply(ctx.t('expense.saved', { sum, category: ctx.t(`category.${category}`) }));
    },
  });

  registry.register({
    name: 'expenses',
    aliases: ['xərclər', 'расходы'],
    group: 'expenses',
    run(ctx) {
      const rows = expenses.recent(ctx.userId);
      ctx.session.lastList = rows.map((x) => x.id);
      if (!rows.length) return ctx.reply(ctx.t('expense.none'));
      ctx.reply(rows.map((x, i) => `${i + 1}. ${formatMoney(x.amount, x.currency, ctx.lang)} ${x.memo}`).join('\n'));
    },
  });

  registry.register({
    name: 'report',
    aliases: ['hesabat', 'отчет'],
    group: 'expenses',
    run(ctx, args) {
      const report = expenses.report(ctx.userId, args || undefined);
      const lines = report.categories.map((c) =>
        `${ctx.t(`category.${c.name}`)}: ${formatMoney(c.amount, base(), ctx.lang)}`);
      const total = formatMoney(report.total, base(), ctx.lang);
      ctx.reply([ctx.t('expense.report', { month: report.month, total }), ...lines].join('\n'));
    },
  });

  registry.register({
    name: 'budget',
    aliases: ['büdcə', 'бюджет'],
    group: 'expenses',
    run(ctx, args) {
      if (args) {
        const money = parseMoney(args, base());
        if (!money) throw new BotError('bad_amount');
        stats.setLimit(ctx.userId, money.amount);
      }
      const month = thisMonth();
      ctx.reply(ctx.t(`budget.${stats.budgetState(ctx.userId, month)}`, {
        spent: formatMoney(stats.spent(ctx.userId, month), base(), ctx.lang),
        limit: formatMoney(stats.limit(ctx.userId), base(), ctx.lang),
      }));
    },
  });

  registry.register({
    name: 'import',
    aliases: ['idxal', 'импорт'],
    group: 'expenses',
    async run(ctx, args) {
      const n = await expenses.fromCsv(ctx.userId, args);
      ctx.reply(ctx.plural('expense.imported', n));
    },
  });
}
