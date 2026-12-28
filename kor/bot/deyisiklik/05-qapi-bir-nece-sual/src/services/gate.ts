import type { EventBus } from '../core/bus.ts';
import type { Config } from '../core/config.ts';
import { BotError, type Context, type PendingAction, type Risk } from '../core/types.ts';

export type Verdict = 'allow' | 'wait';

export interface GateRequest {
  tool: string;
  risk: Risk;
  args: Record<string, unknown>;
}

// İcazə qapısı: təhlükəsiz iş keçir, qalanı istifadəçinin «hə»sini gözləyir
export class Gate {
  #config: Config;
  #bus: EventBus;

  constructor(config: Config, bus: EventBus) {
    this.#config = config;
    this.#bus = bus;
  }

  async check(ctx: Context, request: GateRequest): Promise<Verdict> {
    if (ctx.session.role === 'guest' && request.risk !== 'safe') {
      await this.#bus.emit('gate.denied', { userId: ctx.userId, tool: request.tool });
      throw new BotError('denied', { tool: request.tool });
    }
    if (request.risk === 'safe') return 'allow';
    const trusted = this.#config.get<string[]>('gate.trusted', []);
    if (request.risk === 'ask' && trusted.includes(request.tool)) return 'allow';

    const now = ctx.now.getTime();
    const alive = (ctx.session.waiting ?? []).filter((p) => p.expiresAt >= now);
    ctx.session.waiting = [...alive, {
      tool: request.tool,
      args: request.args,
      expiresAt: now + this.#config.get<number>('gate.waitSeconds', 120) * 1000,
    }];
    await this.#bus.emit('gate.asked', { userId: ctx.userId, tool: request.tool });
    return 'wait';
  }

  // Sonuncu soruşulan işi götürür; əvvəlkilər növbədə qalır
  take(ctx: Context): PendingAction {
    const pending = ctx.session.waiting?.pop();
    if (!pending) throw new BotError('nothing_pending');
    if (pending.expiresAt < ctx.now.getTime()) throw new BotError('expired');
    return pending;
  }
}
