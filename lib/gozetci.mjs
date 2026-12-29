// Gözətçi: oxuyan əmr ilişsə (əsas axın sinxron dövrdə qalsa belə), ayrı axın bir sətir yazır və prosesi 3 kodu ilə bitirir.
// İki hədd var: əmrin ümumi vaxtı (saniye) və bir faylın üstündə dayanma (durgun): fayllar irəliləyirsə, böyük layihə vaxtından əvvəl kəsilmir, bir faylda ilişən isə tez tutulur.
// Hədd yalnız torun öz işinə aiddir: sınaq prosesini gözlədiyi vaxt sayılmır (sınaqların öz həddi var — --timeout).
// Əsas axın məşğul olanda onu yalnız V8 yoxlayıcısı kəsə bilir. spawnSync-də o da gözləyir: ona görə torun öz alt prosesinə (git, oxuyucu) qalan vaxtdan artıq verilmir;
// başqa yerdə ilişibsə, 3 saniyə sonra proses zorla öldürülür.
import fs from 'node:fs'; import { Worker } from 'node:worker_threads'; import cp from 'node:child_process'; import { syncBuiltinESMExports } from 'node:module'; import path from 'node:path';
const OLCU = 2048; let yer = null, uz = null;
// uz: 0 — faylın uzunluğu, 1 — sayğac, 2 — gözətçi işə düşüb, 3 — sınaqlara getmiş ms, 4 — sınaq gözləməsinin başlanğıcı, 5 — işləyən sınaq prosesləri
const an = () => Math.round(process.uptime() * 1000), bax = i => Atomics.load(uz, i);
const sinaqBas = () => { if (bax(2)) process.reallyExit(3); Atomics.store(uz, 0, 0); if (!bax(5)) Atomics.store(uz, 4, an()); Atomics.add(uz, 5, 1); };
const sinaqSon = () => { if (bax(5) === 1) Atomics.add(uz, 3, an() - bax(4)); Atomics.sub(uz, 5, 1); }; // əvvəl vaxt yazılır, sonra say azalır: gözətçi artıq saya bilməz
// sınaq prosesi: asinxron açılan (yol, layihənin tam sınaq əmri) və ya öz vaxt həddi olan spawnSync (sinaq.mjs). git və sintaksis yoxlaması torun öz işidir
function proseslereBax(ms, t0) { const { spawn, spawnSync } = cp, qalan = () => ms - (an() - t0 - bax(3));
  cp.spawn = function (...a) { sinaqBas(); let c; try { c = spawn.apply(this, a); } catch (e) { sinaqSon(); throw e; } c.once('close', sinaqSon); return c; };
  cp.spawnSync = function (emr, arq, secim) { const s = (Array.isArray(arq) ? secim : arq) ?? {};
    if (s.timeout > 0 && !/^git(\.exe)?$/i.test(path.basename(String(emr))) && !arq?.includes?.('--check')) { sinaqBas(); try { return spawnSync.call(this, emr, arq, secim); } finally { sinaqSon(); } }
    const q = Math.max(1, Math.ceil(qalan()) + 500), y = q < (s.timeout || Infinity) && q < 2 ** 31 ? { ...s, timeout: q, killSignal: 'SIGKILL' } : s;
    const r = Array.isArray(arq) ? spawnSync.call(this, emr, arq, y) : spawnSync.call(this, emr, y);
    if (qalan() <= 0) Atomics.wait(uz, 2, 0, 2000); // vaxt burada bitib: gözətçi xəbərini yazsın
    if (bax(2)) process.reallyExit(3); return r; };
  syncBuiltinESMExports(); }
