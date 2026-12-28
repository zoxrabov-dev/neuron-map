import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FakeModel, type Model } from './ai/model.ts';
import { createPlanner } from './ai/planner.ts';
import { CommandRegistry } from './commands/registry.ts';
import { expenseCommands } from './commands/expenses.ts';
import { noteCommands } from './commands/notes.ts';
import { reminderCommands } from './commands/reminders.ts';
import { answerOf, digestText, systemCommands } from './commands/system.ts';
import { EventBus } from './core/bus.ts';
import { Config } from './core/config.ts';
import { compose } from './core/pipeline.ts';
import { BotError, type Clock, type Context, type Lang, type Message } from './core/types.ts';
import { Translator } from './i18n/translator.ts';
import { audit, errorBoundary, rateLimit } from './middleware/guards.ts';
import { bindLanguage, language, sessions } from './middleware/session.ts';
import { createExpenses } from './services/expenses.ts';
import { Gate } from './services/gate.ts';
import { createNotes } from './services/notes.ts';
import { ReminderService } from './services/reminders.ts';
import { SearchIndex } from './services/search.ts';
import { Stats } from './services/stats.ts';
import { JsonStore } from './store/json-store.ts';
import { registerTools } from './tools/builtin.ts';
import { ToolRegistry } from './tools/registry.ts';
import { formatMoney } from './util/money.ts';
import { createWeb } from './web/panel.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

export interface BotOptions {
  dataDir?: string | null;
  clock?: Clock;
  model?: Model;
  config?: Record<string, unknown>;
  env?: Record<string, string | undefined>;
}

export interface Outgoing {
  userId: string;
  text: string;
}

function build({ dataDir = null, clock = () => new Date(), model = new FakeModel(), config: overrides, env }: BotOptions) {
  const config = Config.load(ROOT, overrides, env);
  const store = new JsonStore(dataDir ? join(dataDir, 'bot.json') : null);
  const bus = new EventBus();
  const translator = new Translator(join(ROOT, 'dil'), config.get<Lang>('lang', 'az'));
  const deps = { store, bus, clock };

  const search = new SearchIndex();
  search.attach(bus);
  search.rebuild(store);

  const stats = new Stats({ root: ROOT, config, ...deps });
  const gate = new Gate(config, bus);
  const tools = new ToolRegistry(gate, bus);
  return {
    config, store, bus, clock, translator, search, stats, gate, tools,
    paths: { backups: join(dataDir ?? ROOT, 'backups') },
    notes: createNotes(deps),
    reminders: new ReminderService(deps),
    expenses: createExpenses(deps, config),
    planner: createPlanner({ model, tools, config, ...deps }),
  };
}

export type Services = ReturnType<typeof build>;

export function createBot(options: BotOptions = {}) {
  const s = build(options);
  const outbox: Outgoing[] = [];
  const commands = new CommandRegistry();

  registerTools(s.tools, s);
  noteCommands(commands, s);
  reminderCommands(commands, s);
  expenseCommands(commands, s);
  systemCommands(commands, s);

  // İstifadəçinin öz dilində, söhbətdən kənar mesaj
  function voice(userId: string) {
    const lang = (s.store.get('sessions', userId)?.lang ?? s.translator.fallback) as Lang;
    const ctx = { userId } as Context;
    bindLanguage(ctx, s.translator, lang);
    return ctx;
  }

  s.bus.on('reminder.due', ({ userId, text }) => {
    outbox.push({ userId, text: voice(userId).t('reminder.due', { text }) });
  });
  s.bus.on('budget.alert', ({ userId, state, spent, limit }) => {
    const ctx = voice(userId);
    const base = s.config.get<string>('currency', 'AZN');
    outbox.push({
      userId,
      text: ctx.t(`budget.${state}`, {
        spent: formatMoney(spent, base, ctx.lang),
        limit: formatMoney(limit, base, ctx.lang),
      }),
    });
  });

  async function route(ctx: Context): Promise<void> {
    const text = ctx.text.trim();
    if (!text) throw new BotError('empty_text');
    if (text.startsWith('/')) {
      const found = commands.resolve(text);
      if (!found) throw new BotError('unknown_command', { name: text.split(/\s/)[0] });
      return found.command.run(ctx, found.args);
    }
    const answer = answerOf(text);
    if (answer && ctx.session.pending) return commands.resolve(`/${answer}`)!.command.run(ctx, '');
    await s.planner.run(ctx, text);
  }

  const run = compose(
    [
      errorBoundary(s.bus),
      // artıq mesaj söhbəti yükləmədən, ucuz yerdə dayansın
      rateLimit(s.config),
      sessions(s.store, s.config),
      language(s.translator),
      audit(s.bus),
    ],
    route,
  );

  return {
    ...s,
    commands,
    outbox,
    http: createWeb(ROOT, s),

    async handle(message: Message): Promise<string[]> {
      const replies: string[] = [];
      const ctx = {
        userId: message.userId,
        text: message.text,
        now: s.clock(),
        meta: { lang: message.lang },
        replies,
        reply: (text: string) => void replies.push(text),
      } as unknown as Context;
      bindLanguage(ctx, s.translator, s.translator.fallback);
      await run(ctx);
      s.store.flush();
      return replies;
    },

    // Dəqiqədə bir çağırılır: xatırlatmalar və günün yekunu
    async tick(): Promise<void> {
      await s.reminders.tick();
      for (const userId of s.stats.digestDue()) {
        outbox.push({ userId, text: digestText(voice(userId), s) });
      }
      s.store.flush();
    },
  };
}

export type Bot = ReturnType<typeof createBot>;
