// g4-CUT: qısaldılan siyahı ümumi sayı deyir, «--hamisi» heç nə kəsmir (g7-CUT ilə eyni)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 900)}`); } };
const yazF = (f, s) => { fs.mkdirSync(path.dirname(path.join(P, f)), { recursive: true }); fs.writeFileSync(path.join(P, f), s); };
const tor = (...x) => { const r = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), ...x], { cwd: P, encoding: 'utf8', timeout: 60_000, env: { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' } }); return { k: r.status, m: r.stdout + r.stderr }; };
// tərcümədə «…» və "…" içindəki adlardan başqa Azərbaycan hərfi qalmır
const temiz = m => !/[əğışçöüƏĞİŞÇÖÜ]/.test(m.replace(/"[^"\n]*"|«[^»\n]*»|`[^`\n]*`/g, '').replace(/ ⟵ .*/g, ''));
try {
  fs.mkdirSync(P);
  yazF('src/core.js', 'export function core(x) { return x + 1; }\n');
  for (let i = 1; i <= 150; i++) yazF(`src/u${i}.js`, `import { core } from './core.js';\nexport function user${i}(a) { return core(a) * 2; }\n`);
  de(tor('qos', '.').k === 0, 'qos');
  const json = (...x) => JSON.parse(tor(...x, '--json').m), say = j => j.yerler.length;
  const a = json('sual', 'src/core.js#core'), b = json('sual', 'src/core.js#core', '--hamisi');
  de(a.cemi >= 150 && say(a) < a.cemi, 'json: kəsilən siyahının ümumi sayı', `${say(a)} / ${a.cemi}`); de(say(b) === b.cemi && b.cemi === a.cemi, 'json --hamisi: kəsilmir', `${say(b)} / ${b.cemi}`);
  let r = tor('sual', 'src/core.js#core'); de(new RegExp(`cəmi 1\\d\\d; siyahıda ən güclüləri, hamısı: --hamisi`).test(r.m), 'mətn: ümumi say və hamısını görməyin yolu', r.m);
  r = tor('sual', 'src/core.js#core', '--hamisi'); de(!/cəmi/.test(r.m) && /user150\b|u150\.js/.test(r.m) && +r.m.match(/DƏYƏR: (\d+) yer/)?.[1] >= 150, '--hamisi: hamısı yazılır', r.m.slice(0, 300));
  for (const d of ['en', 'ru']) { r = tor('sual', 'src/core.js#core', '--lang=' + d); de(/--all/.test(r.m) && temiz(r.m), d + ': tam çevrilib', r.m); }
  yazF('src/core.js', 'export function core(x) { return x + 2; }\n');
  const c = json('bax'), e = json('bax', '--hamisi'); de(say(c) < c.cemi && c.cemi >= 150, 'bax --json: ümumi say', `${say(c)} / ${c.cemi}`); de(say(e) === e.cemi && e.cemi === c.cemi, 'bax --json --hamisi', `${say(e)} / ${e.cemi}`);
  r = tor('bax'); de(/cəmi 1\d\d/.test(r.m), 'bax: ümumi say', r.m);
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
