// F6-export-declare: «declare» şəffafdır: elan adlı, ixrac olunan hüceyrə verir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')); process.env.TOR_EV = path.join(D, 'ev'); process.env.TOR_DIL = 'az';
let ok = 0, sehv = 0; const de = (s, ad, m = '') => { if (s) ok++; else sehv++; console.log((s ? '+ ' : 'XETA ') + ad + (s ? '' : ' :: ' + String(m).slice(-600))); };
try {
  const { qur } = await import('../../lib/sebeke.mjs'), { oxuHamisi } = await import('../../lib/layihe.mjs'), { qiriqlar } = await import('../../lib/qiriq.mjs'), { adlar } = await import('../../lib/gez.mjs'), { oxu } = await import('../../lib/oxu-js.mjs');
  let say = 0; const sebeke = F => { const kok = path.join(D, 'p' + ++say); for (const [f, m] of Object.entries(F)) { fs.mkdirSync(path.dirname(path.join(kok, f)), { recursive: true }); fs.writeFileSync(path.join(kok, f), m); } const izli = Object.keys(F); return qur(oxuHamisi(izli.map(yol => ({ yol, metn: F[yol] }))), { fayllar: izli, ...adlar(kok, izli) }); };
  // qəti hökmlər («ad növ»): köhnə fayllar → dəyişiklikdən sonra
  const qeti = (F, C) => { const Y = { ...F, ...C }; return qiriqlar(sebeke(F), sebeke(Y), Object.keys(C)).filter(q => q.agir === 3).map(q => q.nov + ' ' + q.metn); };
  const hokm = (ad, F, C, gozlenen) => { const q = qeti(F, C); de(gozlenen ? q.some(x => x.includes(gozlenen)) : !q.length, ad, JSON.stringify(q)); };
  const P = '{"type":"module"}';
  const m = "import {K} from './u.ts'\nexport const r = () => K\n", F = a => ({ 'package.json': P, 'u.ts': a, 'm.ts': m });
  for (const [ad, a, b] of [['abstract class', 'export class K {}\n', 'export declare abstract class K {}\n'], ['function', 'export const K = () => 1\n', 'export declare function K(): number\n'], ['async function', 'export function K() {}\n', 'export declare async function K(): Promise<number>\n']]) hokm('export declare ' + ad + ': yalançı hökm yoxdur', F(a), { 'u.ts': b }, null);
  hokm('.d.ts: declare const → export declare function, export default qalır', { 'c.d.ts': 'declare const clsx: () => string;\nexport default clsx;\n' }, { 'c.d.ts': 'export declare function clsx(): string;\nexport default clsx;\n' }, null);
  hokm('əks hal: elan olunan funksiya silinir', F('export declare function K(): number\n'), { 'u.ts': 'export const Z = 1\n' }, '«K»');
  hokm('əks hal: elan olunan sinfin adı dəyişir', F('export declare abstract class K {}\n'), { 'u.ts': 'export declare abstract class K2 {}\n' }, '«K»');
  const h = (yol, s) => oxu(yol, s).h.slice(1).map(x => x.ad + ':' + x.a + '-' + x.b);
  let q = h('a.d.ts', 'export function f(a: string): void;\nexport function f(a: number, b: number): void;\n'); de(q.join() === 'f:1-2', '.d.ts imzaları bir hüceyrədir', q);
  q = h('a.ts', 'export function f(a: string): void\nexport function f(a: number): void\nexport function f(a: any) {}\n'); de(q.join() === 'f:3-3', 'adi .ts-də yükləmə imzaları hüceyrə deyil', q);
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 3 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
