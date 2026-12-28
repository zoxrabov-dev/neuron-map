// node:test hadisələrini "fayl › qrup › hal" sətirlərinə çevirir (yoxla.mjs işlədir).
import { relative } from 'node:path';

export default async function* report(source) {
  const names = [];
  for await (const { type, data } of source) {
    if (type === 'test:start') {
      names.length = data.nesting;
      names[data.nesting] = data.name;
    }
    if ((type !== 'test:pass' && type !== 'test:fail') || data.details?.type === 'suite') continue;
    const file = relative(process.cwd(), data.file).replaceAll('\\', '/');
    const name = [file, ...names.slice(0, data.nesting), data.name].join(' › ');
    yield `${JSON.stringify({ ok: type === 'test:pass', name })}\n`;
  }
}
