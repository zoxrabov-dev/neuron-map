#!/usr/bin/env node
// Claude Code qarmağı: stdin-dən hadisəni oxuyur, deməyə sözü varsa, stdout-a cavab yazır. Dörd hadisə:
//   Read-dən sonra                — bu fayla koddan görünməyən nə bağlıdır (fayl üçün bir dəfə)
//   Yazıdan əvvəl                 — yalnız dəqiq qırıq (agir 3) və ya qorunan yer: saxlayır və səbəbini deyir. Qırıq — sessiyada bir dəfə; qorunan yer — hər fərqli yazıda
//                                   (fayl və papka qaydası qrafsız yoxlanır: yeni fayl, .env, notebook da saxlanır). Eyni yazının təkrarı keçir
//   Yazıdan / Bash-dan sonra      — qırılan əlaqəni, ehtimal olunan qırığı və gizli bağı deyir (yıxılan əmr də fayl dəyişə bilər: PostToolUseFailure)
//   Yazı alətləri: Edit, Write, MultiEdit, NotebookEdit və adında yazma sözü olan MCP alətləri
//   .tor daxilində simvolik keçid — qarmaq heç nə yazmır (əmr sətri kimi) və bunu sessiyada bir dəfə deyir; daxili xəta susmur: «yoxlanmadı (daxili xəta)». İkisi də yazını saxlamır
//   Stop                          — dəqiq qırıq qalıbsa, bir dəfə saxlayır; dəyən sınaqlar işləməyibsə, bir sətir xatırladır
// Vaxt bitəndə yoxlanmamış işi bildirir (yazıdan əvvəl də; yazı saxlanmır). Çıxış kodu həmişə 0: qarmaq AI-nin işini ilişdirməməlidir.
import { cev, kimYaz, lsVar, lsSil, LS_QEYD } from '../lib/dil.mjs'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { yerlidir, kecid, ac as yaddasAc, acMohurlu, bagla } from '../lib/yerli.mjs'; import { sinaqIsleyir } from './sinaq-emri.mjs';

const VAXT = +process.env.TOR_QARMAQ_VAXT || 3500;                           // ms, prosesin başından: bundan sonra cavab gözlənmir
// iri layihədə şəbəkə daha uzun qurulur: hər hadisəyə (oxuyanda, yazıdan əvvəl və sonra, iş bitəndə) layihənin ölçüsünə görə vaxt verilir, 8 saniyədən çox yox
const vaxtTap = g => { if (process.env.TOR_QARMAQ_VAXT) return VAXT; try { return Math.min(8000, VAXT + fs.statSync(path.join(g.kok, '.tor', '2-huceyre', 'oxu.json')).size * 26e-5); } catch { return VAXT; } };
// dilin öz sözləri: ortaq olsa da, əlaqə demək deyil (typeof x === 'string')
const ADI = /^(string|number|boolean|object|function|undefined|symbol|bigint|null|none|true|false|int|float|str|bool|list|dict|any|utf-?8|ascii|text|json|html|get|post|put|patch|delete|default|error|ok|yes|no|on|off)$/i;
const hes = (...x) => createHash('sha1').update(x.join('\0')).digest('hex').slice(0, 12), /* yaddaş (sessiya, hal, cavab, yavas, torun keşi) yalnız bu kompüterin möhürü ilə oxunur: git pull ilə gələn açıq mətnli fayl yoxdur sayılır. ayar.json — açıq fayldır (acJson) */ json = f => { try { return JSON.parse(acMohurlu(fs.readFileSync(f))); } catch { return null; } }, acJson = f => { try { return JSON.parse(yaddasAc(fs.readFileSync(f))); } catch { return null; } }, muhur = x => bagla(JSON.stringify(x));
const gozle = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms), qisa = (z, n) => (z.length > n ? z.slice(0, n - 1) + '…' : z), soz = (h, L) => ({ hookSpecificOutput: { hookEventName: h, additionalContext: L.join('\n') } });

// ---- sessiyanın yaddaşı: .tor/5-yaddas/sessiya/<sessiya>.json — yalnız ad, açar və heş; kodun özü yazılmır ----
// fayl: bu sessiyanın dəyişdiyi fayllar; kohne: sessiyadan əvvəlki qırıqlar; dur: Stop-da deyilənlər; xat / sinaq: xatırladılan / yoxlanmış hal
// a[agent]: { oxu: ipucu verilən fayllar, de: deyilən bağ və qırıqlar (qırıq — sözü ilə: eyni yerdə başqa qırıq yenə deyilir), yazi: saxlanan yazılar, red: { yazının heşi: saxlayanda deyilənlər } } — alt-agentin söhbəti ayrıdır, ona ayrıca deyilir
// red «de»dən ayrıdır: həmin qırıq ikinci dəfə saxlamır, amma BAŞQA yazı onu fayla salanda yazıdan sonra bir dəfə deyilir; saxlanan yazının özü təkrar edilibsə, deyilmiş sayılır
const yeri = (g, ad) => path.join(g.kok, '.tor', '5-yaddas', 'sessiya', ad), sesOxu = g => json(yeri(g, g.ses + '.json')), agent = (s, g) => (s.a[g.kim] ??= { oxu: [], de: [], yazi: [] });
const elave = (L, X) => { const B = new Set(L); for (const x of X) if (!B.has(x)) { B.add(x); L.push(x); } if (L.length > 4000) L.splice(0, L.length - 4000); };
const yerAc = g => { fs.mkdirSync(yeri(g, ''), { recursive: true }); if (!fs.existsSync(yeri(g, '.gitignore'))) fs.writeFileSync(yeri(g, '.gitignore'), '*\n'); };
// yazı: öz nömrəli qaralaması + ad dəyişmə; fayl başqa prosesdə açıqdırsa, bir az gözləyib təkrar edir
function atomYaz(f, metn) { const m = `${f}.${process.pid}-${Math.random().toString(36).slice(2, 8)}`; fs.writeFileSync(m, metn); for (let i = 0; ; i++) try { fs.renameSync(m, f); return; } catch (e) { if (i === 6) { fs.rmSync(m, { force: true }); throw e; } gozle(8); } }
// oxu → dəyiş → yaz: eyni anda iki qarmaq işləsə də, heç birinin qeydi itmir (kilid; yiyəsi ölmüş kilid 3 saniyədən sonra sayılmır). Alınmasa — false
function sesYaz(g, fn) { const f = yeri(g, g.ses + '.json'), k = f + '.kilid'; let fd = null, son = null;
  for (let i = 0; i < 80 && fd === null; i++) try { fd = fs.openSync(k, 'wx'); } catch (e) { son = e; if (e.code === 'ENOENT') { try { yerAc(g); } catch (x) { icXeta = x; return false; } continue; } try { if (Date.now() - fs.statSync(k).mtimeMs > 3000) fs.rmSync(k, { force: true }); } catch { /* elə indicə açılıb */ } gozle(5); }
  if (fd === null) { if (son?.code !== 'EEXIST') icXeta = son; return false; }
  try { const s = sesOxu(g) ?? { v: 1, basladi: new Date().toISOString(), fayl: [], kohne: [], dur: [], xat: '', sinaq: '', a: {} }; fn(s, agent(s, g)); atomYaz(f, muhur(s)); return true; } catch (e) { icXeta = e; return false; } finally { try { fs.closeSync(fd); fs.rmSync(k, { force: true }); } catch { /* özü köhnələcək */ } } }

// ---- daxili xəta «yoxlandı, heç nə tapılmadı» kimi görünməməlidir: bir sətir (yığın izi yox); yazı saxlanmır ----
let icXeta = null;
const xetaSozu = (h, nov, e) => { const m = `TOR: ${nov === 'oxu' ? 'bu fayl' : nov === 'son' ? 'son dəyişiklik' : 'bu yazı'} yoxlanmadı (daxili xəta: «${qisa(`${e?.name ?? 'Error'}: ${e?.message ?? e}`.replace(/[\s\u0000-\u001f«»]+/g, ' ').trim(), 120)}»)`; return nov === 'son' ? { systemMessage: m } : soz(h, [m]); };

