// g4-WORDS: sözlə tapılan hədəf təxmin kimi deyilir; sınağa kömək edən kod hədəf olmur; sınaq adı koddakı yaxşı uyğunluğu əvəz etmir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 900)}`); } };
const yazF = (f, s) => { fs.mkdirSync(path.dirname(path.join(P, f)), { recursive: true }); fs.writeFileSync(path.join(P, f), s); };
const tor = (...x) => { const r = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), ...x], { cwd: P, encoding: 'utf8', timeout: 60_000, env: { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' } }); return { k: r.status, m: r.stdout + r.stderr }; };
// tərcümədə «…» və "…" içindəki adlardan başqa Azərbaycan hərfi qalmır
const temiz = m => !/[əğışçöüƏĞİŞÇÖÜ]/.test(m.replace(/"[^"\n]*"|«[^»\n]*»|`[^`\n]*`/g, '').replace(/ ⟵ .*/g, ''));
try {
  fs.mkdirSync(P);
  yazF('package.json', '{"type":"module"}\n');
  yazF('integration/_support/listen.js', 'export function listenOnLoopback(app) { return app.listen(0); }\n');
  yazF('helpers/boot.js', 'export function bootDependencies(x) { return x; }\n');
  yazF('src/injector.js', 'export class Injector {\n  resolveDependencies(w) { return w.map(t => this.lookup(t)); }\n  resolveModule(m) { return m; }\n  lookup(t) { return t; }\n}\n');
  yazF('src/order.js', 'export function cancelOrder(id) { return id; }\nexport function shipOrder(id) { return id; }\n');
  yazF('test/a.test.js', "import test from 'node:test'; import { listenOnLoopback } from '../integration/_support/listen.js'; import { bootDependencies } from '../helpers/boot.js'; import { shipOrder } from '../src/order.js';\ntest('should resolve property-based dependencies', () => { listenOnLoopback({ listen: x => x }); bootDependencies(1); });\ntest('cancel order twice', () => { shipOrder(1); });\n");
  de(tor('qos', '.').k === 0, 'qos');
  let r = tor('sual', 'resolve dependencies'); de(/resolveDependencies/.test(r.m) && !/listenOnLoopback|bootDependencies/.test(r.m) && /təxmindir/.test(r.m), 'kod tapılır, köməkçi qovluqlar yox, təxmin deyilir', r.m);
  de(/Başqa namizədlər: «[^»]*»/.test(r.m), 'başqa namizədlər', r.m); de((r.m.match(/Başqa namizədlər:.*/)?.[0].match(/«/g) ?? []).length <= 5, 'ən çoxu 5', r.m);
  r = tor('sual', 'cancel order'); de(/→ [^\n]*cancelOrder/.test(r.m), 'sözü bölüşən sınaq adı koddakı tam uyğunluğu əvəz etmir', r.m);
  for (const d of ['en', 'ru']) { r = tor('sual', 'resolve dependencies', '--lang=' + d); de(temiz(r.m) && (d === 'en' ? /guess/ : /догадка/).test(r.m), d + ': tam çevrilib', r.m); }
  yazF('src/cancel.js', 'export function cancelJob(x) { return x; }\nexport function cancelTimer(x) { return x; }\nexport function cancelUpload(x) { return x; }\n'); yazF('src/list.js', 'export function renderList(x) { return x; }\n'); yazF('test/b.test.js', "import test from 'node:test'; import { renderList } from '../src/list.js';\ntest('subscription screen shows', () => { renderList(1); });\n");
  tor('qos', '.'); r = tor('sual', 'cancel subscription'); de(/cancel(Job|Timer|Upload)/.test(r.m.split('\n').find(l => l.includes('→')) ?? '') && !/sınağının adındadır/.test(r.m), 'bir sözü bölüşən sınaq adı koddakı uyğunluğu əvəz etmir', r.m);
  const j = JSON.parse(tor('sual', 'resolve dependencies', '--json').m); de(/təxmindir/.test(j.qeyd) && Array.isArray(j.namized), 'json: qeyd', JSON.stringify(j).slice(0, 300));
  r = tor('sual', 'integration/_support/listen.js#listenOnLoopback'); de(r.k === 0 && /listenOnLoopback/.test(r.m) && !/təxmin/.test(r.m), 'dəqiq ünvanla köməkçi fayl soruşulur', r.m);
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
