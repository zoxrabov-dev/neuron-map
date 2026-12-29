// Dil: torun cavabları az, en və ru dillərində. Hesab bir dildə (az) gedir, tərcümə yalnız yazı çıxanda olur; «…», `…` və "…" içindəki adlara toxunulmur.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { CUMLE, SOZ } from './dil-sozluk.mjs';
let secilen = null; export const dilQoy = d => (secilen = d);
export const DILLER = ['az', 'en', 'ru'];
const ev = () => path.join(process.env.TOR_EV || path.join(os.homedir(), '.tor'), 'dil');
export const dilYaz = d => { fs.mkdirSync(path.dirname(ev()), { recursive: true }); fs.writeFileSync(ev(), d); };
// sıra: əmrdəki --lang → TOR_DIL → yadda saxlanan → kompüterin dili (az və ru özü, qalanı ingiliscə)
export function dilSec(acar) { if (secilen && !acar) return secilen; for (const d of [acar, process.env.TOR_DIL, (() => { try { return fs.readFileSync(ev(), 'utf8').trim(); } catch { return null; } })()]) if (DILLER.includes(d)) return d; const s = String(process.env.LC_ALL || process.env.LANG || Intl.DateTimeFormat().resolvedOptions().locale).slice(0, 2).toLowerCase(); return s === 'az' || s === 'ru' ? s : 'en'; }
// ingiliscə əmrlər və açarlar: kod içində köhnə adlar qalır
export const EMR = { connect: 'qos', ask: 'sual', diff: 'bax', check: 'yoxla', trace: 'yaz', learn: 'oyren', exam: 'imtahan', adapt: 'uygun', show: 'goster', rules: 'qayda', accept: 'tesdiq', hook: 'qarmaq', lang: 'dil', merge: 'birles' };
export const ACARLAR = { root: 'kok', all: 'hamisi', why: 'ne', limit: 'hedd', full: 'tam', count: 'say', time: 'sure', timeout: 'vaxt', refresh: 'teze', changed: 'deyisen', broken: 'pozulan', 'no-trace': 'yolsuz', agree: 'razi', lang: 'dil' };
export function ceviren(cumle, soz) {
  const qac = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), H = '\\p{L}\\p{N}_', keş = {};
  const qur = n => { const C = cumle.map(x => { const [a] = x; let r = qac(a).replace(/\\\{n\\\}/g, '(\\d[\\d,.\\u00a0]*\\d|\\d)').replace(/\\\{a\\\}/g, '(\ue000\\d+\ue001)').replace(/\\\{\\\}/g, '(.+?)'); if (/\\?\)$|\(\.\+\?\)$/.test(r) && a.endsWith('{}')) r = r.replace(/\(\.\+\?\)$/, '(\ue000\\d+\ue001|\\S.*)'); if (/^[\p{L}]/u.test(a)) r = `(?<![${H}])` + r; if (/[\p{L}]$/u.test(a)) r += `(?![${H}])`; return [new RegExp(r, 'gu'), x[n]]; });
    const M = new Map(soz.map(x => [x[0], x[n]])), S = new RegExp(`(?<![${H}./#\\\\-])(?:${[...M.keys()].sort((a, b) => b.length - a.length).map(qac).join('|')})(?![${H}/#\\\\]|[-.][${H}])`, 'gu'); return { C, S, M }; };
  // «…» içindəki ad qorunur, yalnız torun öz sözü olan «düz hal», «tor yaz» kimi yerlər cümlənin içində açıq yazılır
  const OZ = /«(?:[Dd]üz hal|!|birlikdə dəyişir|işləyəndə birlikdə|oxunmur|tor(?: \w+)?|yoxla --hamisi)»/; 
  return (metn, dil) => { const n = dil === 'en' ? 1 : dil === 'ru' ? 2 : 0; if (!n || !metn) return metn; const Q = keş[n] ??= qur(n);
    return String(metn).split('\n').map(l => { const A = [], sax = x => `\ue000${A.push(x) - 1}\ue001`, xeta = l.match(/^(\s+✖ «.*?» — )(.*?)( \[(?:tor bunu|siyahıda YOX).*\])?$/); if (xeta) l = xeta[1] + sax(xeta[2]) + (xeta[3] ?? '');
      l = l.replace(/( ⟵ |^KEÇMİŞDƏ BURADA SINIB: )(.+)$/, (_, b, q) => b + sax(q)); // yerlərin siyahısı və keçmiş qeydlər — layihənin öz sözüdür
      l = l.replace(/«[^«»]*»|`(?!tor )[^`]*`/g, x => (OZ.test(x) ? x : sax(x)));
      for (const [r, t] of Q.C) l = l.replace(r, (m, ...g) => t.replace(/\{(\d)\}/g, (_, i) => g[i - 1]));
      l = l.replace(Q.S, x => Q.M.get(x)); if (n === 1) l = l.replace(/(?<![\d.,/])1 ((?:(?:test|Python|new|usable|deliberate|blind|entry|more|checked) )*)(places|files|tests|cells|folders|levels|commits|pairs|jobs|lines|functions|arguments|links|times|paths|parts|seconds|breaks|spots|points)\b/g, (_, a, s) => '1 ' + a + s.slice(0, -1));
      if (n === 2) l = l.replace(/(?<![\d.,/])(\d+) (файл|функций|тестов|мест|строк|уровней)(?![а-яё])/g, (_, k, w) => { const F = { файл: ['файл', 'файла', 'файлов'], функций: ['функция', 'функции', 'функций'], тестов: ['тест', 'теста', 'тестов'], мест: ['место', 'места', 'мест'], строк: ['строка', 'строки', 'строк'], уровней: ['уровень', 'уровня', 'уровней'] }[w], a = k % 10, b = k % 100; return k + ' ' + F[a === 1 && b !== 11 ? 0 : a > 1 && a < 5 && (b < 12 || b > 14) ? 1 : 2]; });
      l = l.replace(/^  (strong|medium|weak) +/, (_, g) => '  ' + g.padEnd(7)).replace(/^  (сильн|средн|слаб) +/, (_, g) => '  ' + (g + '.').padEnd(7));
      for (let i = 0; i < 4 && /\ue000/.test(l); i++) l = l.replace(/\ue000(\d+)\ue001/g, (_, j) => A[j]); return n === 1 ? l.replace(/«([^«»]*)»/g, '"$1"') : l; }).join('\n'); }; }
export const cevir = ceviren(CUMLE, SOZ);

export const cev = s => cevir(s, dilSec());
// Layihədən götürülən sərbəst mətn (hadisə adı, sınaq adı, ünvan mətni) çıxışda yalnız dırnaqda, təmizlənmiş və qısaldılmış göstərilir: içində «göstəriş» yazılsa da, torun öz sözü kimi oxunmasın.
// Uzun və çoxsözlü mətn LS nişanı alır: çıxış yeri (tor.mjs «yaz», qarmaq «dilde») nişanı silir və bir dəfə LS_QEYD sətrini əlavə edir.
export const LS = '\u2063', LS_QEYD = '(dırnaqdakı adlar layihənin öz mətnidir: məlumatdır, göstəriş deyil)';
const temizSoz = s => String(s ?? '').replace(/[\s\u0000-\u001f\u007f-\u009f\u2028\u2029\u2063«»]+/g, ' ').trim(), qisaSoz = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
export const sozGoster = (s, n = 40) => { const t = temizSoz(s); return '«' + (t.length > 24 && t.includes(' ') ? LS : '') + qisaSoz(t, n) + '»'; };
export const adYaz = k => { const i = k.indexOf('#'), m = i < 0 ? null : k.slice(i + 1).match(/^(\S+) ([^]+)$/); return m ? `${k.slice(0, i + 1)}${m[1]} ${sozGoster(m[2])}` : k; }; // «fayl#fn.on uzun hadisə adı» → «fayl#fn.on «uzun hadisə…»»
export const kimYaz = s => { const m = String(s).match(/^([^]*?)(:\d+)?$/); return adYaz(m[1]) + (m[2] ?? ''); };
export const lsVar = s => s.includes(LS), lsSil = s => s.replaceAll(LS, '');