// ---- hadisə → iş; bizə aid deyilsə — null ----
// ---- qorunan yer: fayl və ya papka qaydası yalnız yoldan yoxlanır — qraf da, yazının yeni mətni də lazım deyil («fayl#ad» qaydasına qraf lazımdır) ----
// yol həm yazıldığı kimi, həm də simvolik keçidlər açılmış halda tutuşdurulur; Windows və macOS-da hərfin böyüklüyü fərq etmir
function qorunanlar(g) { let Q; try { Q = JSON.parse(fs.readFileSync(path.join(g.kok, '.tor', '6-qayda', 'qaydalar.json'), 'utf8')).qoruma.filter(q => typeof q?.yer === 'string' && q.yer && !q.yer.includes('#')); } catch { return []; } if (!Q.length) return [];
  const bir = (z, n) => String(z ?? '').replace(/[\s\u0000-\u001f«»]+/g, ' ').trim().slice(0, n), k = z => (/^(win32|darwin)$/.test(process.platform) ? z.toLowerCase() : z), H = [g.fayl];
  try { let x = path.join(g.kok, g.fayl); const son = []; while (!fs.existsSync(x) && path.dirname(x) !== x) { son.unshift(path.basename(x)); x = path.dirname(x); } H.push(path.relative(fs.realpathSync.native(g.kok), path.join(fs.realpathSync.native(x), ...son)).replace(/\\/g, '/')); } catch { /* yalnız yazıldığı kimi */ }
  return Q.filter(q => H.some(h => k(h) === k(q.yer) || k(h).startsWith(k(q.yer.replace(/\/?$/, '/'))))).map(q => ({ agir: 1, nov: 'qorunan yer', ad: bir(q.yer, 300), metn: `qorunan yer, layihənin qeydi: «${bir(q.soz, 140)}»`, kim: [g.fayl] })); }
// işçi cavab verə bilməyəndə (qrafda olmayan fayl, vaxt, xəta) deyilən rədd; yaddaşı sessiya faylından ayrı nişandır: sessiyanı işçisiz yaratmaq köhnə qırıqları bu sessiyaya yazardı
const nisan = g => yeri(g, `${g.ses}.${hes(g.kim, g.yh)}.qoru`), icazeSozu = 'Sahibin icazəsi varsa, eyni yazını təkrar et — keçəcək.', qirSetir = q => `  ${q.agir === 3 ? '✖' : q.agir === 2 ? '!' : '·'} ${qisa(q.metn, 260)}${q.kim.length ? ' ⟵ ' + q.kim.slice(0, 10).map(kimYaz).join(', ') + (q.kim.length > 10 ? ` +${q.kim.length - 10}` : '') : ''}`;
const siyahi = (L, n) => [...L.slice(0, n), ...(L.length > n ? [`  … +${L.length - n}`] : [])], redd = (bas, L, son) => ({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: [`TOR: bu yazı hələ fayla düşməyib. ${bas}`, ...siyahi(L, 5), son].join('\n') } });

// MCP yazı aləti; «content»i faylın bütöv mətni sayılan yalnız write/create alətləridir (əlavə edən, yamayan alətdə o, parçadır)
const MCP = /^mcp__.*(write|edit|create|update|patch|replace).*/, butovYazi = (t, ti) => t === 'Write' || (MCP.test(t) && /(^|_)(write|create|create_or_update|overwrite)(_?text)?(_?file)?$/i.test(t.split('__').pop()) && !ti.append && !ti.edits && (!ti.mode || /^(w|write|rewrite|overwrite)$/i.test(ti.mode)));
// bu kompüterdə qoşulmuş ən yaxın qovluq: layihənin içində yad (kodla gələn) .tor onu susdurmur. Belə qovluq yoxdursa — ən yaxın .tor (ona inanılmır, qarmaq susur)
const kokAx = d => { let yad = null; if (d) for (let x = path.resolve(d); ; x = path.dirname(x)) { if (fs.existsSync(path.join(x, '.tor', 'ayar.json'))) { if (yerlidir(x)) return x; yad ??= x; } if (path.dirname(x) === x) break; } return yad; };
function girish(x) { const t = x.tool_name ?? '', ti = x.tool_input ?? {}, h = x.hook_event_name, mcp = MCP.test(t) && ti.owner === undefined && ti.repo === undefined && !ti.dryRun /* uzaq anbara yazan alət yerli faylı dəyişmir */, yazi = /^(Edit|Write|MultiEdit|NotebookEdit)$/.test(t) || mcp, faylli = (t === 'Read' || yazi) && h !== 'Stop';
  const p = t === 'NotebookEdit' ? ti.notebook_path ?? ti.file_path : mcp ? ti.file_path ?? ti.path ?? ti.filename : ti.file_path;
  const nov = h === 'PostToolUse' ? (t === 'Read' ? 'oxu' : yazi || /^(Bash|PowerShell)$/.test(t) ? 'sonra' : null) : h === 'PostToolUseFailure' && /^(Bash|PowerShell)$/.test(t) ? 'sonra' : h === 'PreToolUse' && yazi ? 'evvel' : h === 'Stop' && x.stop_hook_active !== true ? 'son' : null; if (!nov) return null;
  if (faylli && typeof p !== 'string') return null; const yer = faylli ? path.resolve(x.cwd ?? '.', p) : null;
  // Windows-da statSync həddən uzun fayl adını bəzən mövcud olmayan fayl kimi qaytarır.
  // Tək yol hissəsini yoxlayırıq. Uzun, lakin düzgün qurulmuş tam yolu kəsmirik.
  if (yer && process.platform === 'win32' &&
      yer.slice(path.parse(yer).root.length).split(path.sep).some(hisse => hisse.length > 255)) {
    throw new RangeError('ENAMETOOLONG');
  }
  if (mcp && fs.statSync(yer, { throwIfNoEntry: false })?.isDirectory()) return null; const kok = faylli ? kokAx(path.dirname(yer)) : kokAx(x.cwd) ?? kokAx(process.env.CLAUDE_PROJECT_DIR); if (!kok) return null;
  const fayl = faylli ? path.relative(kok, yer).replace(/\\/g, '/') : null; if (faylli && /^(\.tor\/|\.\.\/|$)/.test(fayl)) return null;
  return { nov, hadise: h, t, ti, kok, fayl, cwd: x.cwd ?? kok, ses: String(x.session_id ?? 'adsiz').replace(/[^\w-]/g, '_').slice(0, 80), kim: String(x.agent_id ?? ''), ms: x.duration_ms, yarimciq: !!(ti.run_in_background || x.tool_response?.interrupted) }; }
const yaziHes = g => hes(g.fayl, g.ti.old_string ?? '', g.ti.new_string ?? '', String(!!g.ti.replace_all), g.ti.content ?? '', ...(/^(Edit|Write)$/.test(g.t) ? [] : [JSON.stringify(g.ti)]));
// yazı alətinin diskdə yaradacağı mətn (MultiEdit: düzəlişlər sıra ilə); yazı özü alınmayacaqsa (köhnə mətn yoxdur və ya bir neçə yerdədir) və ya hesablana bilmirsə (NotebookEdit) — null
function yeniMetn(m, { t, ti }) { const crlf = m.includes('\r\n'), n = z => String(z ?? '').replace(/\r\n/g, '\n'), son = z => (crlf ? z.replace(/\n/g, '\r\n') : z); if (butovYazi(t, ti)) return typeof ti.content === 'string' ? son(n(ti.content)) : null; if (t === 'NotebookEdit') return null;
  const E = Array.isArray(ti.edits) ? ti.edits : [ti]; let d = n(m); for (const e of E) { const k = n(e?.old_string ?? e?.oldText ?? e?.old_text), y = n(e?.new_string ?? e?.newText ?? e?.new_text); if (!k || k === y) return null; const i = d.indexOf(k); if (i < 0) return null; if (e.replace_all) d = d.split(k).join(y); else if (d.indexOf(k, i + 1) < 0) d = d.slice(0, i) + y + d.slice(i + k.length); else return null; } return E.length ? son(d) : null; }

