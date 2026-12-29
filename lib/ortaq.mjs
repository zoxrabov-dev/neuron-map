// Bütün oxuyucuların ortaq köməkçiləri: heş, SQL-in oxunması.
import { createHash } from 'node:crypto';
export const hes8 = s => createHash('sha1').update(s).digest('hex').slice(0, 8);

const SQL_BAS = /^\s*(?:--[^\n]*\n\s*)*(select|insert|update|delete|create|alter|drop|with|replace|merge|truncate)\b/i;
const SQL_SOZ = new Set(('select from where and or not in is null as on by group order having limit offset insert into values update set delete create table index unique primary key foreign references join left right inner outer full cross using distinct count sum avg min max case when then else end like ilike between exists union all asc desc default autoincrement integer int bigint smallint text varchar char real float double numeric decimal boolean bool blob date time timestamp datetime json jsonb serial if view trigger function returning conflict do nothing begin commit rollback with recursive replace alter add column drop constraint check cascade true false coalesce ifnull nullif cast now current_timestamp strftime lower upper length substr substring trim round abs total over partition row_number rank pragma explain temp temporary virtual').split(' '));
// Mətn SQL-dirsə: { oxu: cədvəllər, yaz: cədvəllər, sutun: sütunlar, yazSutun: yazılan sütunlar }
export function sqlBax(s) {
  if (!SQL_BAS.test(s)) return null;
  const t = s.replace(/--[^\n]*/g, ' ').replace(/'(?:[^']|'')*'/g, "''");
  const oxu = new Set(), yaz = new Set(), sutun = new Set(), yazSutun = new Set(), tek = x => x.replace(/["`[\]]/g, '').split('.').pop().toLowerCase();
  for (const m of t.matchAll(/\b(?:from|join)\s+(?:only\s+)?(["`[]?[\w$.]+["`\]]?)/gi)) if (!SQL_SOZ.has(tek(m[1]))) oxu.add(tek(m[1]));
  for (const m of t.matchAll(/\b(?:insert\s+(?:or\s+\w+\s+)?into|replace\s+into|update(?:\s+or\s+\w+)?|delete\s+from|merge\s+into|truncate(?:\s+table)?|(?:create|alter|drop)\s+(?:temp(?:orary)?\s+)?(?:table|view)(?:\s+if\s+(?:not\s+)?exists)?)\s+(["`[]?[\w$.]+["`\]]?)/gi)) if (!SQL_SOZ.has(tek(m[1]))) yaz.add(tek(m[1]));
  const sil = t.match(/\bdelete\s+from\s+([\w$."`]+)/i); if (sil) oxu.delete(tek(sil[1]));
  const ins = t.match(/\b(?:insert\s+(?:or\s+\w+\s+)?|replace\s+)into\s+[\w$."`]+\s*\(([^)]*)\)/i); if (ins) for (const c of ins[1].split(',')) { const k = tek(c.trim()); if (/^\w+$/.test(k)) yazSutun.add(k); }
  const st = t.match(/\bset\s+([\s\S]*?)(?:\bwhere\b|\breturning\b|$)/i); if (st && /\bupdate\b|\bdo\s+update\b/i.test(t)) for (const m of st[1].matchAll(/([\w$"`.]+)\s*=/g)) yazSutun.add(tek(m[1]));
  for (const m of t.matchAll(/[A-Za-z_][\w$]*/g)) { const k = m[0].toLowerCase(); if (!SQL_SOZ.has(k) && !oxu.has(k) && !yaz.has(k) && !yazSutun.has(k) && k.length > 1 && t[m.index + m[0].length] !== '(') sutun.add(k); }
  return { oxu: [...oxu], yaz: [...yaz], sutun: [...sutun], yazSutun: [...yazSutun] };
}
// SQL mətnini istinadlara çevirir: cədvəl və sütun — 'u' (oxunur) / 'y' (yazılır), elave 'sql'
export function sqlIstinad(s, h, l, ver) { const q = sqlBax(s); if (!q) return false; for (const c of q.oxu) ver(h, 'u', c, l, 'sql'); for (const c of q.yaz) ver(h, 'y', c, l, 'sql'); for (const c of q.sutun) ver(h, 'u', c, l, 'sql'); for (const c of q.yazSutun) ver(h, 'y', c, l, 'sql'); for (const c of sqlSabit(s)) c[0] === '$' ? ver(h, 'u', c.slice(2), l, '') : ver(h, 's', c, l, '=='); return true; }
// sorğunun içindəki sabitlər: hadise = 'order.paid' → ortaq ad; '$.user' (JSON sahəsi) → sahə oxunur
export const sqlSabit = s => { const R = new Set(); for (const m of s.matchAll(/'((?:[^'\n]|''){2,60})'/g)) { const x = m[1].trim(); if (/^\$\.[\w.]+$/.test(x)) R.add('$.' + x.split('.').pop()); else if (/^[\p{L}_][\p{L}\p{N}_.:-]+$/u.test(x) && x.length > 2) R.add(x); } return R; };
// Axtarış qəlibinin (regex) içindəki adlar: /^faktura-(\d+)\.html$/ → 'faktura-*.html'; /class="(?:setir|cem)"/ → 'setir', 'cem'. Yazan yer dəyişəndə belə oxuyan yer səssiz qırılır.
const HTMLSOZ = new Set('class div span table tbody thead tfoot href src html body head script style width height input button label title http https www com org type name value data item true false null undefined function return const text string number'.split(' '));
export function reAd(s) {
  const soz = new Set(), qelib = new Set(); let i = 0;
  const duz = x => { for (const m of x.matchAll(/[\p{L}_$][\p{L}\p{N}_$]*(?:[-:.][\p{L}\p{N}_$]+)*/gu)) { const w = m[0].replace(/^[_$-]+(?=\p{L})/u, ''); if ((w.match(/\p{L}/gu) ?? []).length >= 3 && !HTMLSOZ.has(w.toLowerCase())) soz.add(w); } };
  const oxu = d => { const V = []; let C = [''], son = ''; const bit = () => { if (son) { duz(son); son = ''; } }, qos = x => { C = C.map(c => (x === '*' && c.endsWith('*') ? c : c + x)); }, at = x => { bit(); qos(x); };
    for (; i < s.length;) { const h = s[i]; if (h === ')') { if (d) { i++; break; } i++; continue; }
      if (h === '|') { bit(); V.push(...C); C = ['']; i++; continue; }
      if (h === '\\') { const e = s[i + 1] ?? ''; i += 2; if (/[bBAzZ]/.test(e)) { bit(); continue; } if (/[dDwWsSpP]/.test(e)) { if (/[pP]/.test(e) && s[i] === '{') i = (s.indexOf('}', i) + 1) || s.length; at('*'); } else if (e === 'k') at('*'); else if (/[1-9]/.test(e)) at('*'); else if (/[ntrfv]/.test(e)) at(' '); else if (e === 'u' || e === 'x') { const m = s.slice(i).match(/^(\{[0-9a-fA-F]+\}|[0-9a-fA-F]{2,4})/); i += m?.[0].length ?? 0; at('*'); } else { qos(e); son += e; } }
      else if (h === '[') { i++; if (s[i] === '^') i++; if (s[i] === ']') i++; while (i < s.length && s[i] !== ']') i += s[i] === '\\' ? 2 : 1; i++; at('*'); }
      else if (h === '(') { bit(); i++; let bax = false; const m = s.slice(i).match(/^\?(?:P?<([A-Za-z_]\w*)>|:|=|!|<=|<!|[a-zA-Z]+[:)]|#[^)]*)/); if (m) { i += m[0].length; bax = /^\?(=|!|<=|<!)/.test(m[0]); if (m[1] && m[1].length > 2) soz.add(m[1]); if (/\)$/.test(m[0]) || m[0][1] === '#') continue; } const ic = oxu(d + 1); if (!bax) { if (ic.length * C.length <= 12 && !ic.some(z => z.includes('*')) && !/^[*+?{]/.test(s[i] ?? '')) C = C.flatMap(c => ic.map(z => c + z)); else qos('*'); } }
      else if (h === '.') { i++; at('*'); } else if (h === '^' || h === '$') { bit(); i++; }
      else if (/[*+?]/.test(h) || (h === '{' && /^\{\d*,?\d*\}/.test(s.slice(i)))) { i += h === '{' ? s.slice(i).indexOf('}') + 1 : 1; if (s[i] === '?' || s[i] === '+') i++; if (son) { son = son.slice(0, -1); C = C.map(c => c.slice(0, -1)); } at('*'); }
      else { qos(h); son += h; i++; } }
    bit(); V.push(...C); return V; };
  for (const v of oxu(0).slice(0, 40)) { const q = v.replace(/\*+/g, '*').trim(); if (q.length <= 100 && !/\s{2}/.test(q) && (q.replace(/\*/g, '').match(/\p{L}/gu) ?? []).length >= 3 && /[-_.:/]/.test(q) && !/[<>"'=]/.test(q)) qelib.add(q.replace(/^\*(?=[\p{L}\d])|(?<=[\p{L}\d])\*$/gu, '*')); }
  return { soz: [...soz].slice(0, 60), qelib: [...qelib].slice(0, 12) };
}
