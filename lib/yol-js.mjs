// Yol yazan — JavaScript / TypeScript tərəfi. Layihənin koduna toxunmur: Node-a `--import` (və ya `--require`) ilə qoşulur,
// hər node:test halının (başqa proqramda bütöv prosesin) keçdiyi funksiyaları V8-in öz sayğacından oxuyub jurnala yazır.
// Jurnal (hər proses / axın bir fayl, hər sətir bir JSON): P proses · H hal və ya qrup · U fayl · S parça · B halın sonu · X yerin sətri · E çıxış · D qeyd. Yığan: yol.mjs.
import inspector from 'node:inspector'; import fs from 'node:fs'; import cp from 'node:child_process'; import path from 'node:path'; import ah from 'node:async_hooks';
import wt from 'node:worker_threads'; import mod from 'node:module'; import { fileURLToPath } from 'node:url';

const E = process.env, miras = wt.isMainThread ? null : wt.getEnvironmentData('neyron-yol'), QOVLUQ = E.NEYRON_YOL ?? miras?.qovluq, WIN = process.platform === 'win32';
// Testlər fs, JSON və saatı əvəzləyə bilər — əvvəldən tutulur
const { openSync, writeSync, readFileSync, existsSync } = fs, { stringify, parse } = JSON, saat = process.hrtime.bigint, qur = setInterval, dayandir = clearInterval;
if (QOVLUQ && !globalThis[Symbol.for('neyron-yol')]) { globalThis[Symbol.for('neyron-yol')] = true; try { basla(); } catch (e) { try { fs.appendFileSync(path.join(QOVLUQ, 'xeta.txt'), `${process.argv[1] ?? ''}: ${e?.stack ?? String(e)}\n`); } catch {} } }

