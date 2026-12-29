import { yolYaz, tap } from '../../lib/yol.mjs';
const [kok, ...emr] = process.argv.slice(2), T = tap(kok); console.log('tap:', JSON.stringify(T, null, 1)); const r = await yolYaz({ kok, emrler: emr.length ? emr : undefined, vaxt: 20000 });
for (const y of r.yollar) console.log((y.kecdi ? '+' : '-') + (y.ortaq ? ' (ortaq)' : ''), y.is, y.ms + 'ms\n     ', y.h.map(x => x.join(':')).join('  ')); console.log(r.xeta, r.emrler);
