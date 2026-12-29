// 5-ci qat: yaddaş. Tarixçə (git): nə nə ilə birlikdə dəyişir, harada tez-tez sınır. Nəticələr: hər pozulma yazılır, sinirlər ondan öyrənir.
import fs from 'node:fs'; import path from 'node:path'; import { git as gitAc } from './yerli.mjs';
const git = (kok, a) => { const r = gitAc(kok, a); return r.status === 0 ? r.stdout : null; };
const DUZ = /\b(fix|fixes|fixed|bug|hotfix|regress|revert|repair|broken|crash)\w*|düzəl|düzəliş|səhv|xəta|bərpa|geri qayt|pozul|sınıb|исправ|ошибк|баг|почин|откат/i;
const TERIF = /(?:^|\s)(?:function\s*\*?|class|const|let|var|def|func|fn|fun|sub|interface|type|enum|struct|trait|impl|public|private|protected|static)\s+(?:async\s+|function\s+|[\w<>[\],\s]*?\s)?([A-Za-z_$][\w$]*)\s*(?=[=(:{<]|$)/;

// → { son, n, fayl: { f: [neçə dəfə, neçəsi düzəliş] }, cut: [[a, b, ehtimal, neçə dəfə]], hal: { açar: [neçə, düzəliş] } }
export function tarixce(kok, S, { n = 1200, kohne = null, enCox = 25, bitis = 'HEAD' } = {}) {
  const alt = (git(kok, ['rev-parse', '--show-prefix']) ?? '').trim(), son = (git(kok, ['rev-parse', bitis]) ?? '').trim(); if (!son) return null; if (kohne?.son === son) return kohne;
  const m = git(kok, ['log', bitis, '--no-merges', '-n', String(n), '-U0', '--no-color', '--no-ext-diff', '-M', '--format=%x01%H%x02%ct%x02%s', '-p', '--', '.']); if (m == null) return null;
  const say = new Map(), cut = new Map(), dz = new Map(), hal = new Map(); let nc = 0; const sinaqDeyil = f => S.F.has(f);
  for (const b of m.split('\x01').slice(1)) { const i = b.indexOf('\n'), [, , ad] = b.slice(0, i < 0 ? undefined : i).split('\x02'), F = new Set(), U = new Set(), duz = DUZ.test(ad ?? ''); let f = null; if (i < 0) continue;
    for (const l of b.slice(i + 1).split('\n')) { if (l.startsWith('+++ ')) { const x = l.slice(4).trim(); f = x === '/dev/null' ? null : x.replace(/^b\//, ''); if (f && alt) f = f.startsWith(alt) ? f.slice(alt.length) : null; if (f && sinaqDeyil(f)) F.add(f); else f = null; continue; } if (!f) continue; let s = null; if (l.startsWith('@@')) s = l.replace(/^@@[^@]*@@ ?/, ''); else if ((l[0] === '+' || l[0] === '-') && l[1] !== ' ' && l[1] !== '\t') s = l.slice(1); if (!s) continue; const t = s.match(TERIF); if (!t) continue; const k = S.F.get(f).us[0].get(t[1]); if (k) U.add(k); }
    if (!F.size || F.size > enCox) continue; nc++; for (const x of F) { say.set(x, (say.get(x) ?? 0) + 1); if (duz) dz.set(x, (dz.get(x) ?? 0) + 1); } for (const x of U) { const h = hal.get(x) ?? hal.set(x, [0, 0]).get(x); h[0]++; if (duz) h[1]++; }
    const el = (L, guc) => { const A = [...L]; if (A.length < 2 || A.length > 14) return; const g = guc / Math.sqrt(A.length - 1); for (const x of A) for (const y of A) if (x !== y) { const k = x + '\0' + y, c = cut.get(k) ?? cut.set(k, [0, 0]).get(k); c[0] += g; c[1]++; } }; el(F, 1); el(U, 1); }
  const C = []; for (const [k, [g, s]] of cut) { if (s < 2) continue; const [a, b] = k.split('\0'), T = say.get(a) ?? hal.get(a)[0]; /* fayl yolunda da «#» ola bilər */ C.push([a, b, +Math.min(1, g / (T + 1)).toFixed(3), s]); }
  return { son, n: nc, fayl: Object.fromEntries([...say].map(([f, s]) => [f, [s, dz.get(f) ?? 0]])), cut: C.filter(c => c[2] >= 0.04), hal: Object.fromEntries(hal) }; }

// nəticə: { deyisen: [açar], pozulan: [açar], proqnoz: [[açar, ehtimal]], tapan, qeyd } → sinirlərin düzəlişi
export function oyren(S, neticeler, { sur = 0.35 } = {}) { const C = new Map(); // (a → b) → vurğu
  for (const z of neticeler) { const T = z.deyisen.filter(k => S.N.has(k)), P = new Set(z.pozulan.filter(k => S.N.has(k))); if (!T.length) continue;
    for (const p of P) { const x = (z.yollar ?? {})[p]; if (x) for (const [a, b] of x) { const k = a + '\0' + b; C.set(k, Math.min(3, (C.get(k) ?? 1) * (1 + sur))); } else for (const t of T) { const k = t + '\0' + p; C.set(k, Math.min(3, (C.get(k) ?? 1) * (1 + 2 * sur))); } }
    for (const [k0, g] of z.proqnoz ?? []) { if (P.has(k0) || g < 0.5 || !z.tam) continue; const x = (z.yollar ?? {})[k0]; if (!x?.length) continue; const [a, b] = x.at(-1), k = a + '\0' + b; C.set(k, Math.max(0.5, (C.get(k) ?? 1) * (1 - sur / 6))); } }
  return [...C].filter(([, c]) => Math.abs(c - 1) > 0.02).map(([k, c]) => [...k.split('\0'), +c.toFixed(3)]); }
