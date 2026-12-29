// Fayl ümumiyyətlə oxunurmu, və onda mənası olan nəsə dəyişibmi. İki sual, hər ikisi sübutla:
//   pozuq — [sətir, səbəb]: dilin öz ayrıştırıcısı faylı qəbul etmir (JS və TS — Node, JSON — JSON.parse, Python — ast; oxu_py.py-də); qalan dillərdə mötərizələr bağlanmır
//   iz    — şərh və boşluq çıxılmış mətnin barmaq izi. «Yalnız şərh və ya boşluq dəyişib» sözü yalnız iz eyni qalanda deyilir
import vm from 'node:vm'; import mod from 'node:module'; import { spawnSync } from 'node:child_process'; import { hes8 } from './ortaq.mjs';
const setir = (m, i) => { let l = 1; for (let k = m.indexOf('\n'); k >= 0 && k < i; k = m.indexOf('\n', k + 1)) l++; return l; };
const sus = fn => { const e = process.emitWarning; process.emitWarning = () => {}; try { return fn(); } finally { process.emitWarning = e; } };
// Node 26 tip siləndən «transform» rejimini çıxarıb (ERR_INVALID_ARG_VALUE): onda «strip» ilə yoxlanır. «strip»-in dəstəkləmədiyi düzgün yazılış (enum, namespace) başqa kodla gəlir və pozuq sayılmır
let REJIM = 'transform';
const tipSil = m => { try { return mod.stripTypeScriptTypes(m, { mode: REJIM }); } catch (e) { if (REJIM !== 'transform' || e.code !== 'ERR_INVALID_ARG_VALUE') throw e; REJIM = 'strip'; return mod.stripTypeScriptTypes(m, { mode: REJIM }); } };

