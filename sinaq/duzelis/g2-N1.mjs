// g2-N1 / g2-JEST / g2-MOCHA: iz də, yoxlama da «test» skriptinin arqumentlərini və sınaq fayllarının eyni siyahısını işlədir; anlaşılmayan skript deyilir.
// Proqramlar saxtadır (internet lazım deyil): bayraqsız çağırılsa yıxılır, sınaq fayllarını yalnız özü bilir.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import * as C from '../../lib/cerceve.mjs';
const skriptAnla = C.skriptAnla ?? (() => undefined);
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')); let ok = 0, sehv = 0;
const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${typeof m === 'string' ? m : JSON.stringify(m)}`); } };
const env = { ...process.env, TOR_DIL: 'az', TOR_EV: path.join(D, 'ev') }; delete env.NODE_TEST_CONTEXT;
// --- skriptin oxunması ---
{ const a = skriptAnla('mocha', 'NODE_ENV=test c8 --reporter lcov mocha -r ./cfg/s.js --reporter dot --watch -t 5000 "unit/**/*.js" && eslint .');
  de(a && a.muhit.NODE_ENV === 'test' && a.arq.join(' ') === '-r ./cfg/s.js -t 5000' && a.pos[0].t === 'unit/**/*.js', 'mocha: mühit, --require, naxış', a);
  const j = skriptAnla('jest', 'cross-env CI=1 node --experimental-vm-modules node_modules/jest/bin/jest.js --config cfg/j.json --coverage -u --watchAll=false');
  de(j && j.node[0] === '--experimental-vm-modules' && j.arq.join(' ') === '--config cfg/j.json' && !j.pos.length, 'jest: --config qalır, örtük və snapshot yeniləmə atılır', j);
  const v = skriptAnla('vitest', 'tsc --noEmit && vitest run --config=v.mjs --coverage'); de(v && v.arq.join(' ') === '--config=v.mjs', 'vitest: run, --config', v);
  for (const [n, s] of [['jest', 'dotenv -e .env -- jest'], ['jest', 'react-scripts test --env=jsdom jest'], ['mocha', 'ts-mocha test/*.ts'], ['jest', 'jest $EXTRA'], ['jest', 'jest | tee log'], ['jest', 'cd web && jest'], ['mocha', 'mocha --bilinmeyen dəyər']])
    de(skriptAnla(n, s) === null, 'anlaşılmayan skript: ' + s); }
const saxta = nov => `const fs=require('fs'),path=require('path'),A=process.argv.slice(2),say=(x)=>{const i=A.indexOf(x);return i<0?null:A[i+1]};
if(say('${nov === 'jest' ? '--config' : '--require'}')!=='cfg/s'){console.error('bayraq itdi: '+A.join(' '));process.exit(2)}
${nov === 'jest' ? "if(A.includes('--listTests')){console.log(path.resolve('unit/a.js'));process.exit(0)}" : ''}
const o=A.map(a=>a.match(/^(?:--outputFile=|output=)(.*)/)).find(Boolean),F=(A.some(a=>/^unit\\//.test(a))?A.filter(a=>/^unit\\//.test(a)):['unit/a.js']).flatMap(f=>{
  // Windows cmd.exe naxışı özü açmır. Saxta Mocha da onu fayllara çevirməlidir.
  if(!f.includes('*'))return [f];
  const files=fs.globSync(f);
  if(!files.length)throw new Error('No test files found: '+f);
  return files;
}).map(f=>path.resolve(f)),R=[];
for(const p of F){const L=[];global.test=(ad,fn)=>{try{fn();L.push({title:ad,fullTitle:ad,file:p,err:{},status:'passed'})}catch(e){process.exitCode=1;L.push({title:ad,fullTitle:ad,file:p,err:{message:e.message},status:'failed',failureMessages:[e.message]})}};require(p);R.push({name:p,status:'passed',assertionResults:L})}
if(o)fs.writeFileSync(o[1],JSON.stringify(${nov === 'jest' ? '{testResults:R}' : '{tests:R.flatMap(x=>x.assertionResults),failures:[],pending:[]}'}));`;
try {
  for (const [nov, skript] of [['jest', 'jest --config cfg/s'], ['mocha', 'mocha --require cfg/s unit/*.js']]) {
    const kok = path.join(D, nov), y = (f, s) => { fs.mkdirSync(path.dirname(path.join(kok, f)), { recursive: true }); fs.writeFileSync(path.join(kok, f), s); };
    y('package.json', JSON.stringify({ scripts: { test: skript } })); y('.gitignore', 'node_modules\n'); y('cfg/s', '');
    y('src/say.js', 'exports.topla = function topla(a, b) { return a + b; };\n'); y('unit/a.js', "const { topla } = require('../src/say.js');\ntest('cem duzdur', () => { if (topla(1, 2) !== 3) throw new Error('sehv cem'); });\n");
    y(`node_modules/${nov}/package.json`, JSON.stringify({ name: nov, bin: { [nov]: './bin.cjs' } })); y(`node_modules/${nov}/bin.cjs`, saxta(nov));
    // «npm test» özü də işləyir (tam qəbul)
    y(`node_modules/.bin/${nov}.cmd`, `@node "%~dp0..\\${nov}\\bin.cjs" %*\r\n`); y(`node_modules/.bin/${nov}`, `#!/bin/sh\nexec node "$(dirname "$0")/../${nov}/bin.cjs" "$@"\n`); fs.chmodSync(path.join(kok, `node_modules/.bin/${nov}`), 0o755);
    for (const a of [['init', '-q'], ['add', '-A'], ['-c', 'user.email=a@b', '-c', 'user.name=a', 'commit', '-qm', 'i']]) spawnSync('git', a, { cwd: kok });
    const tor = (...x) => { const r = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), ...x], { cwd: kok, encoding: 'utf8', env, timeout: 60_000 }); return { k: r.status, m: r.stdout + r.stderr }; };
    let r = tor('connect', '.', '--full'); de(r.k === 0 && !/İz natamam|bayraq itdi/.test(r.m), nov + ': iz skriptin bayraqları ilə yazılır', r.m);
    r = tor('check', '--all'); de(r.k === 0 && /1 sınaq işlədi/.test(r.m), nov + ': check --all skriptin bayraqları və siyahısı ilə', r.m);
    y('src/say.js', 'exports.topla = function topla(a, b) { return a - b; };\n'); r = tor('check'); de(r.k === 1 && /cem duzdur/.test(r.m), nov + ': xüsusi qovluqdakı sınaq qırığı tutur', r.m);
    y('package.json', JSON.stringify({ scripts: { test: 'dotenv -- ' + skript } })); r = tor('check', '--all'); de(r.k === 3 && /skripti anlaşılmadı/.test(r.m) && !/✖/.test(r.m), nov + ': anlaşılmayan skript deyilir, ✖ və qəbul yoxdur', r.m);
  }
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 5 }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
