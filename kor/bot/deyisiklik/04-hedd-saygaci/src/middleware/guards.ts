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
  const windows = new Map<string, { start: number; count: number }>();
  return async (ctx, next) => {
    const limit = config.get<number>('limits.perMinute', 20);
    if (limit === 0 || ctx.session?.role === 'admin') return next();
    const now = ctx.now.getTime();
    let current = windows.get(ctx.userId);
    if (!current || now - current.start >= WINDOW_MS) {
      current = { start: now, count: 0 };
      windows.set(ctx.userId, current);
    }
    if (current.count > limit) {
      const wait = Math.ceil((current.start + WINDOW_MS - now) / 1000);
      throw new BotError('rate_limited', { wait });
    }
    current.count += 1;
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
