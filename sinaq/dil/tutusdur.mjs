// node tutusdur.mjs [2] — nümunələri gözlənti ilə tutuşdurur
import '../ev.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { oxu } from '../../lib/oxu-umumi.mjs'; const DS = process.argv[2] === '2' ? 'numune2' : 'numune', D = path.join(path.dirname(fileURLToPath(import.meta.url)), DS), { G } = await import(DS === 'numune2' ? './numune2/gozlenti2.mjs' : './gozlenti.mjs'); let c = 0, d = 0, artiq = 0; const dil = new Map();
const NOV = new Set(['fayl', 'fn', 'sinif', 'metod', 'deyer', 'cagri', 'cedvel', 'element', 'qayda', 'acar', 'bolme']), RN = new Set(['c', 'm', 'o', 'u', 'y', 'q', 's', 'e', 'w', 'k']);
for (const [f, g] of Object.entries(G)) { const metn = fs.readFileSync(path.join(D, f), 'utf8'), o = oxu(f, metn), S = [], say = metn.replace(/\n$/, '').split('\n').length; const yox = (ok, ne) => { c++; if (ok) d++; else S.push(ne); };
  // hissələr
  const H = o.h.slice(1).map(h => [h.nov + ' ' + h.ad, h.a + '-' + h.b]), ist = new Set(); for (const e of g.h) { const m = e.match(/^([\s\S]*?)(?:\|(\d+-\d+))?$/), k = H.findIndex((h, i) => !ist.has(i) && h[0] === m[1] && (!m[2] || h[1] === m[2])); if (k >= 0) ist.add(k); yox(k >= 0, 'hissə yox: ' + e); }
  if (g.tam) H.forEach((h, i) => { if (!ist.has(i)) { artiq++; yox(false, 'artıq hissə: ' + h.join(' ')); } });
  for (const e of g.r) { const [ad, q] = e.split(' → '), m = q.match(/^(\w):([\s\S]*?)(?:<([^<>]*(?:\(\))?>?|==)>)?$/); let nv = m[1], a = m[2], el = m[3]; yox(o.r.some(r => (ad === 'fayl' ? r[0] === 0 : o.h[r[0]].ad === ad) && r[1] === nv && r[2] === a && (el == null || String(r[4]) === el)), 'istinad yox: ' + e); }
  for (const e of g.yox ?? []) yox(!o.r.some(r => r[1] === e[0] && r[2] === e.slice(2)), 'artıq istinad: ' + e);
  for (const e of g.i ?? []) yox(o.i.some(z => z.slice(0, 3).join('|') === e), 'idxal yox: ' + e);
  for (const [ad, L] of Object.entries(g.q ?? {})) yox(o.h.some(h => h.ad === ad && L.every(z => h.q?.includes(z))), 'q yox: ' + ad);
  // quruluş: müqavilənin şərtləri
  const pis = o.h[0].nov !== 'fayl' || o.h[0].ata !== -1 || o.h.some((h, i) => !NOV.has(h.nov) || !(h.a >= 1 && h.a <= h.b && h.b <= say + 1) || (i && !(h.ata >= 0 && h.ata < i && o.h[h.ata].a <= h.a)) || typeof h.hes !== 'string' || h.hes.length !== 8 || !(h.say >= 0)) || o.r.some(r => !RN.has(r[1]) || !o.h[r[0]] || typeof r[2] !== 'string' || !(r[3] >= 1 && r[3] <= say + 1) || (r[1] === 's' && (r[2].length < 1 || r[2].length > (r[4] === 're' ? 3000 : 120))) || (r[1] === 'm' && !Array.isArray(r[4]))) || new Set(o.r.map(r => JSON.stringify([r[0], r[1], r[2], r[4]]))).size !== o.r.length; yox(!pis, 'quruluş müqaviləyə uymur'); yox(!o.kor.some(k => /oxunmadı/.test(k[1])), 'kor: ' + JSON.stringify(o.kor));
  if (/env$/.test(f)) yox(!/SIRR|SERH/.test(JSON.stringify(o)), '.env dəyəri çıxdı');
  dil.set(o.dil, (dil.get(o.dil) ?? 0) + 1); if (S.length) console.log(f + '\n  ' + S.join('\n  ')); }
console.log(`${Object.keys(G).length} fayl, ${dil.size} dil kodu; ${d} / ${c} düz`); process.exitCode = d === c ? 0 : 1;
