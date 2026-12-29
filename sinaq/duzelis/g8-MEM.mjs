// g8-MEM: eyni adlı çox metod və çox fərqli alıcı — ad uyğunlaşdırması kvadratik olmamalıdır (adOxsar indeksi); nəticə süzgəclə eyni qalmalıdır
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const KOK = process.argv[2] ? path.resolve(process.argv[2]) : path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'); const al = f => import(pathToFileURL(path.join(KOK, 'lib', f)));
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')); process.env.TOR_EV = path.join(T, 'ev'); process.env.TOR_DIL = 'az'; process.on('exit', () => fs.rmSync(T, { recursive: true, force: true }));
const { oxuHamisi } = await al('layihe.mjs'), { qur } = await al('sebeke.mjs');
let ok = 0, sehv = 0; const de = (s, ad, d = '') => { if (s) ok++; else { sehv++; console.log('✗', ad, d); } };
const sebeke = M => qur(oxuHamisi(Object.entries(M).map(([yol, metn]) => ({ yol, metn }))));
const metodlar = (S, ad) => { const c = [...S.N.keys()].find(k => k.endsWith('#' + ad)), L = []; for (const [a, m] of S.G) { const e = m.get(c); if (e?.n.some(n => n[0] === 'metod')) L.push(a); } return L.sort(); };

{ // düzgünlük: siyahı uzun olanda (indeks) alıcı adı sinif adının hissəsidir, sinif adı alıcının hissəsidir, fayl adı uyğundur
  const M = {}; for (let i = 0; i < 150; i++) M[`src/s${i}.js`] = `export class Qutu${i}Deposu { saxla(x) { return x; } }\n`;
  M['src/anbarci.js'] = 'export class Z { saxla(x) { return x; } }\n';
  M['src/is.js'] = 'export function hisse(qutu7dep) { qutu7dep.saxla(1); }\nexport function butov(kohneQutu9DeposuNusxe) { kohneQutu9DeposuNusxe.saxla(1); }\nexport function fayl(anbarci) { anbarci.saxla(1); }\n';
  const S = sebeke(M), gozle = (f, L) => { const g = metodlar(S, f); de(JSON.stringify(g) === JSON.stringify(L.sort()), f + ' uyğun metodlar', JSON.stringify(g.slice(0, 6))); };
  gozle('hisse', ['src/s7.js#Qutu7Deposu.saxla']); gozle('butov', ['src/s9.js#Qutu9Deposu.saxla']); gozle('fayl', ['src/anbarci.js#Z.saxla']);
}
{ // sürət: 12000 eyni adlı metod, 12000 fərqli alıcı — v1.5.0-da 1,4·10⁸ müqayisə
  const n = 12000, M = {}; for (let f = 0; f < 60; f++) { let a = '', b = ''; for (let i = f * 200; i < (f + 1) * 200; i++) { a += `export class Sinif${i} { topla() { return ${i}; } }\n`; b += `export function is${i}(alici${i}x) { return alici${i}x.topla(); }\n`; } M[`src/m${f}.js`] = a; M[`src/i${f}.js`] = b; }
  const O = oxuHamisi(Object.entries(M).map(([yol, metn]) => ({ yol, metn }))); const t = process.cpuUsage(); const S = qur(O); const c = process.cpuUsage(t), san = (c.user + c.system) / 1e6;
  de(S.N.size > n * 2 && san < 9, 'şəbəkə qurulması kvadratik deyil', `${san.toFixed(1)} s CPU, N=${S.N.size}, alıcı sayı ${n}`);
  console.log(`  qur: ${san.toFixed(2)} s CPU`);
}
console.log(`${ok} / ${ok + sehv} düz`); process.exit(sehv ? 1 : 0);
