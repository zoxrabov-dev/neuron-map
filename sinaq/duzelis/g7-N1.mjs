// g7-N1: öyrənilən çəkilər ən yeni (seçimə düşməyən) yazılarda hazır çəkilərdən yaxşı deyilsə, işə düşmür
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
let ok = 0, sehv = 0; const de = (c, ad, x = '') => { c ? ok++ : sehv++; console.log(`  ${c ? '+' : '✖'} ${ad}${c ? '' : ' — ' + String(x).slice(-600)}`); };
const kok = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), T = path.resolve(import.meta.dirname, '../../tor.mjs'), env = { ...process.env, TOR_EV: path.join(kok, '.ev'), TOR_DIL: 'az', TOR_ACIQ: '1' }, p = path.join(kok, 'p');
const git = (...a) => { const r = spawnSync('git', ['-c', 'user.name=s', '-c', 'user.email=s@s', '-c', 'core.autocrlf=false', '-c', 'commit.gpgsign=false', ...a], { cwd: p, encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); }, tor = (...a) => { const r = spawnSync(process.execPath, [T, ...a], { cwd: p, env, encoding: 'utf8', timeout: 120_000 }); return { k: r.status, m: r.stdout + r.stderr }; };
try {
  const N = 24, H = Array(N).fill(1), G = Array(N).fill(1), yaz = i => { fs.mkdirSync(path.join(p, 'src/q' + i % 4), { recursive: true }); fs.writeFileSync(path.join(p, `src/q${i % 4}/m${i}.mjs`), `import { yuvarla } from '../ortaq.mjs';\nexport function qur${i}(giris) {\n  const ic = x => {\n    return x * ${H[i]};\n  };\n  function addim${i}(a, b) {\n    const cem = a + b + ${H[i]};\n    if (cem > 10) return ic(cem);\n    return yuvarla(ic(a) - b);\n  }\n  return addim${i}(giris, 2);\n}\n\nexport function basqa${i}(z) {\n  return [z, z + 1, z + 2].filter(t => t > ${G[i]}).map(t => t * 2);\n}\n`); };
  for (let i = 0; i < N; i++) yaz(i); fs.writeFileSync(path.join(p, 'src/ortaq.mjs'), Array.from({ length: N }, (_, i) => `import { qur${i} } from './q${i % 4}/m${i}.mjs';\n`).join('') + `export function yuvarla(x) {\n  return hamisi[0] ? Math.round(x) : x;\n}\nexport const hamisi = [${Array.from({ length: N }, (_, i) => 'qur' + i)}];\nexport function islet(x) {\n  return [${Array.from({ length: N }, (_, i) => `qur${i}(x)`)}];\n}\n`); fs.writeFileSync(path.join(p, 'package.json'), '{"type":"module"}'); git('init', '-q'); git('add', '-A'); git('commit', '-qm', 'ilk');
  const cut = (i, j, ad) => { H[i]++; H[j]++; yaz(i); yaz(j); git('commit', '-qam', ad); };
  // köhnə yazılar: i ↔ i + 12; ən yeni altı yazı isə keçmişdə heç dəyişməmiş, bir-birinə bağlı olmayan yerlərdir
  for (let c = 0; c < 48; c++) cut(c % 12, c % 12 + 12, 'is ' + c); for (let c = 0; c < 6; c++) { for (const i of [c, c + 6, c + 12, c + 18]) { G[i]++; yaz(i); } git('commit', '-qam', 'yeni ' + c); }
  const q = tor('qos', '.'); const a = tor('uygun'); const M = JSON.parse(fs.readFileSync(path.join(p, '.tor/5-yaddas/ozu.json'), 'utf8')), s = M.imtahan?.sonra, e = M.imtahan?.evvel;
  de(q.k === 0 && a.k === 0 && !!M.imtahan, 'özünü yoxlama nəticə verir', q.m + a.m);
  de(!M.isleyir || s[2] > e[2] || s[3] > e[3], 'ən yeni yazılarda yaxşı deyilsə, öyrənilən işə düşmür', JSON.stringify({ isleyir: M.isleyir, e, s }));
  de(!M.isleyir && !M.yer && /hazır çəkilərdən yaxşı çıxmadı/.test(M.sebeb) && /öyrəndiyi işlədilmir/.test(a.m), 'səbəb yazılır və çəkilər saxlanmır', `${M.sebeb} | ${a.m}`);
  const { redSebebi } = await import('../../lib/uygun.mjs'), L = (n, s) => Array.from({ length: 20 }, (_, i) => ({ b: 0, s: i < n ? s : 500 }));
  de(redSebebi?.(L(10, 1), L(12, 1)) && redSebebi(L(12, 1), L(12, 1)) && !redSebebi(L(14, 1), L(12, 1)), 'pis və ya eyni nəticə rədd, yaxşı nəticə qəbul edilir');
  de(redSebebi?.([{ s: 1 }], [{ s: 90 }]) === 'yoxlama üçün birgə dəyişən yer azdır', 'az hədəflə qərar verilmir');
} catch (x) { de(false, 'sınaq işləmədi', x.stack); } finally { fs.rmSync(kok, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
