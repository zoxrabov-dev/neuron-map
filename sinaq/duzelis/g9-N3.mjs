// v1.0.0-da qoşulmuş layihə yenilənmədən sonra «hər fayl dəyişib» görünməməli, köhnə yaddaş da itməməlidir. v1 halı əllə qurulur: açıq mətn, 16 simvolluq sha1, elaveIz yox
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { createHash } from 'node:crypto';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), kok = path.join(D, 'l'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 600)}`); } };
const tor = (x, aciq) => { const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; delete env.TOR_ACIQ; if (aciq) env.TOR_ACIQ = '1'; const r = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), ...x], { cwd: kok, encoding: 'utf8', env, timeout: 60_000 }); return { k: r.status, m: r.stdout + r.stderr }; };
const f = q => path.join(kok, '.tor', q), oxu = q => JSON.parse(fs.readFileSync(f(q), 'utf8'));
try {
  fs.cpSync(path.join(N, 'numune'), kok, { recursive: true, filter: x => path.basename(x) !== '.tor' });
  de(tor(['qos', '.'], true).k === 0, 'qos'); tor(['qayda', 'qoru', 'src/siyahi.js', 'qorunsun'], true); tor(['oyren', 'kohne ders', '--deyisen=src/siyahi.js#createSiyahi', '--pozulan=src/vereq.js#vereqYaz'], true);
  const d = oxu('3-sinir/dayaq.json'); d.ver = 'v1'; delete d.elaveIz; delete d.subut; for (const [x, y] of Object.entries(d.f)) y.h = createHash('sha1').update(fs.readFileSync(path.join(kok, x), 'utf8')).digest('hex').slice(0, 16); fs.writeFileSync(f('3-sinir/dayaq.json'), JSON.stringify(d));
  const yad = path.join(D, 'yad'); fs.cpSync(kok, yad, { recursive: true });
  let r = tor(['bax']); de(r.k === 0 && /dəyişiklik yoxdur/.test(r.m), 'yenilənmədən sonra dəyişməyən layihə təmizdir', r.m);
  de(fs.readFileSync(f('3-sinir/dayaq.json')).subarray(0, 4).toString() === 'TOR1', 'köhnə dayaq möhürlənib');
  r = tor(['sual', 'src/siyahi.js#createSiyahi']); de(/kohne ders/.test(r.m), 'köhnə tarixçə itmir', r.m);
  fs.appendFileSync(path.join(kok, 'src/siyahi.js'), 'export const yeniSey = 1;\n'); r = tor(['bax']); de(r.k === 2 && /1 fayl/.test(r.m) && /qorunan yer/.test(r.m), 'əsl dəyişiklik yenə görünür', r.m);
  // başqa yerə köçürülmüş (yad) nüsxədə açıq yaddaş möhürlənmir və ona inanılmır
  const k = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), 'bax'], { cwd: yad, encoding: 'utf8', env: { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az', TOR_ACIQ: '' } }); de(k.status === 1 && /Dayaq yoxdur/.test(k.stderr) && fs.readFileSync(path.join(yad, '.tor/3-sinir/dayaq.json'), 'utf8').startsWith('{'), 'yad .tor keçirilmir', k.stdout + k.stderr);
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