// JS / TS: əvvəl adi skript (CommonJS), alınmasa modul. JSX oxunmur: ona hökm verilmir. deqiq — sətri tapmaq üçün Node ayrıca açılır (yalnız səhv olanda)
const JSX = /(?:^|[(,=:?&|{;[]|\breturn|\bdefault|=>)\s*<(?:[A-Za-z][\w.:-]*(?:\s[^<>]*|\s*\/)?>|[A-Za-z][\w.:-]*\s*$|>)/m, metnsiz = m => m.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|`(?:[^`\\]|\\[\s\S])*`|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, x => (x[0] === '/' ? ' ' : '0'));
export function jsPozuq(yol, m, deqiq = false) { const x = jsYoxla(yol, m, deqiq); return x && !/\.[cm]?ts$/i.test(yol) && JSX.test(metnsiz(m)) ? null : x; }
// .d.ts (və .d.*.ts) elandır, proqram deyil: yazılışı proqram kimi yoxlanmır
function jsYoxla(yol, m, deqiq) { if (/\.[jt]sx$/i.test(yol) || /\.d(\.[^./\\]+)?\.[cm]?ts$/i.test(yol)) return null; m = m.replace(/^\uFEFF/, '').replace(/^#!.*/, ''); const ts = /\.[cm]?ts$/i.test(yol); let x = null;
  if (!ts) try { new vm.Script('(async function (exports, require, module, __filename, __dirname) {' + m + '\n})'); return null; } catch (e) { x = [+(String(e.stack).match(/^evalmachine\.<anonymous>:(\d+)/)?.[1] ?? 1), e.message]; }
  if (mod.stripTypeScriptTypes) { try { sus(() => tipSil(m)); return null; } catch (e) { if (e.code !== 'ERR_INVALID_TYPESCRIPT_SYNTAX') return null; if (ts && tipAraliqli(m)) return null; if (ts || /^\s*(import|export)\b/m.test(m)) x = [1, String(e.message).split('\n')[0]]; } } else if (ts || /^\s*(import|export)\b/m.test(m)) return null;
  if (deqiq && !ts && /^\s*(import|export)\b/m.test(m)) { const r = spawnSync(process.execPath, ['--check', '--input-type=module', '-'], { input: m, encoding: 'utf8', timeout: 4000, windowsHide: true, env: { ...process.env, NODE_OPTIONS: '' } }); if (r.status === 0) return null; const s = r.stderr?.match(/^\[stdin\]:(\d+)/m), t = r.stderr?.match(/^SyntaxError: (.+)$/m); if (s && t) x = [+s[1], t[1]]; }
  return x; }

// Node-un tip siləni «f<<T>(x: T) => T>()» yazılışında '<<'-ni sürüşmə kimi oxuyur: ayrılmış yazılış qəbul olunursa, fayl pozuq deyil
const TIP_IKI = /<<(?=\s*(?:const\s+)?[A-Za-z_$][\w$]*(?:(?:\s*,|\s+extends\b|\s*=)[^;]{0,200}?)?>\s*\()/g;
function tipAraliqli(m) { const a = m.replace(TIP_IKI, '< <'); if (a === m) return false; try { sus(() => tipSil(a)); return true; } catch (e) { return e.code !== 'ERR_INVALID_TYPESCRIPT_SYNTAX'; } }

// şərh yazmağa icazə verən JSON-lar pozuq sayılmır
const SERHLI = /(^|\/)((ts|js)config[^/]*\.json|\.(eslintrc|babelrc|swcrc|jshintrc|hintrc)(\.json)?|devcontainer\.json|(language|settings|launch|tasks|extensions|keybindings)\.json|[^/]*\.code-workspace|deno\.json|api-extractor\.json|tslint\.json|(turbo|nx|biome|wrangler|renovate|rush|lerna|jsr|components)\.json)$|(^|\/)\.vscode\/|\.(jsonc|json5)$/i;
export function jsonPozuq(yol, m) { if (SERHLI.test(yol)) return null; if (m.charCodeAt(0) === 0xFEFF) return [1, 'faylın əvvəlində görünməyən işarə (BOM) var: proqramların çoxu belə JSON-u oxumur']; if (!m.trim()) return [1, 'fayl boşdur']; try { JSON.parse(m); return null; } catch (e) { let serh = false; try { JSON.parse(m.replace(/"(?:[^"\\\n]|\\.)*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, x => (x[0] === '"' ? x : ' ')).replace(/"(?:[^"\\\n]|\\.)*"|,(?=\s*[}\]])/g, x => (x[0] === '"' ? x : ' '))); serh = true; } catch { /* şərh deyil, əsl səhvdir */ } const p = e.message.match(/at position (\d+)/), l = e.message.match(/line (\d+)/); return [l ? +l[1] : p ? setir(m, +p[1]) : m.split('\n').length, e.message.replace(/\s*\(line.*$/, '').replace(/,?\s*(?:\.{3})?"[\s\S]*is not valid JSON$/, '').slice(0, 90), ...(serh ? ['serh'] : [])]; } }

// ---- iz: sətir və dırnaq içini qoruyaraq şərhi və artıq boşluğu çıxarır ----
const BLOK = { css: ['/*', '*/'], sql: ['/*', '*/'], html: ['<!--', '-->'], vue: ['<!--', '-->'], svelte: ['<!--', '-->'] }, SETIR = { sql: '--' };
function cixar(m, dil, scss) { const [a, b] = BLOK[dil], s = SETIR[dil] ?? (scss ? '//' : null); let r = '', i = 0; const n = m.length, markup = dil !== 'css' && dil !== 'sql';
  while (i < n) { const c = m[i]; if (m.startsWith(a, i)) { const k = m.indexOf(b, i + a.length); r += ' '; i = k < 0 ? n : k + b.length; continue; } if (s && m.startsWith(s, i) && (s !== '//' || m[i - 1] !== ':')) { const k = m.indexOf('\n', i); i = k < 0 ? n : k; continue; }
    if (!markup && (c === '"' || c === "'")) { let k = i + 1; while (k < n && m[k] !== c) k += m[k] === '\\' && dil === 'css' ? 2 : 1; r += m.slice(i, k + 1); i = k + 1; continue; } r += c; i++; }
  return r; }
// girinti və sətir mənalı olan dillər: yalnız bütöv şərh sətri, boş sətir və sətir sonundakı boşluq çıxılır; çoxsətirli mətn ola bilən faylda şərhə oxşayan sətir də saxlanır
const setirli = (m, dil) => { const coxlu = /<<[-~]?\s*["'\\]?\w|[|>][+-]?\d?\s*$|"""|'''|^=begin/m.test(m); return m.split('\n').map(s => s.replace(/\s+$/, '')).filter(s => s && (coxlu || !/^\s*[#;]/.test(s) || (dil === 'docker' && /^#\s*(syntax|escape)\s*=/.test(s)) || (dil === 'sh' && /^#!/.test(s)) || (!/^(ini|properties)$/.test(dil) && /^\s*;/.test(s)))).join('\n'); };
export function izi(m, dil, scss = false) { if (dil === 'json') try { return hes8(JSON.stringify(JSON.parse(m))); } catch { return hes8(m); }
  if (BLOK[dil]) return hes8(cixar(m, dil, scss).replace(/\s+/g, ' ').trim()); if (/^(yaml|toml|ini|properties|env|sh|docker|make|rb)$/.test(dil)) return hes8(setirli(m, dil)); return hes8(m.replace(/[ \t]+$/gm, '').trim()); }

// sözlərə bölünmüş dillər (Go, Java, C#, PHP …) və CSS / SQL: mötərizə bağlanmırsa — [sətir, səbəb]. Yalnız əvvəl düz olan fayl üçün xəbər verilir (qiriq.mjs)
export function motarize(T, m) { for (let i = 0; i < T.length; i++) if (T[i].t === 'p' && m[i] < 0 && /^[()[\]{}]$/.test(T[i].v)) return [T[i].l ?? 1, `«${T[i].v}» mötərizəsinin cütü yoxdur`]; return null; }
export function metnMotarize(m, dil, scss = false) { const st = [], C = { ')': '(', ']': '[', '}': '{' }, s = cixar(m, dil, scss).replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\]|\\.)*'/g, x => x.replace(/[^\n]/g, ' ')); let l = 1; for (const c of s) { if (c === '\n') l++; else if ('([{'.includes(c)) st.push([c, l]); else if (C[c]) { if (st.at(-1)?.[0] !== C[c]) return [l, `«${c}» mötərizəsinin cütü yoxdur`]; st.pop(); } } return st.length ? [st.at(-1)[1], `«${st.at(-1)[0]}» mötərizəsi bağlanmayıb`] : null; }
