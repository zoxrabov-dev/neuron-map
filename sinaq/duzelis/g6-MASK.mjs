// g6-MASK: təsadüfi görünən dəyər (UUID, heş, id) məlumat faylında və kodda eyni nişanla yazılır — əlaqə qalır, dəyər özü yazılmır
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createHash } from 'node:crypto';
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P0 = path.join(W, 'p'); process.env.TOR_EV = path.join(W, 'ev'); process.env.TOR_DIL = 'az';
const { yukle } = await import('../../lib/layihe.mjs');
let ok = 0, sehv = 0; const de = (duz, ad, ek = '') => { duz ? ok++ : sehv++; console.log((duz ? 'düz   ' : 'SƏHV  ') + ad + (duz ? '' : ' — ' + String(ek).slice(0, 300))); };
const D = ['550e8400-e29b-41d4-a716-446655440000', 'DE89370400440532013000', '9f86d081884c7d659a2feaa0c55ad015', 'price_1MowQULkdIwHu7ixraBm864M', '01ARZ3NDEKTSV4RRFFQ69G5FAV', '0x742d35Cc6634C0532925a3b844Bc454e4438f44e', 'data/550e8400-e29b-41d4-a716-446655440000.json'];
const PW = 'Sup3rPass99', SK = ['sk', 'live', createHash('sha256').update('nümunə açar').digest('hex').slice(0, 24)].join('_'); // saxta dəyər işləyəndə qurulur: anbarda açara oxşayan yazı qalmır
try { fs.mkdirSync(P0, { recursive: true }); const yaz = (f, m) => fs.writeFileSync(path.join(P0, f), m);
  D.forEach((d, i) => { yaz(`c${i}.json`, JSON.stringify({ id: d })); yaz(`c${i}.yaml`, `id: ${d}\n`); yaz(`a${i}.js`, `export function f${i}(x) { return x === '${d}'; }\n`); });
  yaz('s.json', JSON.stringify({ u: `postgres://adm:${PW}@db.local/x`, k: SK }));
  const P = yukle(P0, { kes: false }), ad = f => (P.O.get(f)?.r ?? []).filter(r => r[1] === 's').map(r => r[2]);
  D.forEach((d, i) => { const k = ad(`a${i}.js`), j = ad(`c${i}.json`), y = ad(`c${i}.yaml`); de(k.length === 1 && j.includes(k[0]) && y.includes(k[0]), `kod, JSON və YAML eyni adı yazır: ${i}`, JSON.stringify([k, j, y])); });
  const hamisi = JSON.stringify([...P.O.values()]); de([PW, SK, D[0], D[2], D[3]].every(x => !hamisi.includes(x)), 'gizlənən dəyərlərin özü yazılmır', hamisi.match(new RegExp([PW, SK, D[0], D[2]].join('|')))?.[0]);
} finally { fs.rmSync(W, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
