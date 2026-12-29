// muxbir.mjs + «giriş faylı» sətri. node:test nəticənin faylı kimi test() çağırılan yeri verir (support/runcases.js), sınaq faylını yox:
// hər faylın nəticələrindən SONRA {"giris": fayl} sətri gəlir — sinaq.mjs əvvəlki sətirləri həmin sınaq faylına yazır.
import path from 'node:path'; import muxbir from './muxbir.mjs';
/* Node 24+: --test-timeout vaxtı bitən sınağın FAYLINI buraxmır (açıq taymer prosesi saxlayır), növbəti fayllar isə heç işləmir. Vaxtı bitən sınaqdan sonra
   hədd + 1.5 s ərzində heç bir hadisə gəlmirsə, o faylda işləyən sınaq yoxdur (hər sınaq həddlə bağlıdır): faylın prosesi dayandırılır. Fayl onsuz da yıxılıb; qalan fayllar nəticə verir.
   Node 22 bunu özü edir: orada dayandırılacaq proses tapılmır. */
const HEDD = +(process.execArgv.find(a => /^--test-timeout=\d+$/.test(a))?.split('=')[1] ?? 0);
function burax() { let son = Date.now(), ilisen = null, t = null;
  const yoxla = () => { if (!ilisen || Date.now() - son < HEDD + 1500) return; const f = path.resolve(ilisen); ilisen = null;
    try { for (const h of process._getActiveHandles?.() ?? []) if (h && typeof h.kill === 'function' && Array.isArray(h.spawnargs) && h.spawnargs.some(a => typeof a === 'string' && path.resolve(a) === f)) h.kill('SIGKILL'); } catch { /* daxili siyahı yoxdursa, heç nə etmirik */ } };
  return e => { son = Date.now(); if (!HEDD) return; const d = e.data, x = d?.details?.error;
    if (e.type === 'test:fail' && d?.file && (x?.failureType === 'testTimeoutFailure' || /^test timed out after \d+ms/.test(String(x?.cause?.message ?? x?.message ?? '')))) { ilisen = d.file; if (!t) { t = setInterval(yoxla, 500); t.unref?.(); } } }; }
/* Tək proses (--test-isolation=none): fayl sərhədi yoxdur və hər nəticənin öz faylı düzdür. Testsiz faylın süni sətri (adı = fayl) orada əvvəlki faylın sınaqlarını
   öz nişanına çəkirdi (Node 24+): tək prosesdə hər nəticədən sonra ONUN ÖZ faylının nişanı qoyulur. Süni sətir faylsız gəlirsə (Node 22), fayl addan götürülür */
const TEK = [...process.execArgv, ...String(process.env.NODE_OPTIONS ?? '').split(/\s+/)].some(a => /^--(?:experimental-)?test-isolation=none$/.test(a));
const ARG = new Set(process.argv.slice(1).map(a => path.resolve(String(a))));
export default async function* (s) {
  // testsiz və ya yüklənəndə çökən faylda «complete» faylın öz pass / fail sətrindən ƏVVƏL gəlir: onda nişan yalnız pass / fail-dən sonra qoyulur, yoxsa nəticə növbəti fayla yazılır
  const gor = burax(), q = [], dolu = new Set(), bax = (async function* () { for await (const e of s) { gor(e); const { type, data } = e, oz = data?.file && !data.nesting && data.name !== undefined && path.resolve(data.name) === path.resolve(data.file);
    if (TEK) { const f = data?.file ?? (!data?.nesting && typeof data?.name === 'string' && ARG.has(path.resolve(data.name)) ? path.resolve(data.name) : undefined);
      yield f && !data.file ? { ...e, data: { ...data, file: f } } : e; if (f && (type === 'test:pass' || type === 'test:fail')) q.push(JSON.stringify({ giris: f }) + '\n'); continue; }
    yield e; // nişan bu hadisənin sətri yazılandan sonra növbəyə düşür
    if (!data?.file) continue; if (!oz && (type === 'test:pass' || type === 'test:fail')) dolu.add(data.file);
    if (type === 'test:summary' || (oz && (type === 'test:pass' || type === 'test:fail' || (type === 'test:complete' && dolu.has(data.file))))) q.push(JSON.stringify({ giris: data.file }) + '\n'); } })();
  for await (const l of muxbir(bax)) { while (q.length) yield q.shift(); yield l; }
}
