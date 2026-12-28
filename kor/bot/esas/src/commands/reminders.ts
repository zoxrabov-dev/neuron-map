import type { Services } from '../app.ts';
import type { Context, Repeat } from '../core/types.ts';
import { formatWhen } from '../util/dates.ts';
import { normalize } from '../util/text.ts';
import { resolveRef, type CommandRegistry } from './registry.ts';

const REPEAT_WORDS: Record<string, Repeat> = {
  'her gun': 'daily', 'каждый день': 'daily', 'every day': 'daily',
  'her hefte': 'weekly', 'каждую неделю': 'weekly', 'every week': 'weekly',
};

function splitRepeat(args: string): { repeat: Repeat; rest: string } {
  const words = args.split(/\s+/);
  const repeat = REPEAT_WORDS[normalize(words.slice(0, 2).join(' '))];
  return repeat ? { repeat, rest: words.slice(2).join(' ') } : { repeat: 'none', rest: args };
}

export function reminderCommands(registry: CommandRegistry, { reminders, tools, config }: Services): void {
  const offset = (): number => config.get<number>('tzOffset', 240);
  const when = (ctx: Context, stamp: string): string => formatWhen(stamp, ctx.lang, offset());

  registry.register({
    name: 'remind',
    aliases: ['xatırlat', 'напомни'],
    group: 'reminders',
    async run(ctx, args) {
      const { repeat, rest } = splitRepeat(args);
      const result = await tools.invoke(ctx, 'reminder.create', { when: rest, repeat });
      if (result.status === 'done') {
        ctx.reply(ctx.t('reminder.saved', { when: result.data.when, text: result.data.text }));
      }
    },
  });

  registry.register({
    name: 'reminders',
    aliases: ['xatırlatmalar', 'напоминания'],
    group: 'reminders',
    run(ctx) {
      const rows = reminders.upcoming(ctx.userId);
      ctx.session.lastList = rows.map((r) => r.id);
      if (!rows.length) return ctx.reply(ctx.t('reminder.none'));
      const lines = rows.map((r, i) => {
        const mark = r.repeat === 'none' ? '' : ` (${ctx.t(`repeat.${r.repeat}`)})`;
        return `${i + 1}. ${when(ctx, r.dueAt)} — ${r.text}${mark}`;
      });
      ctx.reply([ctx.plural('reminder.count', rows.length), ...lines].join('\n'));
    },
  });

  registry.register({
    name: 'snooze',
    aliases: ['təxirə', 'отложи'],
    group: 'reminders',
    run(ctx, args) {
      const [ref = '', minutes = ''] = args.split(/\s+/);
      const wait = Number(minutes) || config.get<number>('reminders.snoozeMinutes', 10);
      const row = reminders.snooze(ctx.userId, resolveRef(ctx, ref), wait);
      ctx.reply(ctx.t('reminder.saved', { when: when(ctx, row.dueAt), text: row.text }));
    },
  });
}
