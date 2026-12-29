// g2-A11 / g2-ZERO: (1) vitest (tinypool / vitest) işçisi 'exit'-siz öldürülür — iz nəticə göndərilməzdən əvvəl yazılmalıdır;
// (2) bir hüceyrəsi belə tutulmayan sınaq faylı izli sayılmır: deyilir, seçilmiş yoxlama onu həmişə işlədir, hamısı keçibsə check --all qəbul edir.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')); let ok = 0, sehv = 0;
const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${typeof m === 'string' ? m : JSON.stringify(m)}`); } };
const env = { ...process.env, TOR_DIL: 'az', TOR_EV: path.join(D, 'ev') }; delete env.NODE_TEST_CONTEXT; process.env.TOR_EV = env.TOR_EV;
const qur = kok => (f, s) => { fs.mkdirSync(path.dirname(path.join(kok, f)), { recursive: true }); fs.writeFileSync(path.join(kok, f), s); };
try {
  const { yolYaz } = await import('../../lib/yol.mjs');
  { // saxta işçilər: nəticəni göndərən kimi öldürülür (forks) və ya terminate edilir (threads)
    const kok = path.join(D, 'isci'), y = qur(kok);
    // İşçilər require işlədir. TEMP yuxarıdan təsadüfi ESM ayarı almamalıdır.
    y('package.json', JSON.stringify({ private: true, type: 'commonjs' }));
    y('say.js', 'exports.topla = function topla(a, b) { return a + b; };\n');
    y('tinypool/entry/process.js', "const send = process.send.bind(process);\nprocess.on('message', () => { require('../../say.js').topla(1, 2); send({ __tinypool_worker_message__: true, source: 'port', taskId: 1, result: null, usedMemory: 1 }); setInterval(() => {}, 1000); });\n");
    y('forks.js', "const c = require('child_process').fork(require.resolve('./tinypool/entry/process.js'));\nc.on('message', () => c.kill('SIGKILL')); c.send('isle');\n");
    y('isci.js', "const { workerData } = require('worker_threads');\nworkerData.port.on('message', () => { require('./say.js').topla(1, 2); workerData.port.postMessage({ taskId: 1, result: null, usedMemory: 1 }); setInterval(() => {}, 1000); });\n");
    y('threads.js', "const { Worker, MessageChannel } = require('worker_threads');\nconst { port1, port2 } = new MessageChannel(), w = new Worker(require.resolve('./isci.js'), { workerData: { port: port2 }, transferList: [port2] });\nport1.on('message', () => w.terminate().then(() => port1.close())); port1.postMessage('isle');\n");
    for (const f of ['forks.js', 'threads.js']) { const r = await yolYaz({ kok, emrler: [['node', f]], vaxt: 20_000 }); de(r.yollar.some(x => x.h.some(h => h[0] === 'say.js' && h[2] === 'topla')), f + ': öldürülən işçinin yolu yazılır', r); }
  }
  { // saxta vitest: hesabat yazır, amma iz çalışmasında sayğac oxunmamış çıxır — işlər var, hüceyrə yoxdur
    const kok = path.join(D, 'bos'), y = qur(kok), tor = (...x) => { const r = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), ...x], { cwd: kok, encoding: 'utf8', env, timeout: 60_000 }); return { k: r.status, m: r.stdout + r.stderr }; };
    y('package.json', JSON.stringify({ type: 'module', scripts: { test: 'vitest run' } })); y('.gitignore', 'node_modules\n');
    y('src/say.js', 'export const topla = (a, b) => a + b;\n'); y('src/bol.js', 'export const bol = (a, b) => a / b;\n');
    for (const [f, m, c] of [['say', 'topla', 3], ['bol', 'bol', 0.5]]) y(`test/${f}.test.js`, `import { ${m} } from '../src/${f}.js';\ntest('${f} duz', () => { if (${m}(1, 2) !== ${c}) throw new Error('sehv'); });\n`);
    y('node_modules/vitest/package.json', JSON.stringify({ name: 'vitest', type: 'module', bin: 'v.mjs' }));
    y('node_modules/vitest/v.mjs', "import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';\nconst A = process.argv.slice(2), o = A.find(a => a.startsWith('--outputFile=')); if (A[0] === 'list') process.exit(1);\nconst R = []; for (const f of A.filter(a => a.endsWith('.test.js'))) { const p = path.resolve(f), L = []; globalThis.test = (ad, fn) => { try { fn(); L.push({ title: ad, status: 'passed' }); } catch (e) { L.push({ title: ad, status: 'failed', failureMessages: [e.message] }); process.exitCode = 1; } }; await import(pathToFileURL(p)); R.push({ name: p, status: 'passed', assertionResults: L }); }\nif (o) fs.writeFileSync(o.slice(13), JSON.stringify({ testResults: R })); else process.reallyExit(process.exitCode ?? 0);\n");
    for (const a of [['init', '-q'], ['add', '-A'], ['-c', 'user.email=a@b', '-c', 'user.name=a', 'commit', '-qm', 'i']]) spawnSync('git', a, { cwd: kok });
    let r = tor('connect', '.', '--full'); de(/İz natamamdır/.test(r.m) && /Yolu yazılmayan sınaq faylı: 2 /.test(r.m), 'qoşulma izsiz faylların sayını deyir', r.m);
    r = tor('check', '--all'); de(r.k === 0 && /2 sınaq faylının yolu yazılmadı/.test(r.m), 'hamısı keçib, iz yoxdur: qəbul edilir və deyilir', r.m);
    y('src/say.js', 'export const topla = (a, b) => a - b;\n'); r = tor('check'); de(r.k === 1 && /2 \/ 2 fayl|hamısı/.test(r.m) && /say duz/.test(r.m), 'izsiz fayllar seçilmiş yoxlamada həmişə işləyir', r.m);
  }
  const { secilen } = await import('../../lib/emr-yoxla.mjs');
  const S = { N: new Map() }, T = { js: ['a.test.js', 'b.test.js', 'c.test.js'], py: null }, R = { sinaqlar: [], deyenIs: [] };
  const F = secilen({ S, sec: { yollar: [{ fayl: 'a.test.js', h: ['x'] }, { fayl: 'b.test.js', h: [] }, { fayl: 'c.test.js', h: ['y'] }] } }, T, ['x.js'], R);
  de(F.size === 1 && F.has('b.test.js'), 'boş izli fayl seçimə daxildir', [...F]);
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 5 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
