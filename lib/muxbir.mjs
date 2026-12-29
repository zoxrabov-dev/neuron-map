// node:test nəticələrini sətr-sətr verir. Yekun sətir axının sona qədər oxunduğunu göstərir.
import path from 'node:path';
export default async function* (s) {
  const y = [], err = new Map();
  let say = 0, yekun = null;
  for await (const { type, data } of s) {
    if (type === 'test:summary' && !data.file) {
      yekun = data.counts ?? null;
    } else if (type === 'test:stderr') {
      const k = path.resolve(data.file ?? ''), v = err.get(k) ?? '';
      if (v.length < 8000) err.set(k, v + data.message);
    } else if (type === 'test:start') {
      y[data.nesting] = data.name;
      y.length = data.nesting + 1;
    } else if (type === 'test:pass' || type === 'test:fail') {
      const ad = [...y.slice(0, data.nesting), data.name].join(' > ');
      let sehv = type === 'test:fail' ? String(data.details?.error?.cause?.message ?? data.details?.error?.message ?? '').split('\n')[0].slice(0, 200) : undefined;
      if (sehv === 'test failed') sehv = err.get(path.resolve(data.file ?? ''))?.match(/^\s*(?:\w*Error\b.*|\w+Error \[.*)$/m)?.[0].trim().slice(0, 200) ?? sehv;
      const suite = data.details?.type === 'suite';
      if (!suite) say++;
      yield JSON.stringify({ ad, fayl: data.file ?? null, kecdi: type === 'test:pass', suite, kec: !!(data.skip || data.todo),
        ms: Math.round(data.details?.duration_ms ?? 0), sehv }) + '\n';
    }
  }
  yield JSON.stringify({ son: true, say, yekun }) + '\n';
}
