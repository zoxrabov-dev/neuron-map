import type { EventBus } from '../core/bus.ts';
import { BotError, type Context, type Risk } from '../core/types.ts';
import type { Gate } from '../services/gate.ts';

type ParamType = 'string' | 'number' | 'string?' | 'number?';

export interface Tool {
  name: string;
  about: string;
  risk: Risk;
  params: Record<string, ParamType>;
  run(ctx: Context, args: any): Promise<any> | any;
}

export type ToolResult =
  | { status: 'done'; data: any }
  | { status: 'wait'; tool: string };

function validate(tool: Tool, args: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [name, type] of Object.entries(tool.params)) {
    const optional = type.endsWith('?');
    const value = args[name];
    if (value === undefined || value === null || value === '') {
      if (optional) continue;
      throw new BotError('missing_arg', { name, tool: tool.name });
    }
    const want = optional ? type.slice(0, -1) : type;
    if (want === 'number') {
      const n = Number(value);
      if (Number.isNaN(n)) throw new BotError('bad_arg', { name, tool: tool.name });
      clean[name] = n;
    } else {
      clean[name] = String(value);
    }
  }
  return clean;
}

export class ToolRegistry {
  #tools = new Map<string, Tool>();
  #gate: Gate;
  #bus: EventBus;

  constructor(gate: Gate, bus: EventBus) {
    this.#gate = gate;
    this.#bus = bus;
  }

  add(tool: Tool): this {
    if (this.#tools.has(tool.name)) throw new Error(`alət təkrar yazılıb: ${tool.name}`);
    this.#tools.set(tool.name, tool);
    return this;
  }

  has(name: string): boolean {
    return this.#tools.has(name);
  }

  describe(): Array<Pick<Tool, 'name' | 'about' | 'params'>> {
    return [...this.#tools.values()].map(({ name, about, params }) => ({ name, about, params }));
  }

  async invoke(ctx: Context, name: string, rawArgs: Record<string, unknown>, approved = false): Promise<ToolResult> {
    const tool = this.#tools.get(name);
    if (!tool) throw new BotError('unknown_tool', { tool: name });
    const args = validate(tool, rawArgs);
    if (!approved && (await this.#gate.check(ctx, { tool: name, risk: tool.risk, args })) === 'wait') {
      return { status: 'wait', tool: name };
    }
    const data = await tool.run(ctx, args);
    await this.#bus.emit('tool.done', { userId: ctx.userId, tool: name });
    return { status: 'done', data };
  }
}
