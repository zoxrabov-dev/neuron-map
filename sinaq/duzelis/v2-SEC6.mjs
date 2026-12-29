// SEC6: layihə faylı bir köməkçi ilə oxunur — adi fayl deyilsə və ya həqiqi yolu layihədən kənardadırsa, açılmır; ölçü həddi var
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), kok = path.join(D, 'l'), kenar = path.join(D, 'kenar'); process.env.TOR_EV = path.join(D, 'ev'); process.env.TOR_DIL = 'az'; delete process.env.TOR_ACIQ; let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 600)}`); } };
const yaz = (f, m) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, m); }, ic = f => path.join(kok, f), kec = (hedef, f) => { fs.mkdirSync(path.dirname(ic(f)), { recursive: true }); fs.rmSync(ic(f), { force: true }); fs.symlinkSync(hedef, ic(f), 'file'); };
try {
  const { gez, istisnalar } = await import('../../lib/gez.mjs'), { oxuJson } = await import('../../lib/layihe.mjs'), Y = await import('../../lib/yerli.mjs');
  yaz(ic('src/a.js'), 'export const a = 1;\n'); yaz(path.join(kenar, 'gitignore'), 'src/\n'); yaz(path.join(kenar, 'ayar.json'), '{"oxunma":["src"]}'); yaz(path.join(kenar, 'q.json'), '{"qoruma":[{"yer":"src/a.js","soz":"kenar"}]}');
  Y.yerliYaz(kok); const nisan = fs.readFileSync(ic('.tor/5-yaddas/yerli'), 'utf8'); yaz(path.join(kenar, 'yerli'), nisan); de(Y.yerlidir(kok), 'adi nişan oxunur');
  let keciddir = true; try { kec(path.join(kenar, 'yerli'), '.tor/5-yaddas/yerli'); } catch (e) { keciddir = false; console.log('  keçid yaradılmadı, yoxlanmadı: ' + e.code); }
  if (keciddir) {
    de(!Y.yerlidir(kok), 'kənardakı nişan oxunmur');
    kec(path.join(kenar, 'gitignore'), '.gitignore'); de(gez(kok).fayllar.some(f => f.yol === 'src/a.js'), '.gitignore kənara aparırsa, oxunmur');
    kec(path.join(kenar, 'ayar.json'), '.tor/ayar.json'); de(!istisnalar(kok).length && !oxuJson(kok, 'ayar', {}).oxunma, 'ayar.json kənara aparırsa, oxunmur');
    kec(path.join(kenar, 'q.json'), '.tor/6-qayda/qaydalar.json'); de(!oxuJson(kok, 'qayda', {}).qoruma, 'qaydalar.json kənara aparırsa, oxunmur');
    // layihənin içinə aparan keçid adi fayl kimidir
    yaz(ic('ayar-esli.json'), '{"oxunma":["x"]}'); kec(ic('ayar-esli.json'), '.tor/ayar.json'); de(istisnalar(kok).join() === 'x', 'içəri aparan keçid oxunur');
    yaz(ic('boyuk.txt'), 'x'.repeat(100)); de(Y.icOxu(kok, 'boyuk.txt', 99) === null && Y.icOxu(kok, 'boyuk.txt', 100)?.length === 100, 'ölçü həddi'); de(Y.icOxu(kok, 'src', 100) === null && Y.icOxu(kok, '../kenar/q.json', 1000) === null, 'qovluq və kənar yol oxunmur');
    // cihaz faylı: ayrıca prosesdə, ilişsə və ya yaddaşı yesə, sınaq özü sağ qalsın
    if (fs.existsSync('/dev/zero')) { for (const f of ['.gitignore', '.tor/ayar.json', '.tor/6-qayda/qaydalar.json', '.tor/5-yaddas/yerli', '.tor/3-sinir/dayaq.json', 'package.json']) kec('/dev/zero', f);
      const r = spawnSync(process.execPath, ['--input-type=module', '-e', `const u = f => new URL(f, ${JSON.stringify(import.meta.url)}).href; const { gez } = await import(u('../../lib/gez.mjs')), { oxuJson } = await import(u('../../lib/layihe.mjs')), { yerlidir } = await import(u('../../lib/yerli.mjs')), k = ${JSON.stringify(kok)}; gez(k, { subut: true }); for (const q of ['ayar', 'qayda', 'dayaq']) oxuJson(k, q); yerlidir(k); console.log('salam');`], { encoding: 'utf8', timeout: 30_000 });
      de(r.status === 0 && /salam/.test(r.stdout), '/dev/zero keçidləri açılmır', r.status + ' ' + r.signal + ' ' + r.stderr.slice(-400)); }
  }
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
