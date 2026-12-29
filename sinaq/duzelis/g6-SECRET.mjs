// g6-SECRET: ünvanda /keys/, /token/, /secret/, /apikey/ ardınca gələn yalnız hərflərdən ibarət uzun hissə də gizlənir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P0 = path.join(W, 'p'); process.env.TOR_EV = path.join(W, 'ev'); process.env.TOR_DIL = 'az';
const { yukle } = await import('../../lib/layihe.mjs');
let ok = 0, sehv = 0; const de = (duz, ad, ek = '') => { duz ? ok++ : sehv++; console.log((duz ? 'düz   ' : 'SƏHV  ') + ad + (duz ? '' : ' — ' + String(ek).slice(0, 300))); };
const S = ['qwertyuiopasdfgh', 'zxcvbnmasdfghjk', 'poiuytrewqlkjhg', 'mnbvcxzlkjhgfds', 'asdfqwerzxcvtyui'];
try { fs.mkdirSync(P0, { recursive: true }); const yaz = (f, m) => fs.writeFileSync(path.join(P0, f), m);
  yaz('a.js', `// köhnə yol: /keys/${S[0]}/rotate\nexport const a = '/keys/${S[0]}/rotate';\nexport const b = 'https://api.example.com/v1/token/${S[1]}';\nexport const c = \`/secrets/${S[2]}?x=\${1}\`;\nexport const d = '/api/keys/list';\nexport const e = '/users/internationalization';\n`);
  yaz('b.json', JSON.stringify({ u: `https://x.example.com/apikey/${S[3]}`, v: `/tokens/${S[4]}/` })); yaz('a.py', `URL = "/key/${S[0]}"\n`);
  const P = yukle(P0, { kes: false }), hamisi = JSON.stringify([...P.O.values()]);
  S.forEach((s, i) => de(!hamisi.includes(s), `açar yazılmır: ${i}`, hamisi.slice(Math.max(0, hamisi.indexOf(s) - 80), hamisi.indexOf(s) + 40)));
  de(hamisi.includes('/api/keys/list') && hamisi.includes('/users/internationalization'), 'adi yol adları qalır', hamisi);
} finally { fs.rmSync(W, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
