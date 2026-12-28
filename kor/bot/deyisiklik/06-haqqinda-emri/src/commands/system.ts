import { existsSync, readdirSync } from 'node:fs';
import type { Services } from '../app.ts';
import { BotError, type Context, type Lang } from '../core/types.ts';
import { bindLanguage } from '../middleware/session.ts';
import { dayKey, formatDay } from '../util/dates.ts';
import { formatMoney } from '../util/money.ts';
import { normalize } from '../util/text.ts';
import { resolveRef, type CommandRegistry } from './registry.ts';

const REMOVERS: Record<string, string> = {
  n: 'note.remove',
  r: 'reminder.cancel',
  x: 'expense.remove',
};

const LANG_WORDS: Record<string, Lang> = {
  az: 'az', azerbaycanca: 'az', ru: 'ru', русский: 'ru', rusca: 'ru', en: 'en', english: 'en', ingilisce: 'en',
};

const ANSWERS: Record<string, 'yes' | 'no'> = {
  he: 'yes', beli: 'yes', да: 'yes', yes: 'yes', ok: 'yes',
  yox: 'no', нет: 'no', no: 'no',
};

export const answerOf = (text: string): 'yes' | 'no' | null => ANSWERS[normalize(text)] ?? null;

export function systemCommands(registry: CommandRegistry, s: Services): void {
  registry.register({
    name: 'help',
    aliases: ['kömək', 'помощь', 'start'],
    group: 'system',
    run(ctx) {
      const lines = registry.groups.flatMap((group) => [
        ctx.t(`group.${group}`),
        ...registry.list(group).map((c) => `  /${c.name} — ${ctx.t(`cmd.${c.name}`)}`),
      ]);
      ctx.reply(lines.join('\n'));
    },
  });

  registry.register({
    name: 'lang',
    aliases: ['dil', 'язык'],
    group: 'system',
    run(ctx, args) {
      const lang = LANG_WORDS[normalize(args)];
      if (!lang) throw new BotError('bad_lang', { list: s.translator.languages.join(', ') });
      ctx.session.lang = lang;
      bindLanguage(ctx, s.translator, lang);
      ctx.reply(ctx.t('lang.changed'));
    },
  });

  registry.register({
    name: 'delete',
    aliases: ['sil', 'удали'],
    group: 'system',
    async run(ctx, args) {
      const id = resolveRef(ctx, args);
      const tool = /^[a-z]_\d+$/.test(id) ? REMOVERS[id[0]] : undefined;
      if (!tool) throw new BotError('not_found', { id });
      const result = await s.tools.invoke(ctx, tool, { id });
      ctx.reply(ctx.t(result.status === 'wait' ? `ask.${tool}` : 'done.removed'));
    },
  });

  const answer = async (ctx: Context, yes: boolean): Promise<void> => {
    const pending = s.gate.take(ctx);
    if (!yes) return ctx.reply(ctx.t('gate.cancelled'));
    await s.tools.invoke(ctx, pending.tool, pending.args, true);
    ctx.reply(ctx.t(pending.tool === 'data.wipe' ? 'plan.wiped' : 'done.removed'));
  };

  registry.register({
    name: 'yes', aliases: ['hə', 'да'], group: 'system', hidden: true,
    run: (ctx) => answer(ctx, true),
  });
  registry.register({
    name: 'no', aliases: ['yox', 'нет'], group: 'system', hidden: true,
    run: (ctx) => answer(ctx, false),
  });

  registry.register({
    name: 'search',
    aliases: ['axtar', 'поиск'],
    group: 'system',
    async run(ctx, args) {
      const result = await s.tools.invoke(ctx, 'search.all', { query: args });
      if (result.status !== 'done') return;
      const { hits } = result.data;
      ctx.session.lastList = hits.map((h: { id: string }) => h.id);
      if (!hits.length) return ctx.reply(ctx.t('search.none', { query: args }));
      ctx.reply(hits.map((h: any, i: number) => `${i + 1}. [${ctx.t(`kind.${h.kind}`)}] ${h.text}`).join('\n'));
    },
  });

  registry.register({
    name: 'today',
    aliases: ['bugün', 'сегодня'],
    group: 'system',
    run: (ctx) => ctx.reply(digestText(ctx, s)),
  });

  registry.register({
    name: 'stats',
    aliases: ['statistika', 'статистика'],
    group: 'system',
    run(ctx) {
      ctx.reply(ctx.t('stats.line', {
        messages: s.stats.value('event:message.in'),
        notes: s.stats.value('event:note.added'),
        tokens: s.planner.usedToday(ctx.userId),
      }));
    },
  });

  registry.register({
    name: 'backup',
    aliases: ['arxiv', 'архив'],
    group: 'system',
    run(ctx, args) {
      if (ctx.session.role !== 'admin') throw new BotError('denied', { tool: 'backup' });
      if (normalize(args) !== 'list') {
        const day = dayKey(ctx.now, s.config.get<number>('tzOffset', 240));
        s.store.snapshot(s.paths.backups, day, s.config.get<number>('backup.keep', 7));
        return ctx.reply(ctx.t('backup.done', { day: formatDay(day, ctx.lang) }));
      }
      const files = existsSync(s.paths.backups) ? readdirSync(s.paths.backups) : [];
      const days = files.map((f) => /^bot-(\d{4}-\d{2}-\d{2})\.json$/.exec(f)?.[1]).filter((d) => d !== undefined);
      if (!days.length) return ctx.reply(ctx.t('backup.none'));
      ctx.reply(days.sort().reverse().map((d) => formatDay(d, ctx.lang)).join('\n'));
    },
  });

  registry.register({
    name: 'about',
    aliases: ['haqqında', 'инфо'],
    group: 'system',
    run: (ctx) => ctx.reply(ctx.t('about.text', { model: s.planner.modelName, langs: s.translator.languages.join(', ') })),
  });

  registry.register({
    name: 'panel',
    aliases: ['lövhə', 'панель'],
    group: 'system',
    run: (ctx) => ctx.reply(`${s.config.get<string>('web.base')}/panel?user=${encodeURIComponent(ctx.userId)}`),
  });
}

export function digestText(ctx: Pick<Context, 'userId' | 'lang' | 't' | 'plural'>, s: Services): string {
  const d = s.stats.digest(ctx.userId);
  return [
    ctx.t('digest.title', { day: formatDay(d.day, ctx.lang) }),
    ctx.plural('note.count', d.notes),
    ctx.plural('reminder.count', d.reminders),
    ctx.t('digest.spent', { sum: formatMoney(d.spent, s.config.get('currency', 'AZN'), ctx.lang) }),
  ].join('\n');
}
