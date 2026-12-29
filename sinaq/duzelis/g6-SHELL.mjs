// g6-SHELL: sınaq faylının adı qabıq sətrinə hörülmür — proqrama hərfi çatır, heç nə icra olunmur
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')); let ok = 0, sehv = 0; process.env.TOR_EV = path.join(D, 'ev'); process.env.TOR_DIL = 'az';
const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${typeof m === 'string' ? m : JSON.stringify(m)}`); } };
const y = (kok, f, s) => { fs.mkdirSync(path.dirname(path.join(kok, f)), { recursive: true }); fs.writeFileSync(path.join(kok, f), s); };
try {
  const { tap, yolYaz, dirnaq = x => x } = await import('../../lib/yol.mjs'), ADLAR = ['x$(touch PWNED).test.js', 'users.$id.test.js', "o'r `id` & b.test.js"];
  // quraşdırılmış proqram (bin) və yalnız PATH-dakı proqram (.bin) — hər ikisində
  for (const [ad, bin] of [['qurasdirilmis', true], ['path', false]]) { if (!bin && process.platform === 'win32') continue;
    const kok = path.join(D, ad), qeyd = "require('fs').appendFileSync('argv.log', JSON.stringify(process.argv.slice(2)) + '\\n');\n";
    y(kok, 'package.json', '{"scripts":{"test":"mocha"}}'); for (const f of ADLAR) y(kok, 'test/' + f, "it('b', () => {});\n");
    if (bin) { y(kok, 'node_modules/mocha/package.json', '{"name":"mocha","bin":"b.js"}'); y(kok, 'node_modules/mocha/b.js', qeyd); }
    else { y(kok, 'node_modules/.bin/mocha', '#!/usr/bin/env node\n' + qeyd); fs.chmodSync(path.join(kok, 'node_modules/.bin/mocha'), 0o755); }
    await yolYaz({ kok, isler: tap(kok), vaxt: 20_000 });
    const L = fs.existsSync(path.join(kok, 'argv.log')) ? fs.readFileSync(path.join(kok, 'argv.log'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).at(-1)) : [];
    for (const f of ADLAR) de(L.includes('test/' + f), ad + ': ad hərfi çatır: ' + f, L);
    de(!fs.existsSync(path.join(kok, 'PWNED')), ad + ': addakı əmr işləmir'); }
  if (process.platform !== 'win32') for (const s of ['a b', '$(echo X)', '`echo X`', "a'b", 'a\\b', '', '%PATH%']) { const r = spawnSync('sh', ['-c', 'printf %s ' + dirnaq(s)], { encoding: 'utf8' }); de(r.stdout === s, 'sh dırnağı: ' + JSON.stringify(s), r.stdout); }
  de(dirnaq('a b', true) === '"a b"' && dirnaq('a%PATH%', true) === '^"a^%PATH^%^"', 'cmd.exe dırnağı', [dirnaq('a b', true), dirnaq('a%PATH%', true)]);
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 5 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
