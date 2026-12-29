import type { EventBus } from '../core/bus.ts';
import type { Config } from '../core/config.ts';
import { BotError, type Middleware } from '../core/types.ts';

export function errorBoundary(bus: EventBus): Middleware {
  return async (ctx, next) => {
    try {
      await next();
    } catch (error) {
      if (error instanceof BotError) {
        ctx.reply(ctx.t(`error.${error.code}`, error.details));
        return;
      }
      await bus.emit('app.crash', { userId: ctx.userId, message: (error as Error).message });
      ctx.reply(ctx.t('error.internal'));
    }
  };
}

const WINDOW_MS = 60_000;

// Son bir dəqiqədə istifadəçinin mesaj sayı; 0 = hədd yoxdur
export function rateLimit(config: Config): Middleware {
  const seen = new Map<string, number[]>();
  return async (ctx, next) => {
    const limit = config.get<number>('limits.perMinute', 20);
    if (limit === 0 || ctx.session?.role === 'admin') return next();
    const now = ctx.now.getTime();
    const recent = (seen.get(ctx.userId) ?? []).filter((at) => now - at < WINDOW_MS);
    if (recent.length >= limit) {
      seen.set(ctx.userId, recent);
      const wait = Math.ceil((recent[0] + WINDOW_MS - now) / 1000);
      throw new BotError('rate_limited', { wait });
    }
    recent.push(now);
    seen.set(ctx.userId, recent);
    await next();
  };
}

export function audit(bus: EventBus): Middleware {
  return async (ctx, next) => {
    await bus.emit('message.in', { userId: ctx.userId, size: ctx.text.length });
    await next();
    await bus.emit('message.out', { userId: ctx.userId, count: ctx.replies.length });
  };
}
