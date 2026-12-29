// .tor/ yaddaşı bu kompüterin açarı ilə şifrələnir: qovluq kənara düşsə, içi oxunmur; açar başqadırsa, tor yenidən oxuyur və yıxılmır.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-sifre-')), kok = path.join(D, 'l'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 500)}`); } };
const tor = (ev, ...x) => { const env = { ...process.env, TOR_EV: path.join(D, ev), TOR_DIL: 'az' }; delete env.TOR_ACIQ; const r = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), ...x], { cwd: kok, encoding: 'utf8', env }); return { k: r.status, m: r.stdout + r.stderr }; };
const hami = d => fs.readdirSync(d, { withFileTypes: true, recursive: true }).filter(e => e.isFile()).map(e => path.join(e.parentPath, e.name));
try {
  fs.cpSync(path.join(N, 'numune'), kok, { recursive: true }); fs.writeFileSync(path.join(kok, 'src/giris.js'), "// adi sözdən ibarət parol, süzgəc onu tanımır\nexport const salam = 'mavi qayiq dagda';\nexport const yoxla = x => x === salam;\n");
  de(tor('ev', 'qos', '.', '--tam').k === 0, 'qos'); fs.appendFileSync(path.join(kok, 'src/siyahi.js'), '\n// x\n'); tor('ev', 'oyren', 'qeyd', '--deyisen=src/siyahi.js#createSiyahi', '--pozulan=src/vereq.js#vereqYaz');
  const aciq = hami(path.join(kok, '.tor')).filter(f => !/XERITE\.md|ayar\.json|qaydalar\.json|\.gitignore|yerli$/.test(f)); de(aciq.length >= 5, 'yaddaş faylları var', aciq); for (const f of aciq) { const b = fs.readFileSync(f), t = b.toString('latin1'); de(b.length < 3 || (/^(TOR1|VE9SM)/.test(t) && !t.includes('siyahi') && !t.includes('mavi')), 'şifrəli: ' + path.basename(f), t.slice(0, 80)); }
  de(!hami(path.join(kok, '.tor')).some(f => fs.readFileSync(f, 'latin1').includes('mavi qayiq')), 'tanınmayan parol .tor/-da açıq görünmür');
  const a = tor('ev', 'sual', 'src/siyahi.js#createSiyahi').m; de(/KEÇMİŞDƏ BURADA SINIB: .*qeyd/.test(a), 'öz açarı ilə oxunur', a);
  const b = tor('basqa', 'sual', 'src/siyahi.js#createSiyahi'); de(b.k === 0 && /DƏYƏR: \d+ yer/.test(b.m) && !/qeyd/.test(b.m), 'başqa açarla: kod yenidən oxunur, yaddaş oxunmur', b.m); const o = path.join(kok, '.tor/3-sinir/dayaq.json'), x = fs.readFileSync(o); x[x.length - 3] ^= 1; fs.writeFileSync(o, x); const c = tor('ev', 'bax'); de(c.k === 1 && /Dayaq yoxdur/.test(c.m), 'dəyişdirilmiş fayl qəbul olunmur', c.m);
  // xarab açar: tor təxmin oluna bilən açara keçmir, səbəbi deyir
  fs.mkdirSync(path.join(D, 'xarab')); fs.writeFileSync(path.join(D, 'xarab/acar'), 'qisa'); const xr = tor('xarab', 'qos', '.'); de(xr.k === 3 && /açar yazılmır və ya xarabdır/.test(xr.m) && !/ at /.test(xr.m) && fs.readFileSync(path.join(D, 'xarab/acar'), 'utf8') === 'qisa', 'xarab açar', xr.m);
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
