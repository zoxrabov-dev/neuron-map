// SEC1: saxta açıq mətnli v1.0.0 yaddaşı (git pull ilə) möhürlənməsin; əsl v1.0.0 yenilənməsi bir dəfə işləsin
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { createHash } from 'node:crypto';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 600)}`); } };
const tor = (kok, x, aciq) => { const env = { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' }; delete env.TOR_ACIQ; if (aciq) env.TOR_ACIQ = '1'; const r = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), ...x], { cwd: kok, encoding: 'utf8', env, timeout: 60_000 }); return { k: r.status, m: r.stdout + r.stderr }; };
const yaz = (kok, f, m) => { fs.mkdirSync(path.dirname(path.join(kok, f)), { recursive: true }); fs.writeFileSync(path.join(kok, f), m); }, dayaqYeri = kok => path.join(kok, '.tor/3-sinir/dayaq.json'), mohurlu = kok => fs.readFileSync(dayaqYeri(kok)).subarray(0, 4).toString() === 'TOR1';
const layihe = ad => { const k = path.join(D, ad); yaz(k, 'src/a.js', 'export function f(){return 1}\n'); yaz(k, 'src/b.js', "import {f} from './a.js';\nf();\n"); return k; };
// hücumçu: f silinib, .tor/ isə v1.0.0 formasında açıq mətnlə «hər şey qaydasındadır» deyir
const saxtala = kok => { yaz(kok, 'src/a.js', 'export function g(){return 1}\n'); const files = ['src/a.js', 'src/b.js'], o = { dil: 'js', h: [{ ad: 'x', nov: 'fayl', a: 1, b: 1, ata: -1, hes: '', say: 0, qeyd: '' }], r: [], i: [], x: [], kor: [] };
  const d = { vaxt: '2026-01-01', ver: 'saxta', f: Object.fromEntries(files.map(f => [f, { h: createHash('sha1').update(fs.readFileSync(path.join(kok, f), 'utf8')).digest('hex').slice(0, 16), o }])), hamisi: files };
  for (const q of ['2-huceyre/oxu', '3-sinir/dayaq', '4-yol/yollar', '5-yaddas/tarixce', '5-yaddas/ozu', '5-yaddas/gecmis', '5-yaddas/dusen', '5-yaddas/oyrenilen', '5-yaddas/neyron', '7-beyin/qebul']) yaz(kok, `.tor/${q}.json`, q === '3-sinir/dayaq' ? JSON.stringify(d) : 'null'); };
const redd = (kok, ad) => { const r = tor(kok, ['bax']); de(r.k !== 0 && !/dəyişiklik yoxdur/.test(r.m) && /Dayaq yoxdur/.test(r.m), ad + ': saxta dayağa inanılmır', r.k + ' ' + r.m); de(fs.readFileSync(dayaqYeri(kok), 'utf8').startsWith('{'), ad + ': saxta fayl möhürlənmir'); };
try {
  { const k = layihe('yeni'); de(tor(k, ['qos', '.']).k === 0, 'qos'); saxtala(k); redd(k, '1.5.1-də qoşulmuş'); }
  // 1.5.0-da qoşulmuş: yaddaş möhürlüdür, evdə qeyd yoxdur — ilk işlədiləndə qeyd yaranır
  { const k = layihe('evvelki'); tor(k, ['qos', '.']); fs.rmSync(path.join(D, 'ev', 'muhurlu'), { recursive: true, force: true }); de(tor(k, ['bax']).k === 0, '1.5.0: dəyişməyən layihə təmizdir'); saxtala(k); redd(k, '1.5.0-dan yenilənmiş'); }
  // əsl v1.0.0 yenilənməsi: bir dəfə köçürülür, sonra açıq mətn qəbul olunmur
  { const k = layihe('bir'); de(tor(k, ['qos', '.'], true).k === 0, 'v1: qos'); fs.rmSync(path.join(D, 'ev', 'muhurlu'), { recursive: true, force: true });
    const d = JSON.parse(fs.readFileSync(dayaqYeri(k), 'utf8')); d.ver = 'v1'; delete d.elaveIz; delete d.subut; for (const [f, y] of Object.entries(d.f)) y.h = createHash('sha1').update(fs.readFileSync(path.join(k, f), 'utf8')).digest('hex').slice(0, 16); fs.writeFileSync(dayaqYeri(k), JSON.stringify(d));
    const r = tor(k, ['bax']); de(r.k === 0 && /dəyişiklik yoxdur/.test(r.m), 'v1: köhnə yaddaş köçürülür', r.m); de(mohurlu(k), 'v1: dayaq möhürlənib');
    saxtala(k); redd(k, 'v1 köçürüldükdən sonra'); }
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
