import type { EventBus } from '../core/bus.ts';
import type { Config } from '../core/config.ts';
import { BotError, type Clock, type Context } from '../core/types.ts';
import type { JsonStore } from '../store/json-store.ts';
import { nextId } from '../store/schema.ts';
import type { ToolRegistry } from '../tools/registry.ts';
import { dayKey } from '../util/dates.ts';
import type { Model, ModelReply } from './model.ts';

export interface PlanStep {
  tool: string;
  args: Record<string, unknown>;
}

export interface Plan {
  steps: PlanStep[];
  say?: string;
}

export function parsePlan(text: string): Plan | null {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text);
  const body = (fenced ? fenced[1] : text).trim();
  if (!body.startsWith('{')) return null;
  try {
    const plan = JSON.parse(body);
    if (!Array.isArray(plan.steps)) return null;
    return { steps: plan.steps.map((s: any) => ({ tool: String(s.tool), args: s.args ?? {} })), say: plan.say };
  } catch {
    return null;
  }
}

// «$1.id» — birinci addımın nəticəsindən id; mətnin içində də ola bilər: «Bilet $1.id»
export function resolveRefs(args: Record<string, unknown>, results: any[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(args)) {
    out[name] = typeof value === 'string'
      ? value.replace(/\$(\d+)\.(\w+)/g, (_, step, field) => String(results[Number(step) - 1]?.[field]))
      : value;
  }
  return out;
}

export interface PlannerDeps {
  model: Model;
  tools: ToolRegistry;
  store: JsonStore;
  bus: EventBus;
  config: Config;
  clock: Clock;
}

export function createPlanner({ model, tools, store, bus, config, clock }: PlannerDeps) {
  const today = (): string => dayKey(clock(), config.get<number>('tzOffset', 240));

  function buildPrompt(lang: string): string {
    const lines = tools.describe().map((t) => `- ${t.name}(${Object.keys(t.params).join(', ')}): ${t.about}`);
    return [`Dil: ${lang}`, `Bu gün: ${today()}`, 'Alətlər:', ...lines].join('\n');
  }

  function usedToday(userId: string): number {
    return store
      .find('usage', { userId, day: today() })
      .reduce((sum, row) => sum + row.input + row.output, 0);
  }

  function charge(userId: string, reply: ModelReply): void {
    store.insert('usage', {
      id: nextId(store, 'usage'), userId, day: today(), model: model.name, ...reply.tokens,
    });
  }

  return {
    buildPrompt,
    usedToday,

    async run(ctx: Context, text: string): Promise<void> {
      const cap = config.get<number>('ai.dailyTokens', 20_000);
      if (cap > 0 && usedToday(ctx.userId) >= cap) throw new BotError('ai_limit');

      const answer = await model.complete({ system: buildPrompt(ctx.lang), user: text });
      charge(ctx.userId, answer);

      const plan = parsePlan(answer.text);
      if (!plan || !plan.steps.length) throw new BotError('no_plan');
      const max = config.get<number>('ai.maxSteps', 5);
      if (plan.steps.length > max) throw new BotError('plan_too_long', { max });

      const results: any[] = [];
      for (const step of plan.steps) {
        const result = await tools.invoke(ctx, step.tool, resolveRefs(step.args, results));
        if (result.status === 'wait') {
          ctx.reply(ctx.t(`ask.${result.tool}`));
          return;
        }
        results.push(result.data);
      }
      await bus.emit('plan.done', { userId: ctx.userId, steps: results.length });
      ctx.reply(plan.say ? ctx.t(plan.say, results.at(-1)) : ctx.t('plan.done'));
    },
  };
}
