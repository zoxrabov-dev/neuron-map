// Sürət: hər nümunə təkrarlanıb 1 MB edilir. node suret.mjs [MB]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { oxu } from '../../lib/oxu-umumi.mjs'; import { G } from './gozlenti.mjs';
const D = path.join(path.dirname(fileURLToPath(import.meta.url)), 'numune'), B = (Number(process.argv[2]) || 1) * 1048576; let pis = 0; const L = [];
for (const f of Object.keys(G)) { let m = fs.readFileSync(path.join(D, f), 'utf8') + '\n'; m = m.repeat(Math.ceil(B / Buffer.byteLength(m))); oxu(f, m.slice(0, 20000)); const t = performance.now(), o = oxu(f, m), ms = performance.now() - t; L.push([ms, f, o.h.length, o.r.length, o.kor[0]?.[1] ?? '']); if (ms > 1000) pis++; }
L.sort((a, b) => b[0] - a[0]); for (const z of L) console.log(String(Math.round(z[0])).padStart(6) + ' ms ', z[1].padEnd(26), z[2] + ' hissə', z[3] + ' istinad', z[4]); console.log('1 s-dən yavaş: ' + pis); process.exitCode = pis ? 1 : 0;
