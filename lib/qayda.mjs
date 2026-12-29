// 6-cı qat: qaydalar. Layihənin öz qanunları: hansı papka hansına toxunmur (istiqamət), nə cüt gəzir (dil faylları), nə qorunur (sahibin sözü).
// Tor istiqamət və cütləri özü tapıb təklif edir; «qoruma»nı insan yazır: { "yer": "src/odenis", "soz": "pul hesabı — əvvəl soruş" }.
import path from 'node:path';
const qrup = f => { const p = path.posix.dirname(f).split('/'); if (p[0] === '.') return null; return p.slice(0, /^(src|lib|app|packages|apps|pkg|internal|source)$/.test(p[0]) && p.length > 1 ? 2 : 1).join('/'); };
const bag = S => { const m = new Map(); for (const [f, x] of S.F) { if (/^(md|txt|json|yaml|css)$/.test(x.o.dil)) continue; const a = qrup(f); if (!a) continue; for (const z of x.o.i) { const g = S.coz(f, z[1]), b = g && qrup(g); if (!b || a === b) continue; const k = a + '\0' + b; (m.get(k) ?? m.set(k, []).get(k)).push([f, g, z[3]]); } } return m; };
// cüt yalnız verilənlər faylları arasında olur (dil faylları, ayar nüsxələri): açarları oxşar iki kod faylı (iki sınaq faylı) cüt deyil
const verilen = (S, f) => { const x = S.F.get(f); return !!x && (/^(json|yaml|toml|ini|env|properties)$/.test(x.o.dil) || (/^(js|ts|py)$/.test(x.o.dil) && !x.o.h.some(h => /^(fn|metod|sinif|cagri)$/.test(h.nov)))); };
const acarlar = (S, f) => { const x = S.F.get(f), s = new Set(); if (x) for (const r of x.o.r) if (r[1] === 'y' && r[4] !== 'sql') s.add(r[2]); return s; };

// qaydalar.json və ayar.json layihə ilə gəlir — etibarsız girişdir: yalnız kodun gözlədiyi formada olan qeydlər qalır, qalanı sayılıb atılır
const obyekt = x => !!x && typeof x === 'object' && !Array.isArray(x), metn = x => typeof x === 'string' && x.trim() !== '';
const sade = q => Object.fromEntries(Object.entries(q).filter(([, v]) => v === null || typeof v !== 'object'));
const SEKIL = { istiqamet: q => metn(q.kim) && metn(q.kimi) && { ...sade(q), say: Number.isFinite(q.say) ? q.say : 0 }, cut: c => Array.isArray(c.fayllar) && c.fayllar.length > 0 && c.fayllar.every(metn) && { ...sade(c), fayllar: c.fayllar },
  qoruma: q => metn(q.yer) && (q.soz === undefined || typeof q.soz === 'string') && { ...sade(q), soz: q.soz ?? 'əvvəl soruş' } };
export function qaydaYoxla(j) { const Q = {}; let atilan = 0; for (const [k, duz] of Object.entries(SEKIL)) { if (j[k] === undefined) continue; const L = Array.isArray(j[k]) ? j[k] : [j[k]]; Q[k] = Array.isArray(j[k]) ? L.map(x => obyekt(x) && duz(x)).filter(Boolean) : []; atilan += L.length - Q[k].length; } return { Q, atilan }; }
export function ayarYoxla(j) { const A = { ...j }; let atilan = 0; if (A.oxunma !== undefined && !metn(A.oxunma)) { const L = Array.isArray(A.oxunma) ? A.oxunma : [A.oxunma]; A.oxunma = Array.isArray(A.oxunma) ? L.filter(x => typeof x === 'string') : []; atilan += L.length - A.oxunma.length; } if (A.python !== undefined && typeof A.python !== 'string') { delete A.python; atilan++; } return { A, atilan }; }

