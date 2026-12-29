import { describe, it } from 'node:test';
// iki iş bir-birini gözləyir (saniyəyə yox): yavaş kompüterdə də mütləq eyni vaxtda açıq olurlar
import { cem, endirim } from '../src/hesab.mjs'; const basladi = Promise.withResolvers(), birinci = Promise.withResolvers(), ikinci = Promise.withResolvers(), diri = setInterval(Object, 1000); // boş qalan dövrədə Node gözləyən sınağı ləğv edir
describe('paralel', { concurrency: true }, () => {
  it('p1', async () => { await basladi.promise; cem([]); birinci.resolve(); await ikinci.promise; clearInterval(diri); });
  it('p2', async () => { basladi.resolve(); await birinci.promise; endirim(1, 1); ikinci.resolve(); });
});
