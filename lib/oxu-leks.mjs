// Ümumi oxuyucunun təməli: gizli mətnin süzgəci, sözlərə bölmə (13 dil) və hissə / istinad yığan. Müqavilə: sened/QURULUS.md.
import { hes8, sqlIstinad } from './ortaq.mjs'; import { motarize } from './oxu-pozuq.mjs'; import { sozluAd, gizlet, nisan } from './oxu-gizlet.mjs';

// ---- gizli məlumat ----
const GIZLI = /\b(?:sk|pk|rk)[-_](?:live|test|proj|ant|or)?[-_]?[A-Za-z0-9_-]{12,}|\b(?:AKIA|ASIA)[0-9A-Z]{10,}|\bgh[pousr]_\w{12,}|\bgithub_pat_\w{12,}|\bglpat-[\w-]{12,}|\bxox[abeoprs]-[\w-]{8,}|\bAIza[\w-]{30,}|\beyJ[\w-]{8,}\.[\w-]{4,}|\bya29\.[\w-]{10,}|\bnpm_\w{20,}|\bSG\.[\w-]{12,}|\bhf_\w{16,}|-----BEGIN |:\/\/[^\s/:@*]+:[^\s/@*]+@|\b(?:password|pwd|accountkey|secret|token)\s*=\s*[^\s;*]{4,}/i;
export const GIZLI_AD = /pass(?:word|wd|phrase)?$|pwd$|secret|token$|api_?key|private_?key|access_?key|credential|connection_?string|^dsn$|signing_?key|encryption_?key/i;
// uzun təsadüfi hərf-rəqəm: rəqəm və hərf tez-tez növbələşir (adi adda belə olmur)
export function gizlidir(s) {
  if (s.length < 12) return false; const g = GIZLI.exec(s); if (g && !(/^(?:sk|pk|rk|npm|hf|SG|AIza)/.test(g[0]) && sozluAd(g[0].replace(/[-_.]+$/, '')))) return true; if (s.length < 20) return false;
  for (const m of s.matchAll(/[A-Za-z0-9+=]{20,}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi)) { const x = m[0]; if (x[8] === '-') return true; if (/^[0-9a-f]{32,}$/i.test(x) && /\d/.test(x)) return true; if ((x.match(/[A-Z]?[a-z]{3,}|[A-Z]{3,}/g) ?? []).join('').length > x.length * 0.7) continue; /* ConvertBase64ToPlainText — ad, açar deyil */ let d = 0, k = 0, q = ''; for (const c of x) { const z = c >= '0' && c <= '9' ? 'd' : c >= 'a' && c <= 'z' ? 'a' : c >= 'A' && c <= 'Z' ? 'A' : '+'; if (z === 'd') d++; if (q && z !== q) k++; q = z; } if ((d >= 2 && k / x.length > 0.34) || (x.length >= 32 && k / x.length > 0.45)) return true; }
  return false;
}
const temizle = s => s.replace(/\S{12,}/g, x => (gizlidir(x) ? '***' : x));