// ---- yazının apardığı söz ----
// çıxan və gələn sətirlər: baş və son ortaq hissə atılır, arada ən uzun ortaq sıra tapılır; yeri və ya boşluğu dəyişən sətir çıxmış sayılmır
function ferq(a, b) { let i = 0, n = a.length, m = b.length; while (i < n && i < m && a[i] === b[i]) i++; while (n > i && m > i && a[n - 1] === b[m - 1]) { n--; m--; } const w = m - i + 1, C = [], G = []; let x = i, y = i;
  if ((n - i) * (m - i) < 4e6) { const T = new Uint16Array((n - i + 1) * w); for (let p = n - i - 1; p >= 0; p--) for (let q = m - i - 1; q >= 0; q--) T[p * w + q] = a[i + p] === b[i + q] ? T[(p + 1) * w + q + 1] + 1 : Math.max(T[(p + 1) * w + q], T[p * w + q + 1]);
    while (x < n && y < m) if (a[x] === b[y]) { x++; y++; } else if (T[(x - i + 1) * w + y - i] >= T[(x - i) * w + y - i + 1]) C.push(x++); else G.push(y++); }
  for (; x < n; x++) C.push(x); for (; y < m; y++) G.push(y); const g = new Set(G.map(z => b[z].trim())); return { cixan: C.filter(z => a[z].trim() && !g.has(a[z].trim())), gelen: G.map(z => b[z]) }; }
// Çıxan sətirdəki söz geri gəlmirsə (sahə, açar, vəziyyətin adı) — o sətir toxunulmuş sayılır; yalnız əlavə heç nə aparmır.
// → { gelen, L: [{ l: köhnə faylda sətir, itib: [gəlməyən sözlər], setir, ust: sətir + onu bürüyən çağırışın başı }] }: hadisənin yükü dəyişəndə adı yuxarı sətirdə qalır
const sozler = z => z.match(/[\p{L}\p{N}_$]+/gu) ?? [], dirnaq = z => z.match(/'[^'\n]*'|"[^"\n]*"|`[^`]*`/g) ?? [];
function aparilan(A, B) { const a = A.split(/\r?\n/), { cixan, gelen } = ferq(a, B.split(/\r?\n/)), N = new Map(); for (const i of cixan) for (const w of sozler(a[i])) N.set(w, (N.get(w) ?? 0) + 1); for (const w of gelen.flatMap(sozler)) if (N.has(w)) N.set(w, N.get(w) - 1);
  return { gelen: gelen.join('\n'), L: cixan.map(i => ({ l: i + 1, itib: sozler(a[i]).filter(w => N.get(w) > 0), setir: a[i], ust: [...buruyen(a, i), a[i]].join('\n') })).filter(x => x.itib.length) }; }
