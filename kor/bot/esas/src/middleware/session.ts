import type { Config } from '../core/config.ts';
import type { Lang, Middleware, Session } from '../core/types.ts';
import type { Translator } from '../i18n/translator.ts';
import type { JsonStore } from '../store/json-store.ts';
import { toStamp } from '../util/dates.ts';

function freshSession(userId: string, admins: string[]): Session {
  return {
    id: userId,
    lang: null,
    role: admins.includes(userId) ? 'admin' : 'user',
    pending: null,
    lastList: [],
    lastSeen: '',
  };
}

// Söhbətin halını bazadan götürür, cavabdan sonra geri yazır
export function sessions(store: JsonStore, config: Config): Middleware {
  return async (ctx, next) => {
    ctx.session = store.get<Session>('sessions', ctx.userId)
      ?? freshSession(ctx.userId, config.get<string[]>('access.admins', []));
    try {
      await next();
    } finally {
      ctx.session.lastSeen = toStamp(ctx.now);
      store.upsert('sessions', ctx.session);
    }
  };
}

export function bindLanguage(ctx: any, translator: Translator, lang: Lang): void {
  ctx.lang = lang;
  ctx.t = (key: string, params?: Record<string, unknown>) => translator.t(ctx.lang, key, params);
  ctx.plural = (key: string, n: number, params?: Record<string, unknown>) =>
    translator.plural(ctx.lang, key, n, params);
}

// Sıra: açıq seçilmiş dil → mesajla gələn dil → yazının əlifbası → əsas dil
export function language(translator: Translator): Middleware {
  return async (ctx, next) => {
    const hinted = ctx.meta.lang as Lang | undefined;
    const lang = ctx.session.lang ?? hinted ?? translator.guess(ctx.text) ?? translator.fallback;
    bindLanguage(ctx, translator, lang);
    await next();
  };
}
