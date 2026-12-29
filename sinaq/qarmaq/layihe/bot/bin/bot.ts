import { createInterface } from 'node:readline/promises';
import { join } from 'node:path';
import { createBot } from '../src/app.ts';

const dataDir = process.env.BOT_DATA ?? join(import.meta.dirname, '..', 'data');
const bot = createBot({ dataDir, env: process.env });
const rl = createInterface({ input: process.stdin, output: process.stdout });

const timer = setInterval(async () => {
  await bot.tick();
  for (const { text } of bot.outbox.splice(0)) console.log(`\n[!] ${text}`);
}, 60_000);

console.log('Dost hazırdır. /help — əmrlər, boş sətir — çıxış.');
rl.prompt();
for await (const line of rl) {
  const text = line.trim();
  if (!text) break;
  for (const reply of await bot.handle({ userId: 'men', text })) console.log(reply);
  for (const { text: extra } of bot.outbox.splice(0)) console.log(`[!] ${extra}`);
  rl.prompt();
}

clearInterval(timer);
rl.close();