// oxuyucular oxuduqları faylı bura yazır ('' — indi fayl oxunmur); gözətçi işə düşməyibsə, heç nə etmir
export function indi(fayl) { if (!yer) return; const n = yer.write(String(fayl).slice(0, OLCU / 4), 'utf8'); Atomics.store(uz, 0, n); Atomics.add(uz, 1, 1); }
// Çıxışdan əvvəl və ilişən əmrdə eyni xəbər. 6-cı xana bir göndərəni seçir.
// Yazı tamamlanmadan o biri axın prosesi bağlamamalıdır.
function bildir(fs, w, uz, metn) {
  if (Atomics.compareExchange(uz, 6, 0, 1) !== 0) return false;
  const n = Atomics.load(uz, 0);
  const f = n ? Buffer.from(w.yer, 0, n).toString('utf8').replace(/[\x00-\x1f]/g, ' ') : '';
  const m = metn + (f ? ' ' + w.son.replace('\x01', () => f) : '');
  try { fs.writeSync(2, m + '\n'); } catch {}
  if (w.json) try { fs.writeSync(1, JSON.stringify({ emr: w.json, kod: 3, setirler: [], xeta: m }) + '\n'); } catch {}
  Atomics.store(uz, 2, 1);
  Atomics.notify(uz, 2);
  return true;
}
export function vaxtBitib() { return uz !== null && bax(6) === 1; }
const ISCI = `const fs = require('node:fs'), { workerData: w } = require('node:worker_threads'), uz = new Int32Array(w.uz);
const bildir = ${bildir.toString()};
const bitir = metn => { if (!bildir(fs, w, uz, metn)) return;
  setTimeout(() => process.kill(process.pid, 'SIGKILL'), 3000);
  try { const s = new (require('node:inspector').Session)(); s.connectToMainThread(); // Əvvəl çıxış kodunu təyin et. Sonra əsas axını kəs və daxili yoxlayıcını ayır.
    s.post('Runtime.evaluate', { expression: 'process.exitCode = 3' }, () => {
      try { s.post('Runtime.terminateExecution'); } finally { s.disconnect(); }
    }); } catch {} };
const an = () => Math.round(process.uptime() * 1000), sinaqda = () => Atomics.load(uz, 5) > 0;
setInterval(() => { const a = sinaqda(), b = Atomics.load(uz, 4), p = Atomics.load(uz, 3), t = an(); if (t - w.t0 - p - (a ? t - b : 0) >= w.ms) bitir(w.metn); }, 200);
if (w.durgun > 0) { let son = Atomics.load(uz, 1), vaxt = Date.now(); setInterval(() => { const c = Atomics.load(uz, 1); if (c !== son || !Atomics.load(uz, 0) || sinaqda()) { son = c; vaxt = Date.now(); } else if (Date.now() - vaxt >= w.durgun) bitir(w.durgunMetn); }, 500); }`;
// saniye = 0 — nəzarətsiz. durgun — bir faylın üstündə ən çox neçə saniyə qalmaq olar (0 — bu yoxlama yoxdur). Axın unref olunur: bitmiş prosesi diri saxlamır.
// metn, durgunMetn və son çağıran tərəfdə tərcümə olunur (son içində \x01 — faylın yeri)
export function gozle({ saniye, metn, son, json = null, durgun = 0, durgunMetn = metn }) { if (!(saniye > 0)) return null; const y = new SharedArrayBuffer(OLCU), u = new SharedArrayBuffer(28); yer = Buffer.from(y); uz = new Int32Array(u);
  const ms = Math.min(saniye * 1000, 2 ** 31 - 1), t0 = an();
  try { const w = new Worker(ISCI, { eval: true, workerData: { yer: y, uz: u, ms, t0, durgun: Math.max(0, Math.min(durgun, saniye)) * 1000, metn, durgunMetn, son, json }, resourceLimits: { maxOldGenerationSizeMb: 32 } }); w.on('error', () => {}); w.unref(); proseslereBax(ms, t0);
    // Qısa əmr gözətçinin ilk dövründən əvvəl qurtara bilər.
    process.prependOnceListener('exit', () => {
      const t = an(), is = bax(5) > 0 ? t - bax(4) : 0;
      if (t - t0 - bax(3) - is >= ms) bildir(fs, { yer: y, son, json }, uz, metn);
      else Atomics.compareExchange(uz, 6, 0, 2);
      if (vaxtBitib()) {
        if (!bax(2)) Atomics.wait(uz, 2, 0, 2000);
        process.exitCode = 3;
      }
    });
    return w; } catch { yer = uz = null; return null; } }
