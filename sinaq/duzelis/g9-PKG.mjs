// Paket «npm install -g» ilə «tor» və «neuron-map» əmri verməlidir; versiya hər yerdə eyni olmalıdır
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '../..')), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`✖ ${ad} ${m}`); } };
const oxu = q => JSON.parse(fs.readFileSync(path.join(N, q), 'utf8'));
try {
  const p = oxu('package.json');
  for (const a of ['tor', 'neuron-map']) de(p.bin?.[a] === 'tor.mjs', `bin: ${a}`, JSON.stringify(p.bin));
  de(p.private === true, 'private qalır');
  de(fs.readFileSync(path.join(N, 'tor.mjs'), 'utf8').startsWith('#!/usr/bin/env node\n'), 'tor.mjs shebang ilə başlayır (CR-siz)');
  const g = spawnSync('git', ['ls-files', '-s', 'tor.mjs'], { cwd: N, encoding: 'utf8' });
  if (fs.existsSync(path.join(N, '.git'))) de(g.stdout.startsWith('100755 '), 'tor.mjs git-də icra olunandır', g.stdout);
  // npm-in qoyduğu keçid kimi: başqa qovluqdakı simvolik keçiddən işə düşür (Windows-da npm keçid yox, .cmd yazır)
  if (process.platform !== 'win32') {
    const k = path.join(D, 'tor'); fs.symlinkSync(path.join(N, 'tor.mjs'), k);
    const r = spawnSync(k, ['help'], { cwd: D, encoding: 'utf8', timeout: 30_000, env: { ...process.env, PATH: path.dirname(process.execPath) + path.delimiter + process.env.PATH, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az' } });
    de(r.status === 0 && /qos/.test(r.stdout), 'keçiddən işə düşür', `${r.status} ${r.stderr ?? r.error}`);
  }
  // versiya: olduğu hər yerdə package.json ilə eyni
  const m = oxu('.claude-plugin/marketplace.json');
  for (const [ad, v] of [['plugin.json', oxu('.claude-plugin/plugin.json').version], ['marketplace.json', m.version], ['marketplace.json metadata', m.metadata?.version], ...m.plugins.map(x => [`marketplace.json ${x.name}`, x.version])])
    if (v !== undefined || ad === 'plugin.json') de(v === p.version, `versiya: ${ad}`, `${v} ≠ ${p.version}`);
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