export function teklif(S) { const m = bag(S), istiqamet = [], cut = [], D = new Map(); for (const [k, L] of m) { const [a, b] = k.split('\0'); if (L.length >= 4 && !m.has(b + '\0' + a) && !/test|spec|sinaq|script|tool|bench|example/i.test(a)) istiqamet.push({ kim: b, kimi: a, say: L.length }); }
  for (const f of S.F.keys()) { if (!verilen(S, f)) continue; const d = path.posix.dirname(f) + '\0' + f.split('.').pop(), s = acarlar(S, f); if (s.size >= 6 && s.size < 4000) (D.get(d) ?? D.set(d, []).get(d)).push([f, s]); }
  for (const L of D.values()) { if (L.length < 2 || L.length > 60) continue; const gor = new Set(); for (const [f, s] of L) { if (gor.has(f)) continue; const Q = L.filter(([g, t]) => { let o = 0; for (const x of s) if (t.has(x)) o++; return o / (s.size + t.size - o) >= 0.85; }).map(x => x[0]); if (Q.length > 1) { Q.forEach(x => gor.add(x)); cut.push({ fayllar: Q }); } } }
  return { istiqamet, cut, qoruma: [] }; }

// cəm formalı açarın kökü: note_one, note_few, note.other → «note»+ayırıcı; cəm forması deyilsə null (CLDR-in altı forması)
const cemKok = x => { const m = /^(.+?)([_.-])(?:zero|one|two|few|many|other)$/.exec(x); return m ? m[1] + m[2] : null; };
export function qaydaPozuldu(Q, K, Y, fayllar) { const R = [], D = new Set(fayllar); if (!Q) return R;
  const kb = bag(K), yb = bag(Y); for (const q of Q.istiqamet ?? []) { const k = q.kim + '\0' + q.kimi, evvel = new Set((kb.get(k) ?? []).map(z => z[0] + z[1])); const t = (yb.get(k) ?? []).filter(z => D.has(z[0]) && !evvel.has(z[0] + z[1])); if (t.length) R.push({ agir: 2, nov: 'istiqamət', ad: q.kim + ' → ' + q.kimi, metn: `«${q.kim}» indiyə qədər «${q.kimi}» papkasına heç vaxt bağlanmayıb (əksinə ${q.say} bağ var)`, kim: t.map(z => z[0] + ':' + z[2]) }); }
  for (const c of Q.cut ?? []) { if (!c.fayllar.some(f => D.has(f))) continue; const A = c.fayllar.filter(f => Y.F.has(f) && verilen(Y, f)); if (A.length < 2) continue; /* köhnə versiyanın saxladığı kod cütləri sayılmır */ const ye = new Map(A.map(f => [f, acarlar(Y, f)])), ko = new Map(A.map(f => [f, acarlar(K, f)])), hamisi = new Set(A.flatMap(f => [...ye.get(f)]));
    /* cəm forması dildən dilə dəyişir (ingiliscə one/other, rusca one/few/many/other): «file_few» açarının ingiliscə faylda olmaması çatışmazlıq deyil. Fayl açarı o zaman «verir» ki, ya özü, ya da eyni kökün başqa cəm forması onda var */ const esasY = new Map(), esaslar = (M, f) => { const k = (M === ye ? 'y' : 'k') + f; let s = esasY.get(k); if (!s) esasY.set(k, s = new Set([...M.get(f)].map(cemKok).filter(Boolean))); return s; }, var_ = (M, f, x) => M.get(f).has(x) || (!!cemKok(x) && esaslar(M, f).has(cemKok(x)));
    for (const x of hamisi) { const yox = A.filter(f => !var_(ye, f, x)); if (!yox.length || yox.length === A.length) continue; if (A.every(f => var_(ye, f, x) === var_(ko, f, x))) continue; R.push({ agir: 3, nov: 'cüt', ad: x, metn: `«${x}» ${A.filter(f => ye.get(f).has(x)).join(', ')} faylında var, cütündə yoxdur`, kim: yox }); } }
  // qorunan yer: papka, fayl və ya bir hüceyrə («fayl#ad») — toxunanda xatırladılır, qərarı insan verir
  const deydi = y => { const [f, ad] = y.split('#'); if (!ad) return [...D].filter(x => x === y || x.startsWith(y.replace(/\/?$/, '/'))); return D.has(f) && K.N.get(y)?.hes !== Y.N.get(y)?.hes ? [y] : []; };
  for (const q of Q.qoruma ?? []) { const kim = deydi(q.yer); if (kim.length) R.push({ agir: 1, nov: 'qorunan yer', ad: q.yer, metn: `qorunan yer, layihənin qeydi: «${q.soz}»`, kim }); }
  return R; }
