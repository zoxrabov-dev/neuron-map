import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { TestContext } from 'node:test';
import { createBot, type BotOptions } from '../src/app.ts';
import type { Lang } from '../src/core/types.ts';

// Bakıda 27 dekabr 2026, 14:00
export const START = '2026-12-27T10:00:00Z';

export function setup(options: BotOptions = {}) {
  let now = new Date(START);
  const bot = createBot({ clock: () => now, ...options });
  return {
    bot,
    goTo(stamp: string) {
      now = new Date(stamp);
    },
    wait(minutes: number) {
      now = new Date(now.getTime() + minutes * 60_000);
    },
    async say(text: string, userId = 'aysel', lang?: Lang): Promise<string> {
      return (await bot.handle({ userId, text, lang })).join('\n');
    },
    async sayAll(texts: string[], userId = 'aysel'): Promise<void> {
      for (const text of texts) await bot.handle({ userId, text });
    },
    // Söhbətdən kənar gələn mesajlar
    pushed(userId = 'aysel'): string[] {
      return bot.outbox.splice(0).filter((m) => m.userId === userId).map((m) => m.text);
    },
  };
}

export function tempDir(t: TestContext): string {
  const base = join(import.meta.dirname, '.tmp');
  mkdirSync(base, { recursive: true });
  const dir = mkdtempSync(join(base, 'bot-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
