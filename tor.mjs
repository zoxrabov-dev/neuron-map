#!/usr/bin/env node
// Neyron Xəritə: proqramın öz əlaqə beyni. Əmrlər: qos | sual | bax | yoxla | yaz | oyren | imtahan | goster | qayda | qarmaq | birles | mcp
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { yukle, sina, dayaq, dayaqYaz, kokTap, oxuJson, yazJson, torYeri } from './lib/layihe.mjs'; import { hedefAl, proqnoz, isSinaq, yukIs, gucAd } from './lib/beyin.mjs'; import { setirAdlari, niyyetAdlari } from './lib/ferq.mjs'; import { yaziBax } from './lib/yazi.mjs'; import { teklif } from './lib/qayda.mjs'; import { sualYaz, qiriqYaz, faiz, yerAd } from './lib/cap.mjs'; import { lsVar, lsSil, LS_QEYD } from './lib/dil.mjs'; import { yerliYaz, yerlidir, kecid, setirAc } from './lib/yerli.mjs'; import { ayarYaz } from './lib/gez.mjs'; import { zeifdir } from './lib/uygun.mjs'; import { uygunBax, uygunYaz } from './lib/emr-uygun.mjs';
import { EMR, ACARLAR, DILLER, dilSec, dilQoy, dilYaz, cev } from './lib/dil.mjs'; import { gozle, vaxtBitib } from './lib/gozetci.mjs'; import { KOMEK } from './lib/dil-sozluk.mjs';
const BURA = path.dirname(fileURLToPath(import.meta.url));
if (process.platform !== 'win32') process.umask(process.umask() | 0o077);
// dəyərli açarlar «--açar=x» və «--açar x» kimi yazılır. tip — istifadəçinin yazdığı ad (xəta mesajında o adla deyilir)
const DEYERLI = new Map([['kok', '.'], ['ne', '"..."'], ['hedd', '0.01'], ['say', '30'], ['sure', '30'], ['vaxt', '30'], ['deyisen', 'src/a.js#f'], ['pozulan', 'src/b.js#g'], ['dil', 'en']]);
// dəyərsiz açara yalnız hə və ya yox yazmaq olar: «--razi=false» razılıq deyil
const arq = process.argv.slice(2), bay = {}, soz = [], tip = {}, yanlis = [], acarDeyeri = (k, d) => d === undefined || /^(true|1|yes|on)$/.test(d) ? true : (/^(false|0|no|off)$/.test(d) || yanlis.push([k, d]), false); for (let i = 0; i < arq.length; i++) { const m = arq[i].match(/^--([\w-]+)(?:=(.*))?$/s); if (m && arq[i] !== '--') { const k = Object.hasOwn(ACARLAR, m[1]) ? ACARLAR[m[1]] : m[1]; tip[k] = m[1]; let d = m[2]; if (d === undefined && DEYERLI.has(k) && i + 1 < arq.length && !arq[i + 1].startsWith('--')) d = arq[++i]; bay[k] = DEYERLI.has(k) ? d || true : acarDeyeri(k, d); } else if (arq[i] === '--') { soz.push(...arq.slice(i)); break; } else soz.push(arq[i]); }
const yazilan = soz.shift() ?? 'komek'; let emr = Object.hasOwn(EMR, yazilan) ? EMR[yazilan] : yazilan;
if (bay.help || soz[0] === '-h') emr = 'komek';
process.stdout.on('error', e => process.exit(e.code === 'EPIPE' ? 0 : 1)); // «| head» kimi boru tez bağlananda xəta mətni çıxmasın
const ACAR = new Set('kok json hamisi ne hedd tam say sure vaxt teze deyisen pozulan yolsuz razi dil help version'.split(' ')), yadAcar = Object.keys(bay).filter(x => !ACAR.has(x));
dilQoy(dilSec(DILLER.includes(bay.dil) ? bay.dil : undefined)); const xam = process.stderr.write.bind(process.stderr); process.stderr.write = (s, ...a) => xam(typeof s === 'string' ? cev(s) : s, ...a); // bütün cavablar seçilən dildə çıxır; --json olduğu kimi qalır
// --json-da hazır JSON sətri olduğu kimi gedir; adi mətn (zərfə düşən) seçilən dilə çevrilir
const yaz = s => { s = String(s); const q = lsVar(s); if (q) s = lsSil(s); process.stdout.write((bay.json && /^\s*\{/.test(s) ? s : cev(s) + (q ? '\n' + cev(LS_QEYD) : '')) + '\n'); }, bit = (s, k = 1) => { process.stderr.write(s + '\n'); process.exit(k); };
// --json: stdout — hər əmrdə və hər çıxış yolunda bir JSON sənədi. Öz JSON-u olan əmrin cavabı olduğu kimi gedir; qalan çıxış (xəta da) bitəndə bir zərfə yığılır. `mcp` öz protokolu ilə danışır
let burax = () => {};
if (bay.json) { const cix = process.stdout.write, sehv = process.stderr.write, C = [], X = []; let acıq = false; burax = () => { acıq = true; process.stdout.write = cix; };
  process.stdout.write = (s, ...a) => { C.push(String(s)); if (typeof a.at(-1) === 'function') a.at(-1)(); return true; }; process.stderr.write = (s, ...a) => { X.push(cev(String(s))); return sehv(s, ...a); };
  process.on('exit', kod => { if (acıq || vaxtBitib()) return; let m = C.join(''), oz = false; if (/^\s*\{/.test(m)) try { JSON.parse(m); oz = true; } catch { /* adi mətn */ }
    if (!oz) m = JSON.stringify({ emr, kod, setirler: m ? m.replace(/\n$/, '').split('\n') : [], ...(kod && X.length ? { xeta: X.join('').trim() } : {}) }) + '\n';
    const b = Buffer.from(m); for (let i = 0; i < b.length;) try { i += fs.writeSync(1, b, i); } catch (e) { if (e.code !== 'EAGAIN') break; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10); } }); }
// istifadəçi səhvi də, daxili xəta da bir sətirdir; tam iz yalnız TOR_SAZ=1 ilə
const daxili = e => { if (/^TOR · /.test(e?.message)) bit(e.message, 3); process.stderr.write(`TOR · daxili xəta: ${e?.name ?? 'Error'}: ${String(e?.message ?? e).split('\n')[0]} (tam iz: TOR_SAZ=1)\n`); if (process.env.TOR_SAZ === '1') xam(String(e?.stack ?? e) + '\n'); process.exit(1); };
process.on('uncaughtException', daxili); process.on('unhandledRejection', daxili);
if (+process.versions.node.split('.')[0] < 22) process.stderr.write(`TOR · Node ${process.versions.node} köhnədir: tor Node 22 və ya daha yenisini tələb edir. Davam edirəm, amma nəticə səhv ola bilər.\n`);
for (const [k, n] of DEYERLI) if (bay[k] === true) bit(`--${tip[k]} üçün dəyər lazımdır, məsələn --${tip[k]}=${n}`);
if (bay.dil && !DILLER.includes(bay.dil)) bit('--lang=en | ru | az');
for (const [k, d] of yanlis) if (ACAR.has(k)) bit(`--${tip[k]} yalnız true/false, 1/0, yes/no, on/off qəbul edir: «${d.replace(/\s+/g, ' ').slice(0, 40)}»`);
if (yadAcar.length && emr !== 'qarmaq') bit(`Belə açar yoxdur: --${yadAcar.join(', --')}. Tanınanlar: ${[...ACAR].map(x => '--' + x).join(' ')}`);
for (const x of ['say', 'sure', 'vaxt', 'hedd']) if (x in bay && !(+bay[x] > 0 && Number.isFinite(+bay[x]))) bit(x === 'hedd' ? `--${tip[x]} rəqəm olmalıdır, hədd 0-dan böyük olmalıdır, məsələn --${tip[x]}=0.01` : `--${tip[x]} rəqəm olmalıdır, məsələn --${tip[x]}=30`);
const TOR = `node "${path.join(BURA, 'tor.mjs').replace(/\\/g, '/')}"`;
const kokOl = () => { const k = bay.kok ? path.resolve(bay.kok) : kokTap(process.cwd()); if (!k || !fs.existsSync(torYeri(k, 'ayar'))) bit(`Tor bu qovluğa qoşulmayıb. Layihənin qovluğundan işlət və ya əvvəl qoş: ${TOR} qos <layihənin qovluğu>`); if (kecid(k)) bit('TOR · .tor daxilində simvolik keçid var. Əməliyyat dayandı.',3); return k; };
// «./x», «../x» və olduğun qovluqda olan fayl: olduğun qovluqdan hesablanır, sonra layihəyə nisbi yazılır
const yerCevir = (s, kok, qovluq = false) => { const [, yol, quyruq] = s.match(/^(.*?)((?::\d+(?:-\d+)?)?(?:#.*)?)$/s) ?? []; if (!yol) return s; try { const acıq = /^\.\.?([\\/]|$)/.test(yol), tam = path.resolve(fs.realpathSync(process.cwd()), yol), st = fs.statSync(tam, { throwIfNoEntry: false }); if (!acıq && !(st?.isFile() || (qovluq && st))) return s;
  const r = path.relative(fs.realpathSync(kok), st ? fs.realpathSync(tam) : tam), kenar = r === '..' || r.startsWith('..' + path.sep) || path.isAbsolute(r); return !r || (kenar && !st) ? s : r.split(path.sep).join('/') + quyruq; } catch { return s; } };
const neticeler = kok => { try { return fs.readFileSync(torYeri(kok, 'netice'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(setirAc(l))).map(z => (typeof z.qeyd === 'string' ? { ...z, qeyd: z.qeyd.replace(/[\s\u0000-\u001f«»]+/g, ' ').trim().slice(0, 200) } : z)); } catch { return []; } };
const imtahanQisa = kok => { const i = oxuJson(kok, 'imtahan'); return i ? { tutur: i.tutur, say: i.say, vaxt: i.vaxt, siyahi: i.siyahi } : null; };
export function yaddasdan(P, bas) { const B = new Set(bas.map(b => b[0])), T = P.sec.tarixce ?? oxuJson(P.kok, 'tarixce'), G = P.S.G, birlikde = [], f0 = new Set([...B].map(k => P.S.N.get(k)?.f)); for (const [a, b, c, n] of T?.cut ?? []) if ((B.has(a) || f0.has(a)) && !B.has(b) && !f0.has(b) && c >= 0.12 && n >= 3 && !(G.get(a)?.get(b)?.n.some(z => z[0] !== 'birlikde'))) birlikde.push([b, c, n]); birlikde.sort((a, b) => b[1] - a[1]);
  const kecmis = neticeler(P.kok).filter(z => z.pozulan?.length && z.deyisen?.some(k => B.has(k))).reverse().map(z => `${z.vaxt ? new Date(z.vaxt).toLocaleString('sv').slice(0, 10) : ''} ${z.qeyd ?? z.pozulan.slice(0, 2).join(', ')}`); for (const f of f0) { const t = T?.fayl?.[f]; if (t && t[1] >= 3) kecmis.push(`${f}: ${t[0]} dəyişiklikdən ${t[1]}-i düzəliş`); } const kor = P.S.kor.filter(k => f0.has(k[0]) && [...B].some(b => { const n = P.S.N.get(b); return n.f === k[0] && n.a <= k[1] && k[1] <= n.b; })); return { birlikde: birlikde.filter((x, i, L) => L.findIndex(y => y[0] === x[0]) === i), kecmis, kor }; }
// «fayl:12-40» — yalnız o sətirlərin adları; --ne="text sahəsini çıxarıram" — niyyətdə adı çəkilən sinirlər güclənir
function niyyet(S, H, s, bay) { const T = new Map(), m = s.match(/:(\d+)(?:-(\d+))?$/); if (m) for (const [k] of H.bas) T.set(k, setirAdlari(S, k, +m[1], +(m[2] ?? m[1]))); if (typeof bay.ne === 'string') for (const [k] of H.bas) { const A = niyyetAdlari(S, k, bay.ne); if (A.size) T.set(k, new Set([...(T.get(k) ?? []), ...A])); } return T.size ? T : null; }
const sinaqSay = S => { let n = 0; for (const x of S.N.values()) if (isSinaq(x) && !yukIs(x)) n++; return n; };
// yolu yazılmayan sınaq faylları (izi boş qalanlar): onlar varsa, «heç bir sınaq görməz» demək olmaz
const izsizSay = P => { const Y = P.sec?.yollar ?? [], dolu = new Set(Y.filter(y => y.h?.length).map(y => y.fayl)); return new Set(Y.filter(y => y.fayl && !dolu.has(y.fayl)).map(y => y.fayl)).size; };

// ölçüsünə görə oxunmayan fayl soruşulanda «yoxdur» deyilmir
function boyukTap(P, s) { const y = s.trim().replace(/\\/g, '/').replace(/^\.\//, '').split('#')[0].replace(/:\d+(-\d+)?$/, ''), B = P.G.atilan.boyuk; if (!y || P.S.F.has(y)) return null; if (B.includes(y)) return y; if ([...P.S.F.keys()].some(f => f.endsWith('/' + y))) return null; const L = B.filter(f => f.endsWith('/' + y)); return L.length === 1 ? L[0] : null; }

// oxuyan əmrlərin vaxt həddi (saniyə): TOR_VAXT, 0 — nəzarətsiz
if (['qos', 'sual', 'bax', 'yoxla', 'goster', 'oyren', 'uygun'].includes(emr)) { const v = process.env.TOR_VAXT, saniye = v && +v >= 0 ? +v : emr === 'qos' || emr === 'yoxla' ? 600 : 180;
  const durgun = Math.min(60, saniye); // bir faylın üstündə ən çox bu qədər: fayllar irəliləyirsə, ümumi hədd gözlənir
  gozle({ saniye, durgun, metn: cev(`TOR · «${yazilan}» əmri ${saniye} saniyədə bitmədi və dayandırıldı. İlişən faylı və ya qovluğu .tor/ayar.json-da «oxunma» siyahısına yaz, ya da TOR_VAXT dəyişənini artır (0 — nəzarətsiz).`), durgunMetn: cev(`TOR · «${yazilan}» əmri bir faylda ${durgun} saniyədən çox ilişdi və dayandırıldı. O faylı .tor/ayar.json-da «oxunma» siyahısına yaz, ya da TOR_VAXT dəyişənini artır (0 — nəzarətsiz).`), son: cev('Son oxunan fayl: «\x01»'), json: bay.json ? emr : null }); }

if (bay.version || emr === 'version') process.stdout.write(`neuron-map ${JSON.parse(fs.readFileSync(path.join(BURA, 'package.json'), 'utf8')).version}\n`);
else if (emr === 'dil') { if (soz[0] && !DILLER.includes(soz[0])) bit('lang en | ru | az'); if (soz[0]) dilYaz(soz[0]); process.stdout.write(`TOR · ${soz[0] ?? dilSec()}\n`); }
else if (emr === 'qos') { const kok = path.resolve(soz[0] ?? bay.kok ?? '.'); if (!fs.existsSync(kok)) bit('Qovluq yoxdur: ' + kok); if (!fs.statSync(kok).isDirectory()) bit('Bu qovluq deyil, fayldır: ' + kok); { const x = kecid(kok); if (x) bit(`${x} başqa yerə aparan keçiddir, ora yazmıram. Onu özün yoxla və götür, sonra yenidən qoş.`); } const t = performance.now(), ilk = !fs.existsSync(torYeri(kok, 'ayar')); if (!yerlidir(kok)) for (const x of ['5-yaddas/sessiya', '2-huceyre/oxu.json', '5-yaddas/ozu.json', '5-yaddas/gecmis.json']) fs.rmSync(path.join(kok, '.tor', x), { recursive: true, force: true }); /* başqa yerdən gələn oxu və qarmaq yaddaşı işlədilmir: kod burada təzədən oxunur */ if (ilk) { fs.mkdirSync(path.join(kok, '.tor'), { recursive: true, mode: 0o700 }); yazJson(kok, 'ayar', { ver: 1, qosuldu: new Date().toISOString(), oxunma: [] }); }
  { const g = path.join(kok, '.tor', '.gitignore'), v = fs.existsSync(g) ? fs.readFileSync(g, 'utf8') : '', S0 = v.split(/\r?\n/); /* git-ə yalnız xəritə, ayar və qaydalar düşür, qalan hər şey bu kompüterindir */ if (!S0.includes('*')) fs.writeFileSync(g, ['*', '!.gitignore', '!XERITE.md', '!ayar.json', '!6-qayda/', '!6-qayda/qaydalar.json'].join('\n') + '\n'); }
  const P = yukle(kok, { yazma: true, subut: true }); P.tarixceQur(); if (!oxuJson(kok, 'qayda')) yazJson(kok, 'qayda', teklif(P.S)); yerliYaz(kok);
  // təkrar qoşulanda «düz hal» özbaşına dəyişmir: yoxlanmamış dəyişiklik (bəlkə də qırıq) düz sayılmasın. Onu yalnız `yoxla` və `tesdiq` dəyişir
  const D = ilk ? null : dayaq(P, undefined, { sus: true }) /* böyüyən fayl haqqında söz bu əmrin öz xülasəsində var */, aciq = D?.deyisen ?? []; if (!D) dayaqYaz(P); const { xeriteYaz } = await import('./lib/xerite.mjs'), ms = Math.round(performance.now() - t);
  // --tam: sınaqların keçdiyi yol da (4-cü qat) dərhal yazılır. İmtahan buraya daxil deyil: o, kodu nüsxədə pozur, ayrıca razılıq istəyir
  if (bay.tam) try { await (await import('./lib/emr-yaz.mjs')).default({ kok, soz: [], bay, yaz, bit: s => { throw new Error(s); }, neticeler }); } catch (e) { yaz('TOR · 4-cü qat yazılmadı: ' + e.message); }
  if (fs.existsSync(torYeri(kok, 'goster.html'))) try { await (await import('./lib/emr-goster.mjs')).default({ kok, soz: [], bay: {}, yaz: () => {}, bit: s => { throw new Error(s); }, neticeler }); } catch { /* şəkil sonra da çəkilir */ }
  yaz(xeriteYaz(bay.tam ? yukle(kok) : P, { ms, ilk })); if (aciq.length) yaz(`Yoxlanmamış dəyişiklik var: ${aciq.length} fayl (${aciq.slice(0, 3).join(', ')}${aciq.length > 3 ? ' …' : ''}). «Düz hal» dəyişmədi — əvvəl tor bax, sonra tor yoxla (sınaq yoxdursa, tor tesdiq).`);
  // özünü yoxlama xəritədən sonra: istifadəçi cavabı gözləmir. Adi qoşulmada qısa vaxt (≈10 s), --full ilə 60 s; bitməsə, «tor adapt» tamamlayır
  try { const uy = uygunBax(kok, P, bay.tam ? { sure: 60_000 } : {}); if (uy) yaz(uygunYaz(uy)); } catch (e) { process.stderr.write('TOR · özünü yoxlaya bilmədi: ' + e.message + '\n'); }
  const pz = [...P.S.F].filter(([, x]) => x.o.pozuq && x.o.pozuq[2] !== 'serh' && x.o.pozuq[2] !== 'surum').map(([f, x]) => `${f}:${x.o.pozuq[0]} (${x.o.pozuq[1]})`); if (pz.length) yaz(`DİQQƏT: ${pz.length} fayl yazılışca pozuqdur, içi oxunmadı: ${pz.slice(0, 4).join(', ')}${pz.length > 4 ? ' …' : ''}`);
  /* işləyən Python-dan yeni yazılış: fayl pozuq deyil, onu bu Python oxuya bilmir */ { const sr = [...P.S.F].filter(([, x]) => x.o.pozuq?.[2] === 'surum').map(([f, x]) => `${f}:${x.o.pozuq[0]}`); if (sr.length) yaz(`DİQQƏT: ${sr.length} faylı bu Python aça bilmədi (yazılış ondan yenidir), içi oxunmadı: ${sr.slice(0, 4).join(', ')}${sr.length > 4 ? ' …' : ''}. Daha yeni Python-u TOR_PYTHON ilə göstər`); }
  yaz(`Bundan sonra layihənin qovluğundan (yuxarıda «tor» — elə bu əmrdir): ${TOR} sual … | bax | yoxla`); }
else if (emr === 'sual') { const kok = kokOl(), s = yerCevir(soz.join(' '), kok); if (!s) bit('Nəyi dəyişmək istəyirsən? Məsələn: tor sual src/siyahi.js#createSiyahi  və ya  tor sual "hesabatın yazılması"'); const P = yukle(kok, { yazma: true, kes: 'mezmun', subut:false }), H = hedefAl(P.S, s); const boyuk = boyukTap(P, s); if (boyuk) { yaz(bay.json ? JSON.stringify({ error: 'too_large', code: 3, boyuk }) : `TOR · «${boyuk}»: bu fayl çox böyükdür, ona görə oxunmayıb (hədd 1,5 MB; json, txt, md, yaml, xml üçün 400 kB)`); process.exit(3); } if (bay.json && (H?.yoxdur || !H)) { yaz(JSON.stringify({error:'not_found',code:3,yaxin:H?.yaxin??[]}));process.exit(3); } if (H?.yoxdur) { yaz(`TOR · ${s}: ${H.yoxdur}${/yoxdur$/.test(H.yoxdur) ? `. Yeni fayl yazacaqsansa, ona oxşayan mövcud yeri soruş${H.yaxin.length ? `: ${H.yaxin.join(', ')}` : ''}` : ''}`); process.exit(3); } if (H?.qeyd && !bay.json) yaz(`TOR · ${H.sozle ? `«${s}»` : s}: ${H.qeyd}`); if (H?.diger?.length && !bay.json) yaz('Başqa namizədlər: ' + H.diger.map(k => `«${k}»`).join(', ')); if (!H) { yaz(`TOR · «${s}»: belə yer tapmadım (yeni işdirsə — yaxın yerləri fayl adı ilə soruş)`); process.exit(3); } if (+bay.hedd > 1) process.stderr.write(`TOR · --${tip.hedd}=${bay.hedd}: hədd 1-dən böyükdür, heç bir bal ora çatmır — yalnız məcburi işlər qalır. Adi hədd 0 ilə 1 arasıdır, məsələn --${tip.hedd}=0.01\n`); P.S.tam_ = !!bay.hamisi; const R = proqnoz(P.S, H.bas, { hedd: bay.hedd ? +bay.hedd : null, tox: niyyet(P.S, H, s, bay) });
  if (bay.json) yaz(JSON.stringify({ ...(H.qeyd ? {qeyd:H.qeyd}:{}), ...(H.diger ? { namized: H.diger } : {}), hedef: H.ad, bas: H.bas.map(b => b[0]), yerler: R.yerler.map(o => ({ yer: o.k, guc: gucAd(o.p), p: +o.p.toFixed(4), niye: o.nov, gizli: o.gizli })), cemi: R.yerler.length + R.kesik.length, isler: R.sinaqlar.map(o => ({ is: o.k, guc: gucAd(o.p, true), p: +o.p.toFixed(3) })), deyen: R.deyenler, kor: R.kor })); else yaz(sualYaz(P.S, H, R, { ...yaddasdan(P, H.bas), imtahan: imtahanQisa(kok), sinaqSay: sinaqSay(P.S), izsiz: izsizSay(P), tam: !!bay.hamisi, zeif: zeifdir(P.S, R.bas.keys()), izah: true })); }
else if (emr === 'bax') { const kok = kokOl(), P = yukle(kok, { yazma: true, kes: 'mezmun' }), D = dayaq(P); if (!D) bit('Dayaq yoxdur: node tor.mjs qos'); if (!D.deyisen.length && (P.G.natamam || D.elaveFerq)) { yaz(bay.json ? JSON.stringify({deyisen:[],qiriq:[],yerler:[],cemi:0,isler:[],elaveFerq:D.elaveFerq,natamam:!!P.G.natamam}) : 'TOR · Qrafdan kənar giriş dəyişib və ya ölçülməyib. Tam yoxlama lazımdır.'); process.exit(3); } if (!D.deyisen.length) { if (D.kohnelib) dayaqYaz(P); yaz(bay.json ? JSON.stringify({ deyisen: [], qiriq: [], yerler: [], cemi: 0, isler: [] }) : 'TOR · dəyişiklik yoxdur' + ayarYaz(P.G)); process.exit(0); } if (D.kohnelib && !D.elaveFerq && !bay.json) yaz(`TOR yenilənib, amma ${D.deyisen.length} fayl hələ yoxlanmayıb (${D.deyisen.slice(0, 3).join(', ')}${D.deyisen.length > 3 ? ' …' : ''}): köhnə oxu ilə tutuşdurulur, artıq yer görünə bilər.`);
  D.S.tam_ = P.S.tam_ = !!bay.hamisi; const { U, Q, R, bos } = yaziBax(D.S, P.S, D.deyisen, { qayda: oxuJson(kok, 'qayda') }); { /* köhnə və yeni hal ayrıca kəsilir: kənarda qalanların birləşməsi */ const var_ = new Set([...R.yerler.map(o => o.k), ...R.bas.keys()]); R.kesik = [...new Map([D.S, P.S].flatMap(S => S.kesik_ ?? []).filter(o => !var_.has(o.k)).map(o => [o.k, o])).values()]; } const qorunan = Q.some(q => q.nov === 'qorunan yer'); process.exitCode = qorunan || Q.some(q => q.agir === 3) ? 2 : 0;
  if (D.elaveFerq || P.G.natamam) { if (!process.exitCode) process.exitCode = 3; if (!bay.json) yaz('TOR · Qrafdan kənar giriş dəyişib və ya ölçülməyib. Tam yoxlama lazımdır.'); }
  if (bay.json) { yaz(JSON.stringify({ ...(D.elaveFerq || P.G.natamam ? {elaveFerq:D.elaveFerq,natamam:!!P.G.natamam} : {}), deyisen: D.deyisen, qiriq: Q.map(q => ({ guc: q.agir, nov: q.nov, ad: q.ad, metn: q.metn, yerler: q.kim })), yerler: R.yerler.map(o => ({ yer: o.k, guc: gucAd(o.p), p: +o.p.toFixed(4) })), cemi: R.yerler.length + R.kesik.length, isler: R.sinaqlar.map(o => ({ is: o.k, guc: gucAd(o.p, true), p: +o.p.toFixed(3) })) })); }
  else if (bos && !Q.length) { yaz(`TOR · ${D.deyisen.length} faylda yalnız şərh və ya boşluq dəyişib: heç nəyə dəymir`); }
  else { yaz(sualYaz(P.S, { ad: `${D.deyisen.length} fayl, ${U.deyisib.length} hüceyrə dəyişib, ${U.yeni.length} yeni, ${U.silinib.length} silinib${U.sira.length ? `; ${U.sira.slice(0, 3).join(', ')}: hissələr eynidir, sıra və ya boşluq dəyişib — mənası dəyişə bilər` : ''}` }, R, { izsiz: izsizSay(P), sinaqSay: sinaqSay(P.S), enCox: 4, tam: !!bay.hamisi, zeif: zeifdir(P.S, R.bas.keys()) })); yaz(qiriqYaz(Q, bay.hamisi ? Infinity : 6, true)); if (ayarYaz(P.G)) yaz('DİQQƏT' + ayarYaz(P.G).replace(/^;/, ':')); if (R.sinaqlar.length) yaz(`SONRA: node "${path.join(BURA, 'tor.mjs')}" yoxla — yalnız dəyən işlər`); } }
else if (emr === 'tesdiq') { const kok = kokOl(); let P = yukle(kok, { yazma: true, kes: 'mezmun' }); const son = neticeler(kok).at(-1);
  // təsdiq anında düşən sınaq köhnə dərd kimi yazılır: növbəti `yoxla` onu sonrakı dəyişikliyin üstünə yazmasın və əlaqə kimi öyrənməsin. Bunun üçün sınaqlar işləyir
  const [{ sinaqTap, islet }, { dusenAd }] = await Promise.all([import('./lib/sinaq.mjs'), import('./lib/emr-yaz.mjs')]), T = sinaqTap(kok, [...P.S.F.keys()]); let dusen = 0, ad = '', tam = true;
  if (T.js.length + (T.py?.fayllar.length ?? 0)) { const h = islet(kok, T, { python: P.ayar.python, vaxt: +(bay.vaxt ?? 600) * 1000 }), L = [...h.hal], yixilan = L.filter(([, x]) => !x.kecdi), Y = new Set(yixilan.map(([b]) => dusenAd(b))), K = new Set(L.filter(([, x]) => x.kecdi).map(([b]) => dusenAd(b)));
    dusen = Y.size; ad = yixilan[0]?.[1].ad.split(' > ').pop().slice(0, 90) ?? ''; tam = !!L.length && !h.xeta && !h.islemedi.length && !h.bosFayl.size;
    fs.mkdirSync(torYeri(kok, '5-yaddas'), { recursive: true }); yazJson(kok, '5-yaddas/dusen.json', [...new Set([...oxuJson(kok, '5-yaddas/dusen.json', []).map(dusenAd).filter(b => !K.has(b)), ...Y])]);
    P = yukle(kok, { yazma: true, kes: 'mezmun' }); /* sınaq faylları dəyişə bilər */ }
  // son «düz hal»dan sonra yoxla yıxılıbsa (yollar yalnız onun qeydində olur), qırığın düz sayıldığı açıq deyilir
  const yix = dayaq(P)?.deyisen?.length && son?.yollar && son.vaxt > (oxuJson(kok, 'dayaq')?.vaxt ?? '') ? son.pozulan.length : 0; dayaqYaz(P, {hal:'əl ilə'}); yazJson(kok,'7-beyin/qebul.json',{hal:'əl ilə'});
  yaz('TOR · indiki hal əl ilə təsdiqləndi. Bu, sınaq sübutu sayılmır.' + (dusen ? ` DİQQƏT: ${dusen} sınaq indi düşür («${ad}»): köhnə dərd kimi yadda saxlandı, tor onu sonrakı dəyişikliyin üstünə yazmayacaq.` : '') + (tam ? '' : ' Sınaqların hamısı nəticə vermədi: düşənlərin siyahısı natamam ola bilər.') + (yix && !tam && !dusen ? ` DİQQƏT: bu dəyişiklikdə sonuncu yoxlamada ${yix} sınaq yıxılmışdı («${son.qeyd}»), sonra keçdiyi görünmür. Düzəlməyibsə, tor onu bir də deməyəcək.` : '')); }
else if (['yoxla', 'yaz', 'oyren', 'imtahan', 'uygun', 'goster', 'qayda', 'qarmaq', 'birles', 'mcp'].includes(emr)) { const m = await import(`./lib/emr-${emr}.mjs`); const kok = emr === 'qarmaq' ? null : kokOl(); if (emr === 'mcp') burax(); if (emr === 'goster' && soz.length) soz.splice(0, soz.length, yerCevir(soz.join(' '), kok)); if (emr === 'qayda' && soz[1]) soz[1] = yerCevir(soz[1], kok, true); if (emr === 'oyren') for (const k of ['deyisen', 'pozulan']) if (bay[k]) bay[k] = bay[k].split(',').map(x => yerCevir(x, kok)).join(','); await m.default({ kok, soz, bay, yaz, bit, neticeler });
  // xəritədə yolların, qaydaların və imtahanın rəqəmi var: bu əmrlərdən sonra o da təzələnir
  if (/^(yaz|imtahan|qayda)$/.test(emr) && fs.existsSync(torYeri(kok, 'XERITE.md'))) (await import('./lib/xerite.mjs')).xeriteYaz(yukle(kok), { ilk: false }); }
else { const taninir = /^(komek|help|-h|-v)$/.test(emr); if (!taninir) { process.stderr.write(`Belə əmr yoxdur: ${emr}\n`); process.exitCode = 1; } const D = dilSec(); if (KOMEK[D]) process.stdout.write(KOMEK[D] + '\n'); else yaz(`Neyron Xəritə — proqramın öz əlaqə beyni
  qos <qovluq>       layihəyə qoşulur: papkaları gəzir, qatları qurur (.tor/), XERITE.md yazır
                     [--tam: sınaqların keçdiyi yolu da yazır; layihənin sınaqlarını işlədir]
  sual <yer | söz>   KOD YAZILMAZDAN ƏVVƏL: bu dəyişsə, nə pozula bilər   [--ne="nəyi dəyişirəm"]
                     [--limit=0.01: yalnız balı bundan yuxarı olanlar (0..1); 1-dən böyük hədd heç nəyi keçirmir]
  bax                yazılandan dərhal sonra: hansı əlaqə qırıldı, nə dəydi
  yoxla              seçilmiş sınaq fayllarını işlədir. Tam yoxlama üçün --hamisi
  yaz                hər sınağın keçdiyi yolu yazır (4-cü qat)
  imtahan --razi     tor özünü sınayır: müvəqqəti nüsxədə qəsdən pozur, tutub-tutmadığını sayır
                     (sınaqlarınız əsl bazaya, hesaba və ya sənədə toxunursa, işlətməyin)
  uygun              özünü git keçmişi ilə yoxlayır və layihəyə uyğunlaşır (layihə böyüyəndə bunu özü edir)
  oyren "<nə pozuldu>" --deyisen=<yer> --pozulan=<yer>   sonradan tapılan pozulmanı öyrədir
  goster             şəbəkənin şəkli (HTML)
  qayda              qaydaları göstərir  [qayda qoru <yer> "<söz>" — toxunulmaz yer]
  birles <budaq> [budaq]  iki budağı müvəqqəti qovluqda birləşdirib yoxlayır: ayrı-ayrı keçən işlər
                     birlikdə pozulurmu. Layihə dəyişmir, amma budaqların sınaqları işləyir
  mcp                toru başqa AI proqramlarına açan yerli server (Cursor, VS Code və s.)
  tesdiq             müqayisə nöqtəsini əl ilə dəyişir. Sınaq sübutu vermir
                     (sınaqları işlədir: indi düşənlər köhnə dərd kimi yadda qalır)
  dil en | ru | az   dili yadda saxlayır   [--lang=en — bir əmr üçün]
  --help, --version  bu kömək; versiya

AÇARLAR (mötərizədə ingiliscə adı)
  --kok (--root)            layihənin qovluğu (yazılmasa, olduğun qovluqdan tapılır)
  --hamisi (--all)          yoxla: bütün sınaqlar; sual, bax: siyahı tam göstərilir
  --ne (--why)              sual, goster: nəyi dəyişdiyini de, proqnoz ona görə dəqiqləşir
  --hedd (--limit)          sual: yalnız balı bundan yuxarı olanlar (0..1)
  --tam (--full)            qos: sınaqların keçdiyi yolu da yazır
  --say (--count)           imtahan: neçə yer qəsdən pozulsun (adi: 60)
  --sure (--time)           imtahan, uygun: ümumi vaxt həddi, saniyə (adi: 1200 və 60)
  --vaxt (--timeout)        yoxla, yaz, birles, tesdiq: sınaqların bir qaçışının vaxt həddi, saniyə (adi: 600)
  --teze (--refresh)        imtahan: əvvəlki nəticəsiz, yenidən; qayda: qaydalar yenidən təklif olunur
  --deyisen (--changed)     oyren: dəyişən yer
  --pozulan (--broken)      oyren: pozulan yer
  --yolsuz (--no-trace)     yoxla: yollar yazılmır; imtahan: əvvəlcə yol yazmır
  --razi (--agree)          imtahan: nüsxədə pozmağa razılıq
  --json                    stdout-a bir JSON sənədi (açarlar dəyişmir)
  --lang (--dil)            en | ru | az: yalnız bu əmr üçün dil
  --help                    bu kömək
  --version                 versiya

ÇIXIŞ KODLARI
  0  qaydasındadır
  1  xəta və ya düşən sınaq
  2  qırıq əlaqə və ya qorunan yer
  3  natamam: tapılmadı, sübut olunmadı, vaxt bitdi`); }
