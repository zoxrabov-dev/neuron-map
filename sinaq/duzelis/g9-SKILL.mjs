// SKILL.md başlığı sərt YAML oxuyucusu üçün düzgün olmalıdır: oxunmasa ad və təsvir itir, bacarıq işə düşmür. Asılılıq yoxdur: yalnız istifadə olunan alt çoxluq oxunur
import fs from 'node:fs'; import path from 'node:path';
const N = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '../..')); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`✖ ${ad} ${m}`); } };

// Alt çoxluq: «açar: dəyər» (adi, "..." və ya '...') və blok mətn (>, >-, |, |-). Tanınmayan hər şey xətadır
function oxu(metn) {
  const s = metn.replace(/^\uFEFF/, '').split(/\r?\n/), son = s.indexOf('---', 1), o = {};
  if (s[0] !== '---' || son < 0) throw Error('--- sərhədi yoxdur');
  for (let i = 1; i < son; i++) {
    const m = /^([A-Za-z_][\w-]*):(?: +(.*?))? *$/.exec(s[i]), yer = `sətir ${i + 1}: `;
    if (!m) throw Error(yer + '«açar: dəyər» deyil');
    const [, a, d = ''] = m;
    if (Object.hasOwn(o, a)) throw Error(yer + 'açar təkrardır');
    if (/^[>|]-?$/.test(d)) {
      const blok = []; while (i + 1 < son && (s[i + 1].startsWith(' ') || s[i + 1] === '')) blok.push(s[++i]);
      const g = /^ */.exec(blok[0] ?? '')[0].length;
      if (!g || blok.some(l => l && (!l.startsWith(' '.repeat(g)) || l[g] === ' ' || l[g] === '\t'))) throw Error(yer + 'blokun girintisi pozuqdur');
      o[a] = blok.map(l => l.slice(g)).join(d[0] === '>' ? ' ' : '\n').trim();
    } else if (d.startsWith('"')) {
      if (!/^"(?:[^"\\]|\\["\\])*"$/.test(d)) throw Error(yer + 'dırnaqlı dəyər pozuqdur');
      o[a] = d.slice(1, -1).replace(/\\(.)/g, '$1');
    } else if (d.startsWith("'")) {
      if (!/^'(?:[^']|'')*'$/.test(d)) throw Error(yer + 'dırnaqlı dəyər pozuqdur');
      o[a] = d.slice(1, -1).replaceAll("''", "'");
    } else {
      if (!d || /: |:$| #|\t/.test(d) || /^[-?:,[\]{}#&*!|>%@`](?: |$)|^[,[\]{}#&*!|>%@`]/.test(d)) throw Error(yer + 'adi dəyər YAML-da belə yazıla bilməz');
      o[a] = d;
    }
  }
  return o;
}

const bas = x => `---\n${x}\n---\n`, atir = x => { try { oxu(bas(x)); return false; } catch { return true; } };
de(atir('description: tor. English: map'), 'oxuyucu adi dəyərdə «: » qəbul etmir');
de(oxu(bas('a: >-\n  b: c\n  d')).a === 'b: c d' && oxu(bas('a: "b: c"')).a === 'b: c', 'oxuyucu blok və dırnaqlı dəyəri oxuyur');
try {
  const b = oxu(fs.readFileSync(path.join(N, 'SKILL.md'), 'utf8')), t = b.description ?? '';
  de(b.name === 'neuron-map', 'ad', String(b.name));
  de(t.length > 0 && t.length <= 1024, 'təsvir 1–1024 işarədir', String(t.length));
  de(/^[\x20-\x7E]*Use BEFORE changing or deleting/.test(t), 'ingiliscə cümlə birincidir', t.slice(0, 80));
  const az = t.indexOf('Proqramın əlaqə şəbəkəsi'), ru = t.indexOf('По-русски:');
  de(az > 0 && ru > az, 'sonra azərbaycanca, sonra rusca', `${az} ${ru}`);
} catch (e) { de(false, 'SKILL.md başlığı oxunur', e.message); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