function buruyen(L, i) { const R = []; for (let j = i - 1, d = 0, n = 0; j >= 0 && i - j < 15 && n < 3; j--) for (let k = L[j].length - 1; k >= 0; k--) { const c = L[j][k]; if (')]}'.includes(c)) d++; else if ('([{'.includes(c)) { if (d) { d--; continue; }
      if (c === '{' && !/(?:[[(,=:?&|]|\breturn)\s*$|^\s*$/.test(L[j].slice(0, k))) return R; /* blokun başı: funksiya, if */ n++; R.push(...(c === '(' && i - j < 9 ? L.slice(j, i) : [L[j]])); } } return R; }
// ad mətndə bütöv söz kimi axtarılır; «*» — kodda qurulan və ya ünvanda dəyişən hissə (`budget.${hal}` → budget.*)
const RE = new Map(), adRe = (a, on = '') => { const k = on + '\0' + a; if (!RE.has(k)) { let r = null; try { r = new RegExp(on + '(?<![\\p{L}\\d_])(' + a.split('*').map(z => z.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).join('[^\\s\'"`/]+') + ')(?![\\p{L}\\d_])', 'u'); } catch { /* ad qəribədirsə, axtarılmır */ } RE.set(k, r); } return RE.get(k); };
// çağırışın adı: emit('note.added', { … }), { type: 'note.added', … }, yay(ad="qiymet.yazildi", …) — siyahıdakı qonşu sözlər sayılmır; bazada — sütunu dəyişən cədvəl
const BASI = '[({]\\s*(?:[\\w$]+\\s*[:=]\\s*)?[\'"`](?:[A-Z]+ )?', BAZA = '(?:TABLE|INTO|UPDATE)\\s+(?:IF NOT EXISTS\\s+)?["`[]?', sonuncu = a => a.split(/[.:/-]/).at(-1);
// cüt işin yazan tərəfi (formatMoney, pul_yaz, toCsv): onun yazılışı dəyişsə, oxuyan başa düşmür; oxuyan dəyişəndə yazan pozulmur
const YAZANLAR = new Set('format encode to write save serialize marshal pack dump dumps stringify export encrypt compress escape quote render print show build join issue sign yaz ixrac goster qur'.split(' ')), yazandir = ad => ad.replace(/([a-z\d])([A-Z])/g, '$1 $2').toLowerCase().split(/[^\p{L}\d]+/u).some(w => YAZANLAR.has(w));

// ---- paketin öz çağırışları bu axında ----
// 1) Git siyahısı hər hadisədə təzələnir. Yalnız Python versiyası hadisələr arasında saxlanır.
// 2) yazJson-un «.yeni» qaralamasına nömrə əlavə olunur: iki qarmaq bir qaralamanı bölüşməsin; vaxtı bitən qarmaqdan qalan qaralama bir dəqiqədən sonra silinir
// Anbarın olub-olmadığını hamı üçün lib/yerli.mjs müəyyən edir.
async function ucuzla(g) { const cp = (await import('node:child_process')).default, { syncBuiltinESMExports } = await import('node:module'), ac = cp.spawnSync, y0 = fs.writeFileSync, r0 = fs.renameSync, ek = `-${process.pid}-${Date.now() % 1e6}`, CV = yeri(g, 'cavab.json'), bu = new Map(); let C = null;
  cp.spawnSync = (c, a, o) => { const git = a?.includes('ls-files'), qal = { ...o, timeout: Math.max(1, Math.min(o?.timeout || Infinity, Math.floor(Math.max(g.bitme - Date.now(), workerData?.isti ? 10_000 : 0)))) }; /* isti işçi gecikəndə də işi düz bitirir: keşə yarımçıq siyahı düşmür */ if (!git && !(a?.at(-2) === '-c' && !o?.input)) return ac(c, a, qal); const k = [c, ...a].join(' '); if (bu.has(k)) return bu.get(k);
    if (git) { const r = ac(c, a, qal); bu.set(k, r); return r; }
    C ??= json(CV) ?? {}; const e = C[k]; if (e && e.vaxt <= Date.now() && Date.now() - e.vaxt < 86_400_000) { const v = { ...e, stdout: o?.encoding ? e.stdout : Buffer.from(e.stdout) }; bu.set(k, v); return v; }
    const r = ac(c, a, qal), z = { vaxt: Date.now(), status: r.status, stdout: '' }; bu.set(k, r); if (r.status === 0) try { C[k] = z; yerAc(g); atomYaz(CV, muhur(C)); } catch { /* yalnız sürət üçündür */ } return r; };
  fs.writeFileSync = (f, ...z) => { if (!/\.yeni$/.test(f)) return y0(f, ...z); const d = path.dirname(f); try { for (const x of fs.readdirSync(d)) if (x.startsWith(path.basename(f) + '-') && Date.now() - fs.statSync(path.join(d, x)).mtimeMs > 60_000) fs.rmSync(path.join(d, x), { force: true }); } catch { /* təmizlik vacib deyil */ } return y0(f + ek, ...z); };
  fs.renameSync = (a, b) => { if (!/\.yeni$/.test(a)) return r0(a, b); for (let i = 0; ; i++) try { return r0(a + ek, b); } catch { if (i === 4) { fs.rmSync(a + ek, { force: true }); return; } gozle(8); } }; syncBuiltinESMExports(); }

// Saxlanan qraf yalnız bütün girişlər eyni olduqda yararlıdır. Yeni hadisədə
// müstəqil üst qat qurulur. Model, qayda, qərar və sessiya təzədən oxunur.
let qurucu;
async function isle(g) { await ucuzla(g); const s0 = sesOxu(g), A = s0?.a?.[g.kim];
  // Əmr üçün bir gəzinti kifayətdir. Vaxtı qorunan eyni ölçülü yazını status dəyişikliyi də göstərir.
  const halYer = yeri(g, 'hal.json'), hal = L => Object.fromEntries(L.map(x => [x.yol, [x.vaxt, x.boy, x.iz]]));
  const halHes = (L, F) => { const h = hal(L); return hes(...[...F].sort().map(f => f + ' ' + (h[f] ?? ''))); };
  const oz = new Set(), sinaqdir = g.sinaqdir;
  let gezinti = null, izYoxdur = false;
  if (g.nov === 'sonra' && !g.fayl) {
    const { gez } = await import('../lib/gez.mjs'), oxunma = acJson(path.join(g.kok, '.tor', 'ayar.json'))?.oxunma;
    gezinti = { kok: g.kok, oxunma, G: gez(g.kok, { oxunma }) };
    const L = gezinti.G.fayllar, indi = hal(L);
    let kes = json(halYer);
    if (!kes) {
      const K = json(path.join(g.kok, '.tor', '2-huceyre', 'oxu.json'))?.f;
      if (K) kes = Object.fromEntries(Object.entries(K).map(([f, x]) => [f, [x.v, x.b, x.c]]));
    }
    // Hər iki keş yoxdursa, «dəyişiklik yoxdur» demək olmaz. Məzmunu dayaqla tutuşdur.
    izYoxdur = !kes;
    if (kes) {
      for (const f in indi) {
        const [v, b, c] = indi[f], k = kes[f];
        if (!k || v !== k[0] || b !== k[1] || c !== k[2] || (g.ms >= 0 && v >= Date.now() - g.ms - 1500)) oz.add(f);
      }
      for (const f in kes) if (!Object.hasOwn(indi, f)) oz.add(f);
      if (!oz.size) { if (sinaqdir && s0?.fayl.length) sesYaz(g, s => { s.sinaq = halHes(L, s.fayl); }); return null; }
    }
  }

  const [{ yukle, dayaq, oxuJson, torYeri }, { yaziBax, yazilmazdan, qiriqSiyahi }, { proqnoz, gucAd, setirde }, { GIZ, yerAd, adYaz, sozGoster }] = await Promise.all([import('../lib/layihe.mjs'), import('../lib/yazi.mjs'), import('../lib/beyin.mjs'), import('../lib/cap.mjs')]);
  // Birbaşa göstərilən faylın mətni, vaxtından asılı olmayaraq, diskdən yoxlanır.
  const teze = g.fayl ? new Set([g.fayl]) : oz;
  const P = yukle(g.kok, { yazma: true, kes: g.nov === 'son' || izYoxdur ? 'mezmun' : true, subut: g.nov === 'son', gezinti, teze, qurucu }), S = P.S, qayda = oxuJson(g.kok, 'qayda'), indi = hal(P.G.fayllar); if (JSON.stringify(json(halYer)) !== JSON.stringify(indi)) { yerAc(g); atomYaz(halYer, muhur(indi)); }
  const f = !g.fayl || S.F.has(g.fayl) ? g.fayl : [...S.F.keys()].find(z => z.toLowerCase() === g.fayl.toLowerCase()) ?? g.fayl;
  // «düz hal» (dayaq) yalnız oxunur: onu ilkin qoşulma, tam yoxlama və əl ilə müqayisə təzələyir
  const duzHal = () => { const D = dayaq(P, qurucu, { sus: true }) /* böyüyən fayl haqqında söz aşağıda, Claude-un görəcəyi yerdə deyilir */; return D?.S ? D : null; }, qh = q => hes('q', q.nov, q.ad), sozu = q => q.metn.replace(/[^\s«»()]+\.(?:[cm]?[jt]sx?|py|rb|json|toml|ya?ml|html|css)(?=[\s,:;)]|$),? ?/g, ''), yerleri = q => (q.kim.length ? q.kim : ['']).map(y => hes('q', q.nov, q.ad, y.replace(/:\d+$/, ''), sozu(q))), deyilmis = q => hes('soz', q.nov, q.ad, sozu(q)), deyilib = (B, q) => yerleri(q).every(h => B.has(h)), de = new Set([...(A?.de ?? []), ...(g.nov === 'sonra' ? A?.red?.[g.yh] ?? [] : Object.values(A?.red ?? {}).flat())]), kohne = new Set(s0?.kohne);
  // sessiyanın ilk hadisəsi: indi olan qırıq bu sessiyanın işi deyil
  const ilk = s0 || g.nov === 'sonra' ? [] : (D => (D?.deyisen.length ? qiriqSiyahi(D.S, S, D.deyisen, qayda).filter(q => q.agir > 1).map(qh) : []))(duzHal()), // vaxtı ötən işin cavabı atılır: «deyildi» qeydi də yazılmır (yoxsa istifadəçi görmədiyi sözü bir daha eşitməz); daim — dəyişən faylın adı kimi itməməli qeydlər
    yadda = (fn, daim) => { const gec = Date.now() > g.bitme - 40; if (gec) g.gec = true; return sesYaz(g, (s, a) => { elave(s.kohne, ilk); daim?.(s, a); if (!gec) fn(s, a); }) && !gec; };
  // layihə ilə gələn ayar faylı bu yeri tordan gizlədibsə, tor susmaq əvəzinə bunu bir dəfə deyir
  if (g.fayl && g.nov !== 'evvel' && P.G.atilan.ayar.includes(f)) { const h = hes('ayar', f); return de.has(h) || !yadda((s, a) => elave(a.de, [h])) ? null : soz('PostToolUse', [`TOR · ${f}: .tor/ayar.json-da «oxunmur» siyahısındadır, tor bu faylın əlaqələrini görmür.`]); }

  // birbaşa, koddan görünməyən bağlar (ortaq ad, sahə, baza, ünvan, fayl, cüt): ad → { nov, ad, men: bu faylın hüceyrələri, o: Map(o biri yer → n), g: gücü }
  const bagHes = (k, b, o) => (b.nov === 'cüt' ? hes('cüt', ...[k, o].sort()) : hes(k, b.nov, b.ad));
  const gizliler = (yerler, B) => { for (const o of yerler) { if (!o.gizli || o.gizli[0] === 'birgə' || gucAd(o.p) !== 'güclü' || o.yol.filter(z => !z[1].startsWith('@')).length !== 1) continue; const [nov, ad] = o.gizli, men = o.yol[0][0], k = nov + '\0' + ad;
      if (S.N.get(men)?.f !== f || (o.n.f === f && (nov !== 'cüt' || (yazandir(S.N.get(men).ad) === yazandir(o.n.ad) ? men > o.k : yazandir(o.n.ad)))) || (nov === 'metn' && ADI.test(ad)) || de.has(hes('ad', ad)) || de.has(bagHes(men, { nov, ad }, o.k))) continue; const x = B.get(k) ?? B.set(k, { nov, ad, men: new Set(), o: new Map(), g: 0 }).get(k); x.men.add(men); x.o.set(o.k, o.n); x.g = Math.max(x.g, o.p); } return B; };
  const bagDe = b => [...b.men].flatMap(k => [...b.o.keys()].flatMap(o => [bagHes(k, b, o), bagHes(o, b, k)])), adi = k => (S.N.get(k)?.i ? adYaz(k.slice(k.indexOf('#'))).slice(1) : 'faylın üst hissəsi'), sirala = B => [...B.values()].sort((x, y) => y.g - x.g);
  const bagSetir = b => { const M = [...b.men].map(adi), O = [...b.o.values()].map(yerAd); return qisa(`  ${sozGoster(b.gor ?? b.ad, 50)} (${GIZ[b.nov] ?? b.nov}): ${M.slice(0, 2).join(', ')}${M.length > 2 ? ` +${M.length - 2}` : ''} → ${O.slice(0, 3).join(', ')}${O.length > 3 ? ` +${O.length - 3}` : ''}`, 300); };
  // qırıq bir sətirdə (qirSetir), düzəldiləcək yerlərin hamısı ilə (10-a qədər): AI siyahını bir dəfəyə görsün

  // yazının toxunduğu gizli bağlar: ad çıxan sətirdən gedib və ya həmin sətrin çağırışında dırnaq içindədir; o biri tərəfi başqa fayldadır, ad nadirdir (≤ 8 yer), sinir zəif deyil (≥ 0,1).
  // Cüt iş (formatMoney ↔ parseMoney): yazan tərəf dəyişəndə. Bir fayldan bir yerə bir dəfə deyilir
  const toxunanlar = ({ L, gelen }, U) => { const B = new Map(), G = new Map(), W = new Map(), gedib = (a, z) => (r => !!r && r.test(z) && !r.test(gelen))(adRe(a)), yaz = (x, men, gor, g) => { const k = x.nov + '\0' + gor, y = B.get(k) ?? B.set(k, { nov: x.nov, ad: x.ad, gor, men: new Set(), o: new Map(), g: 0, dey: false }).get(k); y.men.add(men); for (const [z, o] of x.o) y.o.set(z, o); y.g = Math.max(y.g, g); y.dey ||= denilib(men, x); };
    const baglar = men => { let M = G.get(men); if (M) return M; G.set(men, M = new Map()); for (const [b, e] of S.G.get(men) ?? []) for (const [nov, , ad] of e.n) { if (!/^(metn|sahe|cedvel|unvan|hal|cüt)$/.test(nov) || !ad || (nov === 'metn' && ADI.test(ad))) continue; const k = nov + '\0' + ad, x = M.get(k) ?? M.set(k, { nov, ad: ad.split('\0').pop(), g: 0, o: new Map() }).get(k);
          for (const [z, w] of S.N.get(b)?.nov === 'ad' ? [...(S.G.get(b) ?? [])].map(([z, y]) => [z, e.wb * y.wb]) : [[b, e.wb]]) { const o = S.N.get(z); if (o?.f && !o.sinaq && !o.sened && (o.f !== f || nov === 'cüt')) { x.o.set(z, o); x.g = Math.max(x.g, w); W.set(z, (W.get(z) ?? 0) + w); } } }
      for (const [k, x] of M) if (!x.o.size || x.o.size > 8 || x.g < 0.1) M.delete(k); return M; };
    const denilib = (men, x) => de.has(hes('ad', x.ad)) || [...x.o.keys()].every(o => de.has(bagHes(men, x, o)) || de.has(hes('yer', f, o)));
    for (const men of U.deyisib) if (yazandir(S.N.get(men)?.ad ?? '')) for (const x of baglar(men).values()) if (x.nov === 'cüt') yaz(x, men, x.ad, x.g + 1);
    for (const { l, itib, setir, ust } of L) { const men = setirde(S, f, l), n = S.N.get(men); if (!n || n.sinaq || n.sened || (n.data && !U.silinib.includes(men))) continue; const M = [...baglar(men).values()].filter(x => x.nov !== 'cüt'), P1 = dirnaq(setir).filter(z => sozler(z).some(w => itib.includes(w)));
      const teze = itib.some(w => !de.has(hes('ad', w)) && !M.some(x => sozler(x.ad).includes(w) && de.has(hes('ad', x.ad))));
      for (const x of M) { const son = sonuncu(x.ad), ozu = n.data || gedib(x.ad, setir) || (son !== x.ad && son.length > 2 && dirnaq(setir).some(z => z.slice(1, -1) === son) && !dirnaq(gelen).some(z => z.slice(1, -1) === son));
        const m = !n.data && teze && x.nov === 'cedvel' ? adRe(x.ad, BAZA)?.exec(ust)?.[1] : !n.data && teze && /^(metn|unvan)$/.test(x.nov) ? adRe(x.ad, BASI)?.exec(ust)?.[1] ?? P1.map(z => adRe(x.ad)?.exec(z)?.[1]).find(Boolean) : null; if (ozu || m) yaz(x, men, m ?? x.ad, x.g + (ozu ? 1 : 0)); } }
    for (const x of B.values()) x.o = new Map([...x.o].sort((p, q) => W.get(q[0]) - W.get(p[0])));
    // qısa forma («added») uzunun («note.added») yanında deyilmir — uzunu əvvəl deyilibsə də
    return sirala(B).filter((x, i, L) => !x.dey && !L.some(y => y !== x && (y.gor.length > x.gor.length || (y.dey && y.gor === x.gor)) && sozler(x.gor).every(w => sozler(y.gor).includes(w)))); };

  if (g.nov === 'oxu') { const x = S.F.get(f), t = +g.ti.offset || 1, son = g.ti.limit ? t + +g.ti.limit : Infinity, C = [], B = new Map(); if (!x || /(^|\/)(package|tsconfig[^/]*|composer)\.json$/.test(f)) return null; // paket faylındakı «name», «start» əlaqə demək deyil
    // namizəd: başqa fayla gizli siniri olan yer, oxunan hissədə; ən güclü 12-si beyindən keçir
    for (const k of x.keys) { const n = S.N.get(k); let w = 0; if (!n.sinaq && !n.sened && n.b >= t && n.a <= son) for (const [b, e] of S.G.get(k) ?? []) if (S.N.get(b).f !== f && e.n.some(z => z[0] in GIZ && z[2])) w = Math.max(w, e.wb); if (w > 0.05) C.push([k, w]); }
    for (const [k] of C.sort((p, q) => q[1] - p[1]).slice(0, 12)) { if (g.bitme - Date.now() < 350) break; gizliler(proqnoz(S, [[k, 1]]).yerler, B); }
    const L = sirala(B), D = L.slice(0, 4); yadda((s, a) => { if (L.length || (t === 1 && son === Infinity)) elave(a.oxu, [g.fayl]); elave(a.de, D.flatMap(bagDe)); });
    return D.length ? soz('PostToolUse', [`TOR · ${f}: koddan görünməyən bağlar${L.length > 4 ? ' (ən güclü 4-ü)' : ''}. Bunu dəyişsən, o biri yerə də bax:`, ...D.map(bagSetir)]) : null; }

  if (g.nov === 'evvel') { const bos = () => { if (!s0) yadda(() => {}); return null; }; if (!S.F.has(f)) return bos(); const m0 = fs.readFileSync(path.join(g.kok, f), 'utf8'), m1 = yeniMetn(m0, g); if (m1 === null) return bos();
    const { U, Q } = yazilmazdan(P, { [f]: m1 }, { yungul: true }); for (const x of g.qoru ?? []) if (!Q.some(q => q.nov === x.nov && q.ad === x.ad)) Q.push(x); // yol qaydası qrafın görmədiyi yazılışla da düşə bilər (simvolik keçid)
    // Yarımçıq iş saxlanmır (hələ yaradılmamış faylı idxal etmək, açarı əvvəl bir dil faylına yazmaq, eyni fayldakı növbəti düzəliş): bunlar yazılandan sonra deyilir
    // Ehtimal olunan qırıqdan (agir 2) yalnız aşağıdakı növlər saxlayır; paketə yeni növ əlavə olunsa, bura da yaz — yoxsa o da yalnız yazılandan sonra deyilir
    const ozge = q => q.kim.some(y => y.split('#')[0].replace(/:\d+$/, '') !== f), ciddi = q => (q.nov === 'qorunan yer' ? true : q.nov === 'cüt' ? q.kim.includes(f) : q.agir === 3 ? ozge(q) || (butovYazi(g.t, g.ti) && !/^(fayl|ixrac) yoxdur$/.test(q.nov)) : q.agir === 2 && /^(köhnə ad|ortaq ad|sahə|nəticənin sahəsi|baza|parametr|ayar açarı)$/.test(q.nov) && ozge(q));
    const qor = q => q.nov === 'qorunan yer', qir = Q.filter(q => ciddi(q) && (qor(q) /* qorunan yerin yaddaşı yalnız eyni yazıdır (a.yazi) */ || (!deyilib(de, q) && !kohne.has(qh(q)) && !de.has(deyilmis(q))))).sort((x, y) => qor(y) - qor(x) || y.agir - x.agir), ad = new Set(qir.map(q => q.ad)), icaze = qir.some(qor), bag = toxunanlar(aparilan(m0, m1), U).filter(b => !ad.has(b.ad));
    if (!qir.length && !bag.length) return bos(); // yadda saxlaya bilmirsə, saxlamır da: yoxsa eyni yazı hər dəfə dayanardı
    const qAcar = q => [...yerleri(q), deyilmis(q), hes('ad', q.ad)], bAcar = b => [...bagDe(b), ...[b.ad, b.gor, sonuncu(b.ad)].map(z => hes('ad', z)), ...[...b.o.keys()].map(o => hes('yer', f, o))];
    // Saxlamaq yalnız dəqiq qırıqda (agir 3) və qorunan yerdə. Ehtimal olunan qırıq və gizli bağ yazıdan sonra deyilir: burada yalnız gözləməyə qoyulur (ad, açar, sətir), «deyildi» sayılmır
    if (!icaze && !qir.some(q => q.agir === 3)) { yadda(() => {}, (s, a) => { const G = Object.entries(a.gozle ?? {}).filter(([k]) => k !== g.yh).slice(-19); G.push([g.yh, { q: qir.map(q => ({ ad: q.ad, soz: deyilmis(q), yer: yerleri(q), acar: qAcar(q), s: qirSetir(q) })), b: bag.map(b => ({ ad: hes('ad', b.ad), acar: bAcar(b), s: bagSetir(b) })) }]); a.gozle = Object.fromEntries(G); }); return null; }
    if (!yadda((s, a) => { elave(a.yazi, [g.yh]); const R = Object.entries(a.red ?? {}).slice(-199); R.push([g.yh, [...qir.flatMap(qAcar), ...bag.flatMap(bAcar)]]); a.red = Object.fromEntries(R); })) return null;
    return redd(icaze ? 'Bura qorunan yerdir:' : 'Başqa yeri qırır:', [...qir.map(qirSetir), ...bag.map(bagSetir)], icaze ? icazeSozu : 'Yazını düzəlt və ya o yerləri də bu işdə düzəlt. Bilərəkdəndirsə, eyni yazını təkrar et — keçəcək.'); }

  const D = duzHal(); if (g.nov === 'sonra') { const men = new Set([...(s0?.fayl ?? []), ...(g.fayl ? [f] : izYoxdur ? D?.deyisen ?? [] : oz)]), F = D?.deyisen.filter(z => men.has(z)) ?? [], Q = F.length ? qiriqSiyahi(D.S, S, F, qayda).filter(q => q.agir > 1 && !deyilib(de, q) && !kohne.has(qh(q))) : [];
    // yazıdan əvvəl gözləməyə qoyulanlar bu yazı ilə bir blokda çıxır; artıq deyilən ikinci dəfə deyilmir
    /* əvvəl oxunan fayl indi həddən böyükdürsə, tor onu daha yoxlamır: bunu sessiyada bir dəfə deyir (susmaq «yoxlandı, təmizdir» kimi görünərdi) */ const bk = D?.boyuk?.length ? hes('boyuk', ...[...D.boyuk].sort()) : null; let bN = null;
    /* qayda faylı var, amma oxunmur (birləşmə münaqişəsinin nişanları, yarımçıq yazı): qorunan yerlər səssizcə sönməsin — sessiyada bir dəfə deyilir */ const qk = (() => { try { const m = fs.readFileSync(path.join(g.kok, '.tor', '6-qayda', 'qaydalar.json'), 'utf8'); try { const j = JSON.parse(m); return j && typeof j === 'object' ? null : hes('qayda-pozuq'); } catch { return hes('qayda-pozuq'); } } catch { return null; } })(); let qN = null;
    let q1 = [], b1 = []; yadda((s, a) => { if (qk && !a.de.includes(qk)) { elave(a.de, [qk]); qN = 'DİQQƏT: .tor/6-qayda/qaydalar.json oxunmur (JSON pozuqdur): qorunan yerlər və qaydalar hazırda işləmir. Faylı düzəlt'; } if (bk && !a.de.includes(bk)) { elave(a.de, [bk]); bN = `DİQQƏT: ${D.boyuk.length} fayl çox böyükdür, oxunmadı: ${D.boyuk.slice(0, 4).map(z => `«${z}»`).join(', ')}${D.boyuk.length > 4 ? ' …' : ''} (hədd 1,5 MB; json, txt, md, yaml, xml üçün 400 kB)`; } elave(a.de, a.red?.[g.yh] ?? []); elave(a.de, Q.flatMap(q => [...yerleri(q), deyilmis(q), hes('ad', q.ad)]));
      const G = g.yh && a.gozle?.[g.yh]; if (!G) return; delete a.gozle[g.yh]; const B = new Set(a.de), adlar = new Set(Q.map(q => q.ad));
      q1 = G.q.filter(x => !adlar.has(x.ad) && !B.has(x.soz) && !x.yer.every(h => B.has(h))); b1 = G.b.filter(x => !B.has(x.ad) && !q1.some(y => y.acar.includes(x.ad))); elave(a.de, [...q1, ...b1].flatMap(x => x.acar)); }, s => { elave(s.fayl, men); if (sinaqdir) s.sinaq = halHes(P.G.fayllar, s.fayl); });
    const L = [...Q.map(qirSetir), ...q1.map(x => x.s)], B1 = b1.map(x => x.s), BQ = [...(bN ? ['TOR · ' + bN] : []), ...(qN ? ['TOR · ' + qN] : [])];
    return L.length ? soz(g.hadise, ['TOR: yazıldı, amma əlaqə qırılıb:', ...siyahi([...L, ...B1], 6), 'İş hələ yarımçıqdırsa, davam et; bitibsə, bunu düzəlt.', ...BQ]) : B1.length ? soz(g.hadise, ['TOR: yazıldı. Toxunduğun yerin koddan görünməyən bağı var:', ...siyahi(B1, 5), 'O biri yer də dəyişməlidirsə, bu işdə düzəlt.', ...BQ]) : BQ.length ? soz(g.hadise, BQ) : null; }

  // Stop: yalnız bu sessiyanın dəyişdiyi fayllar
  const F = D?.deyisen.filter(z => s0.fayl.includes(z)) ?? []; if (!F.length) return null; const { Q, R, bos } = yaziBax(D.S, S, F, { qayda }), q3 = Q.filter(q => q.agir === 3 && !kohne.has(qh(q)) && !deyilib(new Set(s0.dur), q)), h = halHes(P.G.fayllar, s0.fayl), emr = `node "${path.resolve(import.meta.dirname, '..', 'tor.mjs').replace(/\\/g, '/')}" yoxla${kokAx(g.cwd) === g.kok ? '' : ` --kok="${g.kok}"`}`;
  if (q3.length) { if (!yadda(s => elave(s.dur, q3.flatMap(yerleri)))) return null; return { decision: 'block', reason: ['TOR: iş bitməyib, dəqiq qırıq qalıb:', ...siyahi(q3.map(qirSetir), 6), `Düzəlt, sonra yoxla: ${emr}`, 'Bilərəkdəndirsə, səbəbini bir cümlə ilə yaz və bitir.'].join('\n') }; }
  // say yalnız seçimin «dəyir» dedikləridir (iz və yaddaşın məcbur etdikləri yox); sınaq əmri son dəyişiklikdən sonra uğurla işləyibsə, xatırlatma yoxdur
  const n = bos ? 0 : R.sinaqlar.filter(o => gucAd(o.p,true) !== 'zəif').length, lazim = !bos && R.sinaqlar.some(o => o.mecburi || gucAd(o.p,true) !== 'zəif');
  const { veziyyet, subutYararlidir } = await import('../lib/qebul.mjs');
  if (!lazim || s0.sinaq === h || s0.xat === h || subutYararlidir(oxuJson(g.kok,'7-beyin/qebul.json'),veziyyet(P,qayda))) return null;
  const { sinaqTap } = await import('../lib/sinaq.mjs'), T = sinaqTap(g.kok, [...S.F.keys()]); if (!yadda(s => { s.xat = h; })) return null;
  // seçim etibarsızdır: yol yazılmayıb, sınaq elan edən faylın yolu yoxdur və ya qrafdan kənar giriş dəyişib (onda `yoxla` özü --hamisi istəyir)
  const izli = new Set((P.sec.yollar ?? []).filter(y => y.fayl && !y.is.startsWith('yükləmə: ')).map(y => y.fayl)), elanli = f => { try { return (f.endsWith('.py') ? /^\s*(?:async\s+)?def test|^\s*class\s+\w*Test|TestCase\b/m : /(?<![.\w$])(?:test|it|describe|suite)(?:\.\w+)?\s*[(`]/).test(fs.readFileSync(path.join(g.kok, f), 'utf8')); } catch { return true; } };
  const butov = !izli.size || D.elaveFerq || [...T.js, ...(T.py?.fayllar ?? [])].some(f => !izli.has(f) && !F.includes(f) && elanli(f));
  return soz('Stop', [`${n ? `TOR: bu dəyişikliyə ${n} sınaq dəyir, tam təsdiq yoxdur:` : 'TOR: bu dəyişikliyin keçdiyi yolda sınaqlar var, tam təsdiq yoxdur:'} ${T.js.length || T.py ? emr + (butov ? ' --hamisi' : '') : `layihənin öz sınaq əmri ilə${T.basqa ? ` (${T.basqa})` : ''} işlət`}`]);
}

// cavabın yalnız oxunan mətni seçilən dilə çevrilir
// layihədən gələn uzun sərbəst mətn göstərilibsə (LS nişanı), bir sətir qeyd əlavə olunur
const dilde = c => { for (const o of [c, c.hookSpecificOutput]) for (const k of ['systemMessage', 'reason', 'permissionDecisionReason', 'additionalContext']) if (typeof o?.[k] === 'string') { const q = lsVar(o[k]); o[k] = cev(q ? lsSil(o[k]) : o[k]) + (q ? '\n' + cev(LS_QEYD) : ''); } return c; };
if (isMainThread) { // əsas axın yalnız saata baxır; ağır iş ayrıca axında gedir ki, vaxt bitəndə yarıda kəsilsin
  let qoru = null; // qorunan yerə yazı: başqa cavab deny deyilsə, qarmaq hansı yolla bitsə də, bu rədd deyilir
  const sus = () => { if (qoru) { const Q = qoru; qoru = null; try { yerAc(g); fs.writeFileSync(nisan(g), ''); fs.writeSync(1, JSON.stringify(dilde(redd('Bura qorunan yerdir:', Q.map(qirSetir), icazeSozu)))); } catch (e) { /* yadda saxlaya bilmirsə, saxlamır: yoxsa eyni yazı hər dəfə dayanardı */ try { fs.writeSync(1, JSON.stringify(dilde(xetaSozu(g.hadise, g.nov, e)))); } catch { /* cavab yeri bağlıdır */ } } } process.exit(0); };
  // xəta harada olsa da: bizim layihənin hadisəsidirsə və hələ cavab yazılmayıbsa, «yoxlanmadı» deyilir; çıxış kodu yenə 0
  let inanilir = false, yazildi = false; const xetaDe = e => { if (yazildi) return void setTimeout(sus, 500); if (qoru || !inanilir) return sus(); yazildi = true; try { process.stdout.write(JSON.stringify(dilde(xetaSozu(g.hadise, g.nov, e))), sus); } catch { sus(); } }; process.on('uncaughtException', xetaDe); process.on('unhandledRejection', xetaDe); let g = null, bitme = Date.now() + VAXT - performance.now();
  // iri layihədə hər dəfə vaxt itirməsin: eyni hadisə 10 dəqiqədə 3 dəfə çatdırmayıbsa, bir müddət heç başlamır
  // susmaq «problem yoxdur» kimi oxunmasın: birinci gecikmədə və özünü söndürəndə bir sətir deyilir
  // yazıdan əvvəlki yoxlama çatmadısa (və ya susdurulubsa), bir sətir deyilir; yazı saxlanmır
  const yoxlanmadi = () => qoru ? sus() : (yazildi = true) && process.stdout.write(JSON.stringify(dilde(soz('PreToolUse', ['TOR: bu yazı yoxlanmadı (vaxt çatmadı)']))), sus);
  let vaxtBitdi = false; const bitdi = () => { if (vaxtBitdi) return; vaxtBitdi = true; let n = 0; if (g) try { const y = json(yeri(g, 'yavas.json')) ?? {}; y[g.nov] = [...(Array.isArray(y[g.nov]) ? y[g.nov] : []).filter(t => typeof t === 'number' && t <= Date.now() && Date.now() - t < 600_000), Date.now()].slice(-3); n = y[g.nov].length; yerAc(g); atomYaz(yeri(g, 'yavas.json'), muhur(y)); } catch { /* qeyd vacib deyil */ }
    if (g?.nov === 'evvel') return yoxlanmadi(); if (!/^(sonra|son)$/.test(g?.nov) || !(n === 1 || n === 3 || g.nov === 'son')) return sus(); const m = `TOR çatdırmadı: ${g.fayl ?? 'son dəyişiklik'} yoxlanmayıb${n === 3 && g.nov === 'sonra' ? ' və qarmaq bu layihədə 10 dəqiqə susacaq' : ''}`; // əmr məsləhət görülmür: eyni iş onu da ilişdirə bilər
    yazildi = true; process.stdout.write(JSON.stringify(dilde(g.nov === 'son' ? { systemMessage: m } : soz(g.hadise, [m]))), sus); }; let saat = setTimeout(bitdi, VAXT); // giriş üçün də sərhəd qalır
  let metn = ''; process.stdin.setEncoding('utf8'); for await (const x of process.stdin) metn += x; let x = null; try { x = JSON.parse(metn.replace(/^\uFEFF/, '')); } catch { /* pozulmuş giriş */ }
  try { g = x && girish(x); } catch (e) { const h = x.hook_event_name, k = kokAx(x.cwd); if (/^(PreToolUse|PostToolUse(Failure)?)$/.test(h) && k && yerlidir(k) && !kecid(k)) { g = { kok: k, hadise: h, nov: 'evvel' }; inanilir = true; xetaDe(e); await new Promise(() => {}); } }
  if (!g || !yerlidir(g.kok)) sus(); // .tor/ yad layihə ilə gəlibsə, ona inanılmır: əvvəl `tor qos`
  // .tor daxilində simvolik keçid varsa, heç yerə yazılmır (yazı keçidlə layihədən kənara düşərdi) və yoxlanmır. «Bir dəfə deyildi» nişanı layihədə yox, bu kompüterin öz qovluğundadır
  const kc = kecid(g.kok); if (kc) { const ev = path.resolve(process.env.TOR_EV || path.join(os.homedir(), '.tor')), N = path.join(ev, 'kecid', hes(g.kok, g.ses, g.kim)); if (ev !== path.join(g.kok, '.tor')) { try { fs.mkdirSync(path.dirname(N), { recursive: true, mode: 0o700 }); } catch { /* nişansız hər dəfə deyilir */ } try { fs.writeFileSync(N, '', { flag: 'wx' }); } catch (e) { if (e.code === 'EEXIST') sus(); } }
    const m = `TOR: .tor daxilində simvolik keçid var («${kc.replace(/[\s\u0000-\u001f«»]+/g, ' ')}»). Keçid silinənədək tor yazıları yoxlamır və heç nə yazmır.`; try { fs.writeSync(1, JSON.stringify(dilde(g.nov === 'son' ? { systemMessage: m } : soz(g.hadise, [m])))); } catch { /* cavab yeri bağlıdır */ } sus(); }
  inanilir = true;
  if (g.fayl && g.nov !== 'oxu') g.yh = yaziHes(g);
  if (g.nov === 'evvel') { if (fs.existsSync(nisan(g))) sus(); if (!sesOxu(g)?.a?.[g.kim]?.yazi.includes(g.yh)) { const Q = qorunanlar(g); if (Q.length) qoru = g.qoru = Q; } }
  if (g.nov === 'sonra' && g.fayl) sesYaz(g, s => elave(s.fayl, [g.fayl])); // vaxt çatmasa da, dəyişən faylın adı itmir: iş bitəndə yoxlanacaq
  const v = vaxtTap(g); if (v > VAXT) { clearTimeout(saat); bitme += v - VAXT; }
  if (bitme <= Date.now()) { clearTimeout(saat); bitdi(); } else {
    clearTimeout(saat); saat = setTimeout(bitdi, bitme - Date.now());
  }
  if (!vaxtBitdi) {
  const s = sesOxu(g), a = s?.a?.[g.kim], y = json(yeri(g, 'yavas.json'))?.[g.nov]; const susdurulub = g.nov !== 'son' && Array.isArray(y) && y.length === 3 && y.every(t => typeof t === 'number' && t <= Date.now()) /* gələcəyin vaxtı ilə yazılmış qeyd qarmağı həmişəlik susdura bilməz */ && Date.now() - y[0] < 600_000; if (susdurulub && g.nov !== 'evvel') sus();
  if (susdurulub) { vaxtBitdi = true; clearTimeout(saat); yoxlanmadi(); }
  if (!susdurulub) {
  if ((g.nov === 'oxu' && a?.oxu.includes(g.fayl) && !acJson(path.join(g.kok, '.tor', 'ayar.json'))?.oxunma?.length) || (g.nov === 'evvel' && a?.yazi.includes(g.yh)) || (g.nov === 'son' && !s?.fayl.length)) sus();
  // Köhnə siyahıda görünməyən fayl bu arada yarana bilər.
  if (s && /^(oxu|evvel)$/.test(g.nov) && !fs.existsSync(path.join(g.kok, g.fayl))) sus();
  // Oxu və yazıdan sonrakı hadisələrdə alətin mətnini işçiyə ötürmürük.
  const {offset,limit,command}=g.ti;
  const ti=g.nov==='oxu'?{offset,limit}:g.nov==='evvel'?g.ti:{};
  const is={...g,ti,bitme,sinaqdir:g.hadise==='PostToolUse'&&!g.fayl&&!g.yarimciq&&sinaqIsleyir(command??'',g.t==='PowerShell')};
  const ver=c=>{if(Date.now()>=bitme||c?.gec)return bitdi();if(qoru){if(c?.hookSpecificOutput?.permissionDecision!=='deny')return sus();qoru=null}return c?(yazildi=true)&&process.stdout.write(JSON.stringify(dilde(c)),sus):sus()};
  function ayrica(){
    if(Date.now()>=bitme)return bitdi();
    const w = new Worker(new URL(import.meta.url), { workerData:is, stdout:true, stderr:true });
    let geldi=false;w.on('error',xetaDe);w.on('exit',k=>geldi||yazildi?void setTimeout(sus,500):xetaDe(new Error('worker exit '+k)));w.on('message',c=>{geldi=true;ver(c)});
  }
  let istiHazir=false;
  try{
    const {isti}=await import('./hazir.mjs');
    istiHazir=isti(is,(c,yeniden,itdi)=>{
      if(yeniden)return ayrica();
      if(itdi){
        const m='TOR: işçinin cavabı itdi. Dəyişiklik təsdiqlənməyib. Layihəni ayrıca yoxla.';
        return ver(g.nov==='son'?{systemMessage:m}:soz(g.hadise,[m]));
      }
      ver(c);
    });
  }catch{/* Yerli növbə dəstəklənmirsə ayrıca axın kifayətdir. */}
  if(!istiHazir)ayrica();
  }
  }
} else {
  const cp=(await import('node:child_process')).default,{syncBuiltinESMExports}=await import('node:module');
  const spawn=cp.spawnSync,write=fs.writeFileSync,rename=fs.renameSync;
  let qurma=0,qurulub=false;
  async function cavab(g) {
    let c=null;qurma=0;icXeta=null;
    try { if(g.bitme>Date.now()&&yerlidir(g.kok))c=await isle(g); }
    catch(e) {
      icXeta=e;
      try{yerAc(g);atomYaz(yeri(g,'xeta.txt'),new Date().toISOString()+' '+g.nov+' '+(e?.name??'Error')+'\n')}catch{}
    } finally {
      cp.spawnSync=spawn;fs.writeFileSync=write;fs.renameSync=rename;
      syncBuiltinESMExports();RE.clear();
    }
    if(!c&&icXeta)c=xetaSozu(g.hadise,g.nov,icXeta);
    if(!c&&g.gec)c={gec:true}; // cavab həddin son anına düşüb və atılıb: bu, «problem yoxdur» deyil
    // bu işçidə qraf ilk dəfə qurulduğu üçün gecikibsə, növbəti hadisə istidir: «çatdırmadı» sayğacı sıfırlanır
    if(qurma&&!qurulub){qurulub=true;if(Date.now()>g.bitme)try{const y=json(yeri(g,'yavas.json'));if(y?.[g.nov]){delete y[g.nov];atomYaz(yeri(g,'yavas.json'),muhur(y))}}catch{}}
    parentPort.postMessage(workerData.isti?{c,qurma}:c);
  }
  if(workerData.isti){
    await Promise.all(['layihe','yazi','beyin','cap'].map(f=>import('../lib/'+f+'.mjs')));
    const {serialize}=await import('node:v8'),{qur}=await import('../lib/sebeke.mjs');
    const son=new Map(),os=(await import('node:os')).default;
    // saxlanan qrafın hədləri (yaddaş yetəndə): TOR_QARMAQ_FAYL — fayl sayı, TOR_QARMAQ_YADDAS — işçinin yığını, MB (0 — iri qraf saxlanmır)
    const had=(ad,d)=>{const v=process.env[ad];return v&&+v>=0?+v:d};
    const FAYL=had('TOR_QARMAQ_FAYL',20000),YIGIN=had('TOR_QARMAQ_YADDAS',Math.max(192,Math.min(1024,os.totalmem()/8/1048576)))*1048576;
    qurucu=(O,sec)=>{
      // macOS «boş» yaddaşı həddindən az göstərir, orada yalnız yığın həddi işləyir
      if(O.size>FAYL || process.memoryUsage().heapUsed>YIGIN || (process.platform!=='darwin'&&(process.availableMemory?.()??os.freemem())<256*1048576)){son.clear();return qur(O,sec)}
      let k;
      try{k=createHash('sha256').update(serialize([O,sec])).digest('hex')}catch{return qur(O,sec)}
      let x=son.get(k);
      if(!x){
        const t=performance.now();x=qur(O,sec);qurma=Math.max(qurma,Math.round(performance.now()-t));
        if(son.size>=2)son.delete(son.keys().next().value);
        son.set(k,x);
      }else{son.delete(k);son.set(k,x)}
      return Object.defineProperties({},Object.getOwnPropertyDescriptors(x));
    };
    parentPort.on('message',cavab);parentPort.postMessage('hazir');
  }else await cavab(workerData);
}
