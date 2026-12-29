// g11-R4: uyğunlaşma verilən vaxtı aşmır, yarımçıq qalanda bunu deyir və qoşulanda qısa vaxt götürür
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
let ok = 0, sehv = 0; const de = (c, ad, x = '') => { c ? ok++ : sehv++; console.log(`  ${c ? '+' : '✖'} ${ad}${c ? '' : ' — ' + String(x).slice(-600)}`); };
const kok = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), T = path.resolve(import.meta.dirname, '../../tor.mjs'), p = path.join(kok, 'p'), env = { ...process.env, TOR_EV: path.join(kok, '.ev'), TOR_DIL: 'az', TOR_ACIQ: '1' }; Object.assign(process.env, env);
const git = (...a) => { const r = spawnSync('git', ['-c', 'user.name=s', '-c', 'user.email=s@s', '-c', 'commit.gpgsign=false', ...a], { cwd: p, encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); }, tor = (...a) => { const r = spawnSync(process.execPath, [T, ...a], { cwd: p, env, encoding: 'utf8', timeout: 90_000 }); return { k: r.status, m: r.stdout + r.stderr }; };
try {
  const N = 12, H = Array(N).fill(1), yaz = i => fs.writeFileSync(path.join(p, `m${i}.mjs`), `export function a${i}(x) {\n  return x + ${H[i]};\n}\nexport function b${i}(x) {\n  return a${i}(x) * ${H[i]};\n}\n`);
  fs.mkdirSync(p); for (let i = 0; i < N; i++) yaz(i); git('init', '-q'); git('add', '-A'); git('commit', '-qm', 'ilk');
  for (let c = 0; c < 48; c++) { for (const i of [c % 6, c % 6 + 6]) { H[i]++; yaz(i); } git('commit', '-qam', 'is ' + c); }
  const q = tor('qos', '.'); const M0 = JSON.parse(fs.readFileSync(path.join(p, '.tor/5-yaddas/ozu.json'), 'utf8')); de(q.k === 0 && M0.sure === 10_000, 'qoşulanda qısa vaxt götürülür', JSON.stringify(M0.sure) + q.m);
  const a = tor('uygun', '--sure=0.001'); de(a.k === 0 && /yarımçıq/.test(a.m) && /«tor uygun»/.test(a.m), 'vaxt çatmayanda «tor uygun» ilə tamamlamaq təklif olunur', a.m);
  const en = tor('uygun', '--time=0.001', '--lang=en'); de(/tor adapt/.test(en.m) && !/[əğışçöü]/i.test(en.m), 'ingiliscə də', en.m);
  // süni saat: hər baxışda 300 ms keçir — hansı döngə vaxta baxmırsa, iş bitmiş kimi görünür
  const { yukle } = await import('../../lib/layihe.mjs'), { uygunlas, vaxtidir } = await import('../../lib/uygun.mjs'); const P = yukle(p); P.tarixceQur(); const esl = Date.now;
  for (const sure of [4_000, 12_000, 30_000]) { let t = esl(), sonra = 0, son = Infinity; Date.now = () => { t += 300; if (t > son) sonra++; return t; }; let M; try { son = t + 300 + sure; M = uygunlas(p, P.S, { kes: P.kes, sure }).M; } finally { Date.now = esl; }
    de(M.yarimciq === true && sonra <= 4, `${sure} ms: vaxt bitəndə dayanır və yarımçıq yazılır`, JSON.stringify({ yarimciq: M.yarimciq, sonra, numune: M.numune }));
    if (sure === 30_000) de(!vaxtidir(P.S, M, 0, sure) && vaxtidir(P.S, M, 0, sure * 2), 'yarımçıq yalnız daha çox vaxtla təkrarlanır'); }
} catch (x) { de(false, 'sınaq işləmədi', x.stack); } finally { fs.rmSync(kok, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