// ---- sözlərə bölmə ----
const ID = /[A-Za-z_\u00AA-\uFEFE][\w\u00AA-\uFEFE]*/y, RBID = /(?:@@?|\$)?[A-Za-z_\u00AA-\uFEFE][\w\u00AA-\uFEFE]*[?!]?/y, PSID = /[A-Za-z_]\w*(?:-[A-Za-z_]\w*)*/y, SAY = /(?:0[xXbBoO][\da-fA-F_]+|\d[\d_]*(?:'\d+)*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?)\w*/y;
const OP = /\?->|<=>|===|!==|\.\.\.|\.\.<|\.\.=|<<=|\?\?=|\*\*=|&&=|\|\|=|=>|->|\?\.|::|:=|==|!=|<=|>=|&&|\|\||\?\?|\?:|\+=|-=|\*=|\/=|%=|\|=|&=|\^=|\+\+|--|\.\.|=~|!~|<<|\*\*|!!/y;
const NOQTE = { '?->': '.', '?.': '.', '&.': '.' };
const ICICE = new Set(['kt', 'rs', 'swift', 'dart']), TIRE = new Set(['go', 'java', 'kt', 'cs', 'php', 'rs', 'swift', 'c', 'cpp', 'dart']), HERFLI = new Set(['go', 'java', 'kt', 'cs', 'rs', 'c', 'cpp']), DIEZ = new Set(['rb', 'py', 'ps1', 'php']);
const COX = new Set(['php', 'rb', 'rs', 'ps1']);                               // adi mətn sətirdən-sətirə keçə bilir
const ARA = { kt: 'kt', dart: 'kt', php: 'php', ps1: 'ps1', rb: 'rb', swift: 'swift' };

export function leks(s, dil, php0 = false) {
  const n = s.length, T = [], Q = []; let i = s.charCodeAt(0) === 0xFEFF ? 1 : 0, l = 1; T.serh = Q; const cc = dil === 'c' || dil === 'cpp', php = dil === 'php', rb = dil === 'rb', ps = dil === 'ps1', py = dil === 'py'; let gozleyen = null, derin = 0; const girinti = [0], els = [];
  const push = (t, v, a) => { const k = { t, v, a, l }; T.push(k); return k; }, re = r => { r.lastIndex = i; return r.exec(s); };
  const say = (a, b) => { for (; a < b; a++) if (s.charCodeAt(a) === 10) l++; };
  const setirSonu = () => { const j = s.indexOf('\n', i); return j < 0 ? n : j; };
  const serhSetir = k => { let e = setirSonu(); if (php) { const j = s.slice(i, e).indexOf('?>'); if (j >= 0) e = i + j; } const oz = T[T.length - 1]?.l !== l, q = Q[Q.length - 1], x = s.slice(i + k, Math.min(e, i + 400)).replace(/^[/!]+/, ''); if (oz && q && q[3] && q[1] === l - 1) { q[1] = l; if (q[2].length < 500) q[2] += '\n' + x; } else Q.push([l, l, x, oz]); i = e; };
  const serhBlok = (ac, bag, ic) => { const a = i, l0 = l, oz = T[T.length - 1]?.l !== l; let e; if (!ic) { const j = s.indexOf(bag, i + ac.length); e = j < 0 ? n : j + bag.length; } else { let d = 1; e = i + 2; while (e < n && d) { if (s[e] === '*' && s[e + 1] === '/') { d--; e += 2; } else if (s[e] === '/' && s[e + 1] === '*') { d++; e += 2; } else e++; } } say(a, e); i = e; Q.push([l0, l, s.slice(a + ac.length, Math.min(e, a + 500)).replace(/(\*\/|#>|=end)\s*$/, '').replace(/^\s*\*+ ?/gm, ''), oz]); };
  const icine = (uz, bag, fmt) => { push('p', '${', i); i += uz; ic(bag, fmt); push('p', '$}', i); i++; };
  const tekAd = a => { push('p', '${', a); push('id', a, a); };
  // mətnin içindəki dəyişən yer: '*' yazılır, ifadənin sözləri mətndən sonra gəlir
  const araYer = ara => { const c = s[i], d = s[i + 1];
    // C# $$"""…""": yer '$' sayı qədər '{' ilə açılır, az olanı adi mətndir
    if (typeof ara === 'number') { if (c !== '{') return 0; let k = 1; while (s[i + k] === '{') k++; if (k < ara) { i += k; return '{'.repeat(k); } i += k - ara; icine(ara, '}', true); for (let z = 1; z < ara && s[i] === '}'; z++) i++; return '{'.repeat(k - ara) + '*'; }
    if (ara === 'cs' || ara === 'py') { if (c !== '{') return 0; if (d === '{') { i += 2; return '{'; } icine(1, '}', true); return '*'; }
    if (ara === 'rb') { if (c === '#' && d === '{') { icine(2, '}'); return '*'; } return 0; }
    if (ara === 'php' && c === '{' && d === '$') { icine(1, '}'); return '*'; }
    if (c !== '$' || !d) return 0; if (d === '{') { if (ara === 'ps1') { const j = s.indexOf('}', i); if (j < 0) return 0; push('p', '${', i); push('id', '$' + s.slice(i + 2, j), i); push('p', '$}', j); i = j + 1; return '*'; } icine(2, '}'); return '*'; } if (d === '(' && ara === 'ps1') { icine(2, ')'); return '*'; }
    if (!/[A-Za-z_]/.test(d)) return 0; const a = i++; let ad = re(ID)[0]; i += ad.length; if (ara === 'ps1' && s[i] === ':' && /\w/.test(s[i + 1] ?? '')) { i++; const y = /\w+/y; const z = re(y)[0]; ad += ':' + z; i += z.length; } push('p', '${', a); push('id', (ara === 'kt' ? '' : '$') + ad, a); if (ara === 'php' && s[i] === '-' && s[i + 1] === '>' && /[A-Za-z_]/.test(s[i + 2] ?? '')) { i += 2; push('p', '.', i); const y = re(ID)[0]; push('id', y, i); i += y.length; } push('p', '$}', i); return '*'; };
  const metn = (a, bag, qac, ara, cox) => { const k = push('str', '', a); let b = ''; const L = bag.length; while (i < n) { const c = s[i];
      if (c === bag[0] && (L === 1 || s.startsWith(bag, i))) { if (qac === 'cift' && s[i + 1] === bag) { b += bag; i += 2; continue; } i += L; break; }
      if (c === '\\' && qac === '\\') { const d = s[i + 1]; if (ara === 'swift' && d === '(') { b += '*'; icine(2, ')'); continue; } if (d === '\n') l++; else b += d === 'n' || d === 't' || d === 'r' ? ' ' : /["'\\/$`]/.test(d ?? '') ? d : '\\' + (d ?? ''); i += 2; continue; }
      if (c === '`' && ps && qac === 'cift' && ara) { if (s[i + 1] === '\n') l++; b += s[i + 1] ?? ''; i += 2; continue; }
      if (c === '\n') { if (!cox) break; l++; b += '\n'; i++; continue; }
      if (ara) { const y = araYer(ara); if (y) { b += y; continue; } }
      b += c; i++; } k.v = b; return k; };
  const heredoc = () => { const g = gozleyen; gozleyen = null; for (const [k, ad, girintili, sade] of g) { const r = new RegExp('^' + (girintili ? '[ \\t]*' : '') + ad + '[ \\t]*\\r?$', 'gm'); r.lastIndex = i; const m = r.exec(s), e = m ? m.index : n; let b = ''; const l0 = l; if (sade) { b = s.slice(i, e); say(i, e); i = e; } else while (i < e) { const y = s[i] === '#' ? araYer('rb') : 0; if (y) { b += y; continue; } if (s[i] === '\n') l++; b += s[i++]; } k.v = b; k.l2 = l0; i = m ? e + m[0].length : n; if (s[i] === '\n') { l++; i++; } } };
  const pySetir = () => { if (derin) return; let j = i, w = 0; while (s[j] === ' ' || s[j] === '\t') { w += s[j] === '\t' ? 8 : 1; j++; } if (j >= n ? false : s[j] === '\n' || s[j] === '\r' || s[j] === '#') return; if (j >= n) w = 0; if (w > girinti.at(-1)) { const q = T[T.length - 1]; if (q?.v === ':') { q.v = '{'; girinti.push(w); } } else while (w < girinti.at(-1)) { girinti.pop(); const t = push('p', '}', i); t.l = T[T.length - 2]?.l ?? l; } };
  const rx = () => { const q = T[T.length - 1]; if (!q || q.l !== l) return true; if (q.t === 'id') return /^(if|unless|when|and|or|not|return|while|until|in|then|do|else|elsif|split|match|gsub|sub|scan|puts)$/.test(q.v) || (s[i - 1] === ' ' && !/[ =]/.test(s[i + 1] ?? ' ')); if (q.t !== 'p') return false; return !/^(\)|\]|\}|\$\})$/.test(q.v); };
  const ic = (bag, fmt) => { const ac = bag === ')' ? '(' : bag === '}' ? '{' : null; let d = 0, ic2 = 0; // ic2 — yerin içində açıq ( [ sayı: orada ':' format deyil
    while (i < n) { const c = s[i], c2 = s[i + 1];
      if (c === '\n') { l++; i++; if (gozleyen) heredoc(); if (py && !bag) pySetir(); continue; }
      if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\u00a0' || c === '\u200b') { i++; continue; }
      if (bag && !d) { if (c === bag) return; if (fmt && !ic2 && ((c === ':' && c2 !== ':') || (c === '!' && c2 !== '=' && py))) { while (i < n && s[i] !== bag && s[i] !== '\n') i++; if (s[i] !== bag) return; continue; } }
      if (c === '/' && TIRE.has(dil)) { if (c2 === '/') { serhSetir(2); continue; } if (c2 === '*') { serhBlok('/*', '*/', ICICE.has(dil)); continue; } }
      if (c === '#' && DIEZ.has(dil) && !(php && c2 === '[')) { serhSetir(1); continue; }
      if (ps && c === '<' && c2 === '#') { serhBlok('<#', '#>'); continue; }
      if (php && c === '?' && c2 === '>') { push('p', ';', i); i += 2; htmlAra(); continue; }
      if (rb && c === '=' && s.startsWith('=begin', i) && (i === 0 || s[i - 1] === '\n')) { serhBlok('=begin', '\n=end'); continue; }
      if (rb && c === '_' && s.startsWith('__END__', i) && (i === 0 || s[i - 1] === '\n')) { i = n; return; }
      if ((cc || dil === 'cs' || dil === 'swift') && c === '#' && onSoz()) continue;
      // mətnlər
      if (c === '"' || c === "'") { const q3 = c + c + c;
        if (s.startsWith(q3, i) && (dil === 'java' || dil === 'kt' || dil === 'cs' || dil === 'swift' || dil === 'dart' || py) && (c === '"' || dil === 'dart' || py)) { const a = i; let q = q3; if (dil === 'cs') while (s[a + q.length] === '"') q += '"'; i += q.length; metn(a, q, dil === 'kt' || dil === 'cs' ? '' : '\\', ARA[dil], true); continue; }
        if (c === "'" && HERFLI.has(dil)) { const m = re(/'(?:\\(?:u\{[^}]*\}|[^\n']{1,9}|')|[^'\\\n]{1,2})'/y); if (m) { push('num', m[0], i); i += m[0].length; } else { i++; if (dil === 'rs') { const y = re(ID); if (y) i += y[0].length; } } continue; }
        const a = i++; const cift = c === '"'; metn(a, c, ps ? 'cift' : '\\', cift || dil === 'dart' ? ARA[dil] : null, COX.has(dil)); continue; }
      if (dil === 'cs' && (c === '$' || c === '@')) { const m = re(/[$@]+("+)/y); if (m) { const a = i, uc = m[1].length >= 3, q = uc ? m[1] : '"'; i += m[0].length - m[1].length + q.length; const d2 = m[0].includes('$'); metn(a, q, uc ? '' : m[0].includes('@') ? 'cift' : '\\', d2 ? (uc && m[0][1] === '$' ? m[0].indexOf('"') : 'cs') : null, uc || m[0].includes('@')); continue; } }
      if (c === '`') { if (dil === 'go') { const a = i++; metn(a, '`', '', null, true).xam = true; continue; } if (dil === 'kt' || dil === 'swift') { const j = s.indexOf('`', i + 1); if (j > 0 && j - i < 200) { push('id', s.slice(i + 1, j), i); i = j + 1; continue; } } if (ps) { i++; if (s[i] === '\r') i++; if (s[i] === '\n') { l++; i++; T[T.length - 1] && (T[T.length - 1].davam = l); } continue; } if (php || rb) { const a = i++; metn(a, '`', '\\', null, true); continue; } }
      if (php && c === '<' && s.startsWith('<<<', i)) { const m = re(/<<<[ \t]*(['"]?)(\w+)\1\r?\n/y); if (m) { const k = push('str', '', i), r = new RegExp('^[ \\t]*' + m[2] + '\\b', 'gm'); i += m[0].length; l++; r.lastIndex = i; const e = r.exec(s), son = e ? e.index : n; let b = ''; while (i < son) { if (m[1] !== "'") { const y = araYer('php'); if (y) { b += y; continue; } } if (s[i] === '\n') l++; b += s[i++]; } k.v = b; i = Math.max(i, e ? e.index + e[0].length : n); continue; } }
      if (rb && c === '<' && c2 === '<') { const m = re(/<<([~-]?)(['"`]?)([A-Z_]\w*)\2/y), q = T[T.length - 1]; if (m && (m[1] || m[2] || !q || q.t === 'p' || s[i - 1] === ' ')) { const k = push('str', '', i); (gozleyen ??= []).push([k, m[3], m[1] !== '', m[2] === "'"]); i += m[0].length; continue; } }
      if (ps && c === '@' && (c2 === '"' || c2 === "'")) { const m = re(/@(["'])[ \t]*\r?\n/y); if (m) { const a = i; i += m[0].length; l++; const k = metn(a, '\n' + m[1] + '@', '', m[1] === '"' ? 'ps1' : null, true); l++; void k; continue; } }
      if (dil === 'rs' && (c === 'r' || c === 'b')) { const m = re(/b?r(#*)"/y); if (m) { const a = i; i += m[0].length; metn(a, '"' + m[1], '', null, true); continue; } if (c === 'b' && (c2 === '"' || c2 === "'")) { i++; continue; } }
      if (dil === 'dart' && c === 'r' && (c2 === "'" || c2 === '"')) { const a = i, q = s.startsWith(c2 + c2 + c2, i + 1) ? c2 + c2 + c2 : c2; i += 1 + q.length; metn(a, q, '', null, q.length > 1); continue; }
      if (cc && (c === 'R' || c === 'L' || c === 'u' || c === 'U')) { const m = re(/(?:u8|[uUL])?R"([^\s()\\]{0,16})\(/y); if (m) { const a = i; i += m[0].length; metn(a, ')' + m[1] + '"', '', null, true); continue; } const y = re(/(?:u8|[uUL])(?=")/y); if (y) { i += y[0].length; continue; } }
      if (dil === 'swift' && c === '#' && (c2 === '"' || c2 === '#')) { const m = re(/(#+)("""|")/y); if (m) { const a = i; i += m[0].length; metn(a, m[2] + m[1], '', null, m[2].length > 1); continue; } }
      if (py && /[rbfuRBFU]/.test(c)) { const m = re(/([rbfuRBFU]{1,2})("""|'''|"|')/y); if (m) { const a = i, r = /r/i.test(m[1]); i += m[0].length; metn(a, m[2], r ? '' : '\\', /f/i.test(m[1]) ? 'py' : null, m[2].length > 1); continue; } }
      if (rb) {
        if (c === '%') { const m = re(/%([wWiIqQr]?)([([{<|!])/y), q = T[T.length - 1]; if (m && (m[1] || !q || q.t === 'p') && !(q && (q.t === 'num' || q.v === ')') && !m[1])) { const a = i, ac2 = m[2], bg = { '(': ')', '[': ']', '{': '}', '<': '>' }[ac2] ?? ac2; i += m[0].length; let d2 = 1, b = ''; const l0 = l; while (i < n) { if (s[i] === '\\') { b += s[i + 1] ?? ''; i += 2; continue; } if (s[i] === bg && !--d2) { i++; break; } if (s[i] === ac2 && ac2 !== bg) d2++; if (s[i] === '\n') l++; b += s[i++]; } if (/[wWiI]/.test(m[1])) { push('p', '[', a); for (const w of b.split(/\s+/)) if (w) { push(/i/i.test(m[1]) ? 'sym' : 'str', w, a).l = l0; push('p', ',', a); } push('p', ']', i); } else push(m[1] === 'r' ? 're' : 'str', b, a).l = l0; continue; } }
        if (c === '/' && rx()) { const m = re(/\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n])*\/[a-z]*/y); if (m) { push('re', m[0], i); i += m[0].length; continue; } }
        if (c === ':' && c2 !== ':' && s[i - 1] !== ':') { if (c2 === '"') { const a = i; i += 2; metn(a, '"', '\\', 'rb', false).t = 'sym'; continue; } const m = re(/:([A-Za-z_]\w*[?!=]?|\[\]=?|[+\-*/<=>!]+)/y); if (m && !/\w/.test(s[i - 1] ?? ' ')) { let z = m[1]; if (/=$/.test(z) && /^[ >=]/.test(s.slice(i + m[0].length - 1 + 1))) z = z.replace(/=$/, ''); push('sym', z, i); i += 1 + z.length; continue; } }
        const m = /[@$A-Za-z_\u00AA-\uFEFE]/.test(c) && re(RBID); if (m) { let z = m[0]; if (/[?!]$/.test(z) && (s[i + z.length] === '=' && !/[=~>]/.test(s[i + z.length + 1] ?? '') || (s[i + z.length] === ':' && z.at(-1) === '?' && s[i + z.length + 1] === ':') )) z = z.slice(0, -1); push('id', z, i); i += z.length; continue; }
        if (c === '&' && c2 === '.') { push('p', '.', i); i += 2; continue; } }
      if ((php || ps) && c === '$') { if (ps && c2 === '(') { push('p', '(', i); i += 2; d += ac === '(' ? 1 : 0; continue; } const m = re(ps ? /\$(?:\{[^}\n]+\}|(?:\w+:)?\w+|[?^$_])/y : /\$[A-Za-z_\u00AA-\uFEFE][\w\u00AA-\uFEFE]*/y); if (m) { if (ps && m[0] === '$PSScriptRoot' && /[\\/]/.test(s[i + 13] ?? '')) { const y = re(/\$PSScriptRoot[\w\\/.-]+/y)[0]; push('str', '*' + y.slice(13), i).yol = true; i += y.length; continue; } push('id', m[0].replace(/[{}]/g, ''), i); i += m[0].length; continue; } push('p', '$', i++); continue; }
      if (ps && c === '-' && /[A-Za-z]/.test(c2 ?? '') && /[\s(,|{]/.test(s[i - 1] ?? ' ')) { const m = re(/-[A-Za-z]\w*:?/y); push('par', m[0].replace(':', ''), i); i += m[0].length; continue; }
      if (ps && (c === '.' || c === '\\') && /[\\/.]/.test(c2 ?? '')) { const m = re(/\.{1,2}[\\/][\w\\/.*-]+/y); if (m) { push('str', m[0].replace(/\\/g, '/'), i).yol = true; i += m[0].length; continue; } }
      const cd = s.charCodeAt(i); if ((cd > 64 && cd < 91) || (cd > 96 && cd < 123) || cd === 95 || cd >= 0xAA) { const m = re(ps ? PSID : ID); if (m) { push('id', m[0], i); i += m[0].length; continue; } }
      if (cd > 47 && cd < 58) { const m = re(SAY); push('num', m[0], i); i += m[0].length; continue; }
      if (c === '{' || c === '(' || c === '[') { if (c === ac) d++; if (c !== '{') ic2++; derin += c === '{' && !py ? 0 : 1; push('p', c, i++); continue; }
      if (c === '}' || c === ')' || c === ']') { if (c === bag) d--; if (c !== '}' && ic2) ic2--; derin = Math.max(0, derin - (c === '}' && !py ? 0 : 1)); push('p', c, i++); continue; }
      const m = re(OP); if (m && !(m[0] === '<<' && cc && false)) { let z = m[0]; if (z === '->' && (php || cc)) z = '.'; else if (z === '..' && dil === 'dart') z = '.'; else z = NOQTE[z] ?? z; if (z === '?:' && dil !== 'kt' && !php) { push('p', '?', i++); continue; } if (z === '!!' && dil !== 'kt') { push('p', '!', i++); continue; } push('p', z, i); i += m[0].length; continue; }
      if (php && c === '.' && c2 === '=') { push('p', '+=', i); i += 2; continue; }
      push('p', php && c === '.' ? '~' : c, i++);                              // PHP-də '.' mətnləri birləşdirir, üzv nöqtəsi '->'-dır
    } };
  // C / C# / Swift ön sözləri (#include, #define, #if …)
  const onSoz = () => { let j = i - 1; while (j >= 0 && (s[j] === ' ' || s[j] === '\t')) j--; if (j >= 0 && s[j] !== '\n') return false; const m = re(/#[ \t]*(\w+)/y); if (!m) return false; if (dil === 'swift' && !/^(if|elseif|else|endif|warning|error)$/.test(m[1])) return false; let e = i; for (;;) { const k = s.indexOf('\n', e); if (k < 0) { e = n; break; } if (s[k - 1] === '\\' || (s[k - 1] === '\r' && s[k - 2] === '\\')) { e = k + 1; continue; } e = k; break; } const x = s.slice(i + m[0].length, e); const net = a => { let d = 0; for (let k = a; k < T.length; k++) if (T[k].t === 'p') { if (T[k].v === '{' || T[k].v === '(') d++; else if (T[k].v === '}' || T[k].v === ')') d--; } return d; };
    if (/^if/.test(m[1])) els.push([T.length, -1]); else if (/^el/.test(m[1]) && els.length) { const o = els.at(-1); if (o[1] < 0) { o[1] = T.length; o[2] = net(o[0]); } } else if (m[1] === 'endif') { const o = els.pop(); if (o && o[1] >= 0 && o[2] !== 0) T.length = o[1]; }
    if (cc) { if (m[1] === 'include') { const y = x.match(/^\s*([<"])([^>"]+)[>"]/); if (y) push('pp', 'include', i).yol = y[1] === '<' ? '<' + y[2] + '>' : y[2]; } else if (m[1] === 'define') { const y = x.match(/^\s+(\w+)(\(([^)]*)\))?([\s\S]*)/); if (y) { const k = push('pp', 'define', i); k.ad = y[1]; k.p = y[2] ? y[3].split(',').map(z => z.trim()).filter(Boolean) : null; k.deyer = y[4].replace(/\\\r?\n/g, ' ').trim(); k.l1 = l; say(i, e); k.l2 = l; i = e; return true; } } }
    say(i, e); i = e; return true; };
  // PHP faylında kod olmayan yer
  T.html = []; const htmlAra = () => { const a = i, r = /<\?(?:php\b|=)?/g; r.lastIndex = i; let m; while ((m = r.exec(s)) && s.startsWith('<?xml', m.index)); const e = m ? m.index : n; if (e > a) T.html.push([a, e]); say(a, e); i = m ? e + m[0].length : n; };
  if (s.startsWith('#!', i)) i = setirSonu(); if (php && !php0) htmlAra(); if (py) pySetir();
  while (i < n) { ic(null); if (i < n) i++; } if (py) while (girinti.length > 1) { girinti.pop(); push('p', '}', n); }
  if (rb) rbAc(T); return T;
}
// Ruby: 'end' ilə bağlanan sözlər mötərizə kimi işarələnir
function rbAc(T) { let dovr = -1; for (let i = 0; i < T.length; i++) { const t = T[i]; if (t.t !== 'id') continue; const q = T[i - 1], s = T[i + 1]; if (q?.v === '.' || q?.v === '::' || (s?.v === ':' && s.a === t.a + t.v.length) || (q?.t === 'id' && q.v === 'def' && q.l === t.l)) continue; const bas = !q || q.l < t.l || (q.t === 'p' && !/^(\)|\]|\}|\$\})$/.test(q.v)) || (q.t === 'id' && /^(else|do|then|begin|return|and|or|not)$/.test(q.v));
    if (t.v === 'end') t.bag = true; else if (/^(class|module|begin|case)$/.test(t.v)) t.ac = true; else if (t.v === 'def') { let k = i + 1; if (T[k + 1]?.v === '.') k += 2; const e = T[k]; k++; if (T[k]?.v === '(' && T[k].l === t.l) { let d = 0; for (; k < T.length; k++) { if (T[k].v === '(') d++; if (T[k].v === ')' && !--d) { k++; break; } } } if (!(T[k]?.v === '=' && T[k].l === T[k - 1].l && (T[k - 1] !== e || T[k].a > e.a + e.v.length))) t.ac = true; else t.tek = k; }
    else if (/^(if|unless|while|until|for)$/.test(t.v) && bas) { t.ac = true; if (/^(while|until|for)$/.test(t.v)) dovr = t.l; } else if (t.v === 'do') { if (dovr === t.l) dovr = -1; else t.ac = true; } } }

const AC = new Set(['(', '[', '{', '${']), BAG = new Set([')', ']', '}', '$}']), CUT = { ')': '(', ']': '[', '}': '{', '$}': '${' };
export function cutle(T) { const m = new Int32Array(T.length).fill(-1), st = []; for (let i = 0; i < T.length; i++) { const t = T[i]; if (t.ac) st.push(i); else if (t.bag) { let k = st.length - 1; while (k >= 0 && !T[st[k]].ac) k--; if (k >= 0) { m[i] = st[k]; m[st[k]] = i; st.length = k; } } else if (t.t !== 'p') continue; else if (AC.has(t.v)) st.push(i); else if (BAG.has(t.v)) { let k = st.length - 1; const o = CUT[t.v]; while (k >= 0 && k > st.length - 12 && T[st[k]].v !== o) { if (T[st[k]].ac || (T[st[k]].v === '{' && o !== '{')) { k = -1; break; } k--; } if (k >= 0 && T[st[k]].v === o) { m[i] = st[k]; m[st[k]] = i; st.length = k; } } } return m; }

// 'total' ortaq SQL süzgəcində açar söz sayılır, amma çox işlənən sütun adıdır: ayrıca yazılır
export function sqlVer(s, h, l, ver) { if (!sqlIstinad(s, h, l, ver)) return false; if (/\btotal\b(?!\s*\()/i.test(s.replace(/'[^']*'/g, ''))) ver(h, new RegExp('\\b(insert\\s+into[^(]*\\([^)]*|set\\s[^;]*?)\\btotal\\b' + (/^\s*update/i.test(s) ? '\\s*=' : ''), 'i').test(s) ? 'y' : 'u', 'total', l, 'sql'); return true; }

export const setirSay = s => { let l = 1; for (let i = s.indexOf('\n'); i >= 0; i = s.indexOf('\n', i + 1)) l++; return l; };
const faylAd = yol => yol.split(/[\\/]/).pop();
// Sadə yığan: kod olmayan fayllar üçün (hissə, istinad, heş)
export function yigan(yol, metn, dil) {
  const H = [{ ad: faylAd(yol), nov: 'fayl', a: 1, b: setirSay(metn), ata: -1 }], G = [[]], R = [], var2 = new Set(), I = [], X = [], KOR = [];
  const ver = (h, nov, ad, l, x = '') => { if (nov === 's' && ad.length > 15 && gizlidir(ad)) return; if (ad === '' || ad == null) return; const k = h + '\0' + nov + '\0' + ad + '\0' + x; if (var2.has(k)) return; var2.add(k); R.push([h, nov, ad, l, x]); };
  // təsadüfi görünən dəyər (UUID, heş, id) atılmır: kod oxuyucusunun yazdığı nişanın eynisi yazılır ki, məlumat faylı ↔ kod əlaqəsi itməsin
  const nisanli = s => { const k = s.trim().replace(/\s+/g, ' '), g = gizlet(k); return g !== k && !gizlidir(g) ? g : nisan(k); };
  const metnVer = (h, s, l, x = '') => { if (gizlidir(s)) { if (s.trim().length <= 120) ver(h, 's', nisanli(s), l, x); return; } if (sqlVer(s, h, l, ver)) return; const k = s.trim().replace(/\s+/g, ' '); if (k.length >= 2 && k.length <= 120 && /[\p{L}\d]/u.test(k)) ver(h, 's', k, l, x); };
  const DR = [0], hisse = (ad, nov, a, b, ata, x = {}) => { while (DR[ata] >= 40) ata = H[ata].ata; DR[H.length] = (DR[ata] ?? 0) + 1; /* 40 qatdan dərin hissə 40-cıya bağlanır */ H.push({ ad: /^(fn|metod|sinif)$/.test(nov) && !GIZLI.test(ad) ? String(ad) : temizle(String(ad)), nov, a, b, ata, ...x }); G.push([]); return H.length - 1; };
  const soz = (h, x) => { if (x) G[h].push(x); };
  const qat = (alt, h0 = 0, sahib = null) => { const M = alt.h.map((h, k) => (k ? -1 : h0)); alt.h.forEach((h, k) => { if (!k) return; H.push({ ...h, ata: M[h.ata] < 0 ? h0 : M[h.ata] }); G.push(null); M[k] = H.length - 1; }); if (alt.h[0].say) soz(h0, alt.h[0].hes); for (const [h, nov, ad, l, x] of alt.r) { if (nov === 's' && gizlidir(ad)) continue; ver(h ? M[h] : sahib ? sahib(l) : h0, nov, ad, l, x); } I.push(...alt.i); for (const [ad, h, mb, oz] of alt.x) X.push([ad, h < 0 ? h : M[h], mb, oz]); KOR.push(...alt.kor); return M; };
  const bitir = () => { H.forEach((h, k) => { if (!G[k]) return; h.hes = hes8(G[k].join(' ')); h.say = G[k].length; if (h.qeyd) h.qeyd = temizle(h.qeyd); }); return { dil, h: H, r: R, i: I, x: X, kor: KOR }; };
  return { H, R, I, X, KOR, G, ver, metnVer, hisse, soz, qat, bitir };
}
// Kod üçün yığan: hissə və görünmə sahəsi söz aralığı ilə verilir, istinadın sahibi — onu saxlayan ən kiçik hissə
export function bina(yol, metn, dil, T) {
  const n = T.length, m = cutle(T), Y = yigan(yol, metn, dil), H = Y.H; H[0]._a = 0; H[0]._b = n; const F = [{ a: 0, b: n, ata: -1, y: new Map(), h: 0 }], elan = new Uint8Array(n);
  const v = i => T[i]?.v, id = i => T[i]?.t === 'id', p = (i, x) => T[i]?.t === 'p' && T[i].v === x, son = i => (m[i] > i ? m[i] : i), bagli = (i, son0) => (m[i] > i ? m[i] : son0 ?? n);
  const hisse = (ad, nov, a, b, ata, x) => { b = Math.max(a + 1, Math.min(b, n)); const h = Y.hisse(ad, nov, T[a]?.l ?? 1, Math.max(T[a]?.l ?? 1, T[b - 1]?.l2 ?? T[b - 1]?.l ?? 1), ata, x); H[h]._a = a; H[h]._b = b; return h; };
  const sahe = (a, b, ata, h) => { F.push({ a, b, ata, y: new Map(), h }); return F.length - 1; };
  let us, sh; const bax = (ad, i) => { for (let k = sh[i]; k >= 0; k = F[k].ata) if (F[k].y.has(ad)) return F[k].y.get(ad); return undefined; };
  const sinifi = h => { for (let k = h; k > 0; k = H[k].ata) if (H[k].nov === 'sinif') return k; return 0; };
  const argSay = o => { const e = m[o]; if (e < 0) return -1; if (e === o + 1) return 0; let c = 1; for (let i = o + 1; i < e; i++) { if (T[i].t === 'p') { if (T[i].v === '...' && (dil !== 'swift')) return -1; if (T[i].v === ',' && i < e - 1) c++; } i = son(i); } return c; };
  // mətnin rolu (oxu-js ilə eyni): 'emit(' — çağırışın arqumenti, '==' — tutuşdurulur, 'status:' — sahəyə yazılır, '[' — siyahı
  const QOL = /^(\?|:|\?\?|\|\|)$/, qolBas = i => { const s = T[i + 1]; if (!(T[i - 1]?.t === 'p' && QOL.test(T[i - 1].v)) || !(s?.t === 'p' && /^(:|,|\)|\?\?|\|\|)$/.test(s.v))) return i; let sual = 0, iki = 0; for (let j = i - 1; j >= 0 && j > i - 200; j--) { const t = T[j]; if (t.t !== 'p') continue; if (BAG.has(t.v)) { if (!(m[j] >= 0 && m[j] < j)) return i; j = m[j]; continue; } if (t.v === '(' || t.v === ',') return iki > sual ? i : j + 1; if (t.v === '?') sual++; else if (t.v === ':') iki++; else if (AC.has(t.v) || /^(;|=>|=|[-+*/.%&|^]=)$/.test(t.v)) return i; } return i; }; // şərtli arqumentin qolu (oxu-js ilə eyni)
  const rol = (i, k) => { const q = T[i - 1], s = T[i + 1], TT = /^(==|===|!=|!==|=~|-eq|-ne)$/; if ((q && TT.test(q.v) && q.t !== 'str') || (s && TT.test(s.v) && s.t !== 'str') || /^(case|when)$/.test(q?.t === 'id' ? q.v : '')) return '=='; if (q?.t === 'p' && /^(=|:|=>)$/.test(q.v) && (T[i - 2]?.t === 'id' || T[i - 2]?.t === 'str') && (q.v !== '=' || p(i - 3, '.') || p(i - 3, '->')) && !p(i - 3, '?')) return T[i - 2].v + ':'; if (k >= 0 && T[k].v === '(' && id(k - 1) && !/^(if|while|for|foreach|switch|match|return|when|elseif|until|unless)$/.test(v(k - 1)) && (k === i - 1 || q.v === ',')) return v(k - 1) + '('; const a = qolBas(i); if (a !== i && k >= 0 && T[k].v === '(' && id(k - 1) && !/^(if|while|for|foreach|switch|match|return|when|elseif|until|unless)$/.test(v(k - 1)) && (k === a - 1 || p(a - 1, ','))) return v(k - 1) + '('; if (k >= 0 && T[k].v === '[' && !id(k - 1) && (k === i - 1 || q.v === ',')) return '['; if (dil === 'rb' && q?.t === 'id' && q.l === T[i].l && !/^(if|unless|and|or|not|return|puts|then|else|in|when|do|raise)$/.test(q.v)) return q.v + '('; return ''; };
  const bitir = istinad => {
    us = new Int32Array(n); sh = new Int32Array(n); { const uz = h => h._b - h._a, sira = H.map((h, i) => i).sort((a, b) => uz(H[b]) - uz(H[a]) || a - b); for (const k of sira) us.fill(k, H[k]._a, Math.min(n, H[k]._b)); const s2 = F.map((f, i) => i).sort((a, b) => (F[b].b - F[b].a) - (F[a].b - F[a].a) || a - b); for (const k of s2) sh.fill(k, F[k].a, Math.min(n, F[k].b)); }
    for (let i = 0; i < n; i++) istinad(i, us[i]);
    for (let i = 0; i < n; i++) if (T[i].t === 'pp') { if (T[i].v === 'define') Y.soz(us[i], T[i].ad + ' ' + T[i].deyer); } else if (!(T[i].t === 'p' && T[i].v === '')) Y.soz(us[i], T[i].v);
    { const bit = new Map(), eyni = new Map(), tmz = x => (x ?? '').replace(/<\/?(summary|param|returns|remarks|see|c)\b[^>]*>/g, '').replace(/^[\s/*#=-]+|[\s*/=-]+$/g, '').replace(/\s+/g, ' ').slice(0, 200), S = T.serh; for (const q of S) { if (q[3]) bit.set(q[1], q); else eyni.set(q[0], q); } const bas = S[0]; if (bas && bas[0] <= 3) { const x = tmz(bas[2]); if (x) H[0].qeyd = x; } H.forEach((h, k) => { if (!k || h.qeyd) return; const o = bit.get(h.a - 1), x = tmz((o && !(o === bas && bas[0] <= 1 && k > 1) ? o : eyni.get(h.a))?.[2]); if (x.length > 2) h.qeyd = x; }); }
    for (const h of H) { delete h._a; delete h._b; } const o = Y.bitir(), pz = motarize(T, m); if (pz) o.pozuq = pz;
    // faylın öz izi: bütün sözlər sırası ilə; sətir sonu yalnız ifadəni bitirə biləndə yazılır
    const iz = []; for (let i = 0; i < n; i++) { iz.push(T[i].t[0] + (T[i].tam ?? T[i].v)); if (i + 1 < n && T[i + 1].l > (T[i].l2 ?? T[i].l) && !(T[i].t === 'p' && /^([,;([{.:?=<>+*/%&|^!~-]|&&|\|\||=>|->|::|\?\?|[-+*/%&|^]=)$/.test(T[i].v)) && !(T[i + 1].t === 'p' && /^([)\]}.,;:?]|\?\.|&&|\|\||::|->)$/.test(T[i + 1].v))) iz.push('\n'); } o.iz = hes8(iz.join(' ')); return o; };
  return { ...Y, T, m, n, F, elan, v, id, p, son, bagli, hisse, sahe, bax, sinifi, argSay, rol, bitir };
}