function basla() {
  const ILK = saat(), KOK = E.NEYRON_KOK ?? miras.kok, ATA = (wt.isMainThread ? E.NEYRON_ATA : miras.ata) || '', UST = (wt.isMainThread ? E.NEYRON_UST : miras.ust) || '';
  const BU = `${process.pid}-${wt.threadId}-${(saat() % 0xffffffn).toString(36)}`, fd = openSync(path.join(QOVLUQ, BU + '.jsonl'), 'a'), OZ = fileURLToPath(import.meta.url);
  const yaz = r => { writeSync(fd, stringify(r) + '\n'); }, kicik = s => WIN ? s.replace(/\p{Lu}/gu, c => { const k = c.toLowerCase(); return k.length === c.length ? k : c; }) : s, KOK1 = kicik(path.resolve(KOK)) + path.sep;
  const test = process.execArgv.includes('--test'), bir = test && /--(experimental-)?test-isolation[= ]none/.test(process.execArgv.join(' ')), testQovlugu = test && !bir;
  yaz(['P', { id: BU, ata: ATA ? ATA.split(',') : [], ust: UST, esas: process.argv[1] ?? '', qovluq: process.cwd(), testler: testQovlugu, bir, axin: wt.threadId }]);
  if (E.NODE_V8_COVERAGE) { yaz(['D', 'layihənin öz örtük ölçüsü (NODE_V8_COVERAGE) işləyir — onu pozmamaq üçün yol yazılmadı']); return; }

  // ---- alt proseslər və axınlar: eyni yazıcı, hansı haldan açıldığı ilə ----
  let indiki = ATA; const nov = { NEYRON_YOL: QOVLUQ, NEYRON_KOK: KOK }, OPT = E.NEYRON_OPT ?? '', PYP = E.NEYRON_PY ?? '';
  const nisan = () => { if (wt.isMainThread) { if (indiki) E.NEYRON_ATA = indiki; else delete E.NEYRON_ATA; E.NEYRON_UST = BU; } wt.setEnvironmentData('neyron-yol', { qovluq: QOVLUQ, kok: KOK, ata: indiki, ust: BU }); };
  const elave = env => { const o = { ...env, ...nov, NEYRON_UST: BU, NEYRON_OPT: OPT, NEYRON_PY: PYP }; if (indiki) o.NEYRON_ATA = indiki; if (OPT && !(o.NODE_OPTIONS ?? '').includes(OPT)) o.NODE_OPTIONS = ((o.NODE_OPTIONS ?? '') + ' ' + OPT).trim(); if (PYP && !(o.PYTHONPATH ?? '').startsWith(PYP)) o.PYTHONPATH = PYP + (o.PYTHONPATH ? path.delimiter + o.PYTHONPATH : ''); return o; };
  nisan();
  const CP = cp.ChildProcess?.prototype, ac = CP?.spawn;
  if (ac) CP.spawn = function spawn(o) { try { if (Array.isArray(o?.envPairs) && !o.envPairs.some(x => x.startsWith('NEYRON_YOL='))) { const e = {}; for (const x of o.envPairs) { const i = x.indexOf('=', 1); e[x.slice(0, i)] = x.slice(i + 1); } o.envPairs = Object.entries(elave(e)).map(([k, v]) => k + '=' + v); } } catch {} return Reflect.apply(ac, this, arguments); };
  for (const ad of ['spawnSync', 'execFileSync', 'execSync']) { const f = cp[ad]; const g = { [ad](...a) { const i = a.findIndex(x => x && typeof x === 'object' && !Array.isArray(x)); if (i > 0 && a[i].env && !a[i].env.NEYRON_YOL) a[i] = { ...a[i], env: elave(a[i].env) }; return Reflect.apply(f, this, a); } }[ad]; Object.defineProperty(g, 'length', { value: f.length }); cp[ad] = g; }
  mod.syncBuiltinESMExports();

  // ---- sayğac ----
  // `node --test`-in idarəçi prosesində V8 müfəttişi yoxdur (Node onu açmır); test faylları öz proseslərində yazılır
  const ses = new inspector.Session(); try { ses.connect(); } catch { if (!testQovlugu) yaz(['D', 'bu prosesdə V8 müfəttişi yoxdur — yol yazılmadı']); return; }
  const sor = (m, a) => { let c; ses.post(m, a, (e, r) => { c = r; }); return c; };
  sor('Profiler.enable'); sor('Profiler.startPreciseCoverage', { callCount: true, detailed: false });
  const FAYL = new Map(), YER = new Map(), ADLAR = new Map(); // skript → fayl yolu və ya null; skript → { yer: hazır mı }
  const fayl = u => { let p = u; if (/^file:/.test(u)) { try { p = fileURLToPath(u.replace(/[?#].*$/, '')); } catch { return null; } } else if (!path.isAbsolute(u)) return null; else p = path.resolve(u.replace(/\?.*$/, '')); const k = kicik(p); return k.startsWith(KOK1) && !/[\\/]node_modules[\\/]/.test(k) && k !== kicik(OZ) ? p.slice(KOK1.length).replace(/\\/g, '/') : null; };
  // Ünvansız skript (vm.runInContext(mətn), eval): mətni layihənin hansı faylı ilə eynidirsə, o fayldır
  let olcu = null; const tanis = id => { if (!olcu) { olcu = new Map(); try { for (const [f, n] of parse(readFileSync(path.join(QOVLUQ, 'fayllar.json'), 'utf8'))) (olcu.get(n) ?? olcu.set(n, []).get(n)).push([f, null]); } catch {} } if (!olcu.size) return null; let m; try { m = sor('Debugger.getScriptSource', { scriptId: id })?.scriptSource; } catch {} if (!m || m.length < 30) return null; const n = Buffer.byteLength(m); for (const d of [0, 3]) for (const x of olcu.get(n + d) ?? []) { try { x[1] ??= readFileSync(path.join(KOK, x[0]), 'utf8').replace(/^\uFEFF/, ''); } catch { x[1] = ''; } if (x[1] === m) return x[0]; } return null; };
  const adsiz = u => !u || /^evalmachine\./.test(u) || (!/^[a-z][\w+.-]*:/i.test(u) && !path.isAbsolute(u));
  const gotur = () => { const r = sor('Profiler.takePreciseCoverage')?.result, o = []; if (!r) return o; if (r.some(s => !FAYL.has(s.scriptId) && adsiz(s.url))) { sor('Debugger.enable'); for (const s of r) if (!FAYL.has(s.scriptId) && adsiz(s.url)) { const f = tanis(s.scriptId); FAYL.set(s.scriptId, f); if (f) { YER.set(s.scriptId, new Map()); ADLAR.set(s.scriptId, new Map()); yaz(['U', s.scriptId, f]); } } sor('Debugger.disable'); }
    for (const s of r) { let f = FAYL.get(s.scriptId); if (f === undefined) { FAYL.set(s.scriptId, f = fayl(s.url)); if (f) { YER.set(s.scriptId, new Map()); ADLAR.set(s.scriptId, new Map()); yaz(['U', s.scriptId, f]); } } if (!f) continue; const Y = YER.get(s.scriptId), q = [];
    for (const x of s.functions) { const y = x.ranges[0]; if (!y.count) continue; let ad = x.functionName; if (ad[0] === '<') ad = ''; const m = y.startOffset === 0 && !x.functionName, k = m ? -1 : y.startOffset; ad = m ? '<modul>' : ad.replace(/^(?:get|set|static) /, ''); q.push(k, ad); if (!Y.has(k)) { Y.set(k, 0); ADLAR.get(s.scriptId).set(k, ad); } } // -1 — faylın üst səviyyəsi (ilk funksiya da 0-dan başlaya bilər) 
    if (q.length) o.push([s.scriptId, q]); } return o; };

  // ---- node:test halları ----
  const ID = new WeakMap(), BAS = new WeakMap(), aciq = new Map(), qarmaq = new Map(); let say = 0, hal = false, temiz = false, novbeti = false, cixis = false;
  const sinif = t => t.hookType !== undefined || t.constructor?.name === 'TestHook' ? 'qarmaq' : t.parent == null ? 'kok' : t.constructor?.name === 'Suite' || t.reportedType === 'suite' ? 'qrup' : t.constructor?.name === 'FileTest' ? 'fayl' : 'hal';
  const id = t => { let k = ID.get(t); if (k) return k; ID.set(t, k = `${BU}:${++say}`); yaz(['H', k, t.parent ? id(t.parent) : '', sinif(t), String(t.name), t.loc?.file ?? '']); return k; };
  const alt = (t, p) => { for (let x = t; x; x = x.parent) if (x === p) return true; return false; };
  // İndi işləyən ən daxili hallar; before / after qarmağı işləyəndə onun qrupunun halları gözləyir
  const uclar = () => { const Q = [...qarmaq.values()]; return [[...aciq.values()].filter(t => ![...aciq.values()].some(u => u !== t && alt(u, t)) && !Q.some(q => alt(t, q) || alt(q, t))), Q]; };
  const kes = kime => { if (temiz) return; const f = gotur(); if (!f.length) return; let h, q; if (kime) { h = [id(kime)]; q = []; } else { const [a, b] = uclar(); h = a.map(id); q = [...new Set(b.map(id))]; } yaz(['S', h, q, f]); };
  const yenile = () => { indiki = uclar()[0].map(id).join(',') || [...aciq.values()].map(id).join(','); nisan(); };
  const ac1 = t => { if (BAS.has(t)) return; hal = true; if (vaxtli) { dayandir(vaxtli); vaxtli = null; } kes(novbeti ? t : null); novbeti = false; temiz = false; BAS.set(t, saat()); aciq.set(t, t); yenile(); };
  const bagla = t => { if (!aciq.has(t)) return false; kes(); aciq.delete(t); yenile(); return true; };
  const qarmaqAc = t => { if (qarmaq.has(t)) return; hal = true; const hami = t.hookType === 'before' || t.hookType === 'after' || !t.hookType; const pr = Object.getPrototypeOf(t);
    if (Object.hasOwn(pr, 'postRun') && !pr.postRun.neyron) { const son = pr.postRun; pr.postRun = function postRun(...a) { if (qarmaq.has(this)) { kes(); qarmaq.delete(this); if (!aciq.size) novbeti = this.hookType === 'before'; } return Reflect.apply(son, this, a); }; pr.postRun.neyron = true; }
    if (hami) { kes(); qarmaq.set(t, t.parentTest ?? t.parent); } else if (!aciq.size) { kes(); novbeti = t.hookType === 'beforeEach'; } };
  const gor = t => { const s = sinif(t); if (s === 'qarmaq') qarmaqAc(t); else if (s === 'hal') ac1(t); };
  const AR = ah.AsyncResource.prototype, islet = AR.runInAsyncScope, asyncId = AR.asyncId;
  // İlk test obyekti görünəndə onun öz sinfinə qoşulur, ümumi yerdən çıxır. Başqa halın içindən açılmış prosesdə hallar ayrılmır (hamısı o halındır)
  const qos = t => { AR.runInAsyncScope = islet; AR.asyncId = asyncId; let p = t; while (p && !Object.hasOwn(p, 'runHook')) p = Object.getPrototypeOf(p); if (!p?.run || !p.postRun) { yaz(['D', 'node:test-in bu versiyası tanınmadı — yol fayl səviyyəsindədir']); return; }
    const run = p.run, postRun = p.postRun, isl = Object.hasOwn(p, 'runInAsyncScope') ? p.runInAsyncScope : islet; p.runInAsyncScope = function runInAsyncScope(...a) { gor(this); return Reflect.apply(isl, this, a); }; p.run = function (...a) { gor(this); return Reflect.apply(run, this, a); };
    p.postRun = function (...a) { const v = BAS.get(this), var1 = bagla(this); temiz = var1; try { return Reflect.apply(postRun, this, a); } finally { temiz = false; if (var1) yaz(['B', id(this), this.passed === true, Number(saat() - v) / 1e6, this.skipped === true, this.isTodo === true]); } }; };
  // Node 24.24-dən test obyektinin öz runInAsyncScope-u var və o, əvvəl asyncId() çağırır: ilk obyekt orada tutulur
  if (!ATA) AR.asyncId = function () { if (typeof this?.runHook === 'function' && typeof this.postRun === 'function' && AR.asyncId !== asyncId) { qos(this); gor(this); } return Reflect.apply(asyncId, this, []); };
  if (!ATA) AR.runInAsyncScope = function runInAsyncScope(...a) { if (typeof this?.runHook === 'function' && typeof this.postRun === 'function' && AR.runInAsyncScope !== islet) { qos(this); gor(this); } return Reflect.apply(islet, this, a); };

  // ---- yerlərin sətri: işləyən mətnin özündən (tipi silinmiş TypeScript, çevrilmiş kod) ----
  let sazla = null; const yerler = () => { let lazim = false; for (const Y of YER.values()) for (const v of Y.values()) if (v === 0) lazim = true; if (!lazim) return; if (!sazla) { sazla = new Map(); ses.on('Debugger.scriptParsed', m => { if (YER.has(m.params.scriptId)) sazla.set(m.params.scriptId, m.params.sourceMapURL ?? ''); }); } sor('Debugger.enable');
    for (const [s, Y] of YER) { const yeni = [...Y].filter(x => x[1] === 0).map(x => x[0]).sort((a, b) => a - b); if (!yeni.length) continue; const m = sor('Debugger.getScriptSource', { scriptId: s })?.scriptSource; if (m === undefined) continue; let xr = null; try { xr = xerite(sazla.get(s), FAYL.get(s)); } catch {} const o = [], Y2 = ADLAR.get(s); let l = 1, i = -1, bas = 0;
      for (const y of yeni) { for (let j; (j = m.indexOf('\n', i + 1)) >= 0 && j < y; i = j) { l++; bas = j + 1; } let st = l, f = 0; if (xr) { const e = y < 0 ? { originalLine: 0, originalSource: xr.findEntry(l - 1, 0)?.originalSource ?? xr.payload.sources?.[0] } : xr.findEntry(l - 1, y - bas); if (e?.originalLine !== undefined) { st = e.originalLine + 1; const p = e.originalSource ? fayl(/^file:/.test(e.originalSource) ? e.originalSource : path.resolve(KOK, path.dirname(FAYL.get(s)), e.originalSource)) : null; if (p && existsSync(path.join(KOK, p))) f = p; } }
        const ad = Y2.get(y) ?? ''; o.push(y, st, adi(m, y, ad), f); Y.set(y, 1); } yaz(['X', s, o]); }
    sor('Debugger.disable'); };
  // V8 adsız funksiyaya bəzən qonşu mənimsətmənin adını «güman edir» — ad yalnız mətndə həqiqətən onundursa saxlanır
  const adi = (m, y, ad) => { if (ad === '<modul>' || !ad) return ad; const s2 = m.slice(y, y + 400); if (/^constructor\b/.test(s2)) return 'constructor'; const k = ad.split('.').pop(), q = k.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&');
    return new RegExp(`^(?:(?:async|function|get|set|static|class)\\b\\s*|[*\\s])*['"\\[]*${q}(?![\\w$])`).test(s2) || new RegExp(`(?<![\\w$])${q}['"\\]]*\\s*(?::[^=;{}]*)?(?:=|:|\\?\\?=|\\|\\|=)\\s*\\(*$`).test(m.slice(Math.max(0, y - 300), y)) ? k : ''; };
  const xerite = (u, f) => { if (!u) return null; let j; if (/^data:/.test(u)) { const [b, d] = [u.slice(0, u.indexOf(',')), u.slice(u.indexOf(',') + 1)]; j = /base64/.test(b) ? Buffer.from(d, 'base64').toString() : decodeURIComponent(d); } else j = readFileSync(path.resolve(KOK, path.dirname(f), decodeURIComponent(u)), 'utf8'); return new mod.SourceMap(parse(j)); };

  // vitest işçisi 'exit' hadisəsi olmadan öldürülür (tinypool: kill / terminate): nəticəni pool-a göndərməzdən ƏVVƏL yazılır. forks — process.send, threads — MessagePort
  const netice = m => !!m && typeof m === 'object' && ((m.__tinypool_worker_message__ === true && m.taskId !== undefined) || (m.taskId !== undefined && 'usedMemory' in m) || (m.__vitest_worker_response__ === true && m.type === 'testfileFinished'));
  const bosalt = (o, ad) => { const f = o?.[ad]; if (typeof f === 'function') o[ad] = function (m, ...a) { if (netice(m)) try { temiz = false; kes(); yerler(); } catch {} return Reflect.apply(f, this, [m, ...a]); }; };
  if (!wt.isMainThread) bosalt(wt.MessagePort.prototype, 'postMessage'); else if (process.send && /[\\/](tinypool|vitest)[\\/]/.test(process.argv[1] ?? '')) bosalt(process, 'send');
  // ---- son: layihənin öz 'exit' dinləyiciləri də yazılsın deyə hadisədən sonra ----
  const son = kod => { if (cixis) return; cixis = true; if (vaxtli) dayandir(vaxtli); try { temiz = false; kes(); for (const t of aciq.values()) yaz(['B', id(t), false, Number(saat() - BAS.get(t)) / 1e6, false, false]); yerler(); yaz(['E', kod ?? 0, Number(saat() - ILK) / 1e6]); } catch {} };
  const emit = process.emit; process.emit = function (h, ...a) { if (h !== 'exit') return Reflect.apply(emit, this, [h, ...a]); try { return Reflect.apply(emit, this, [h, ...a]); } finally { son(process.exitCode ?? a[0]); } };
  // Zorla dayandırıla bilən proses (sınaqdakı server, vitest / jest işçisi, vaxtı bitən əmr): hallar başlayana qədər arada bir yazılır
  let vaxtli = qur(() => { if (hal) return; try { kes(); yerler(); } catch {} }, UST ? 250 : 1000); vaxtli.unref?.();
}
