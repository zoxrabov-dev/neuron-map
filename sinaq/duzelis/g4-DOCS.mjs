// g4-DOCS: daxili kömək hər açarı və çıxış kodlarını üç dildə deyir
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { ACARLAR } from '../../lib/dil.mjs';
const N = path.resolve(import.meta.dirname, '..', '..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')); let ok = 0, sehv = 0;
const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 600)}`); } };
try {
  for (const [d, basliq] of [['az', 'ÇIXIŞ KODLARI'], ['en', 'EXIT CODES'], ['ru', 'КОДЫ ВЫХОДА']]) {
    const m = spawnSync(process.execPath, [path.join(N, 'tor.mjs'), 'help', `--lang=${d}`], { cwd: D, encoding: 'utf8', timeout: 30000, env: { ...process.env, TOR_EV: path.join(D, 'ev') } }).stdout;
    for (const a of [...Object.keys(ACARLAR), 'json', 'help', 'version']) de(new RegExp(`^  .*--${a}(?![a-z-])`, 'm').test(m), `${d}: --${a}`, m);
    const k = m.split(basliq)[1] ?? ''; for (const n of [0, 1, 2, 3]) de(new RegExp(`^  ${n}  \\S`, 'm').test(k), `${d}: çıxış kodu ${n}`, m);
  }
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
