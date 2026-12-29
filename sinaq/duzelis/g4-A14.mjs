// g4-A14: nöqtəli ad (note.added) fayl sayılmır — gizli ad kimi axtarılır
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const N = path.resolve(import.meta.dirname, '../..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), P = path.join(D, 'p'); let ok = 0, sehv = 0; const de = (x, ad, m = '') => { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(m).slice(0, 600)}`); } };
const yazF = (f, s) => { fs.mkdirSync(path.dirname(path.join(P, f)), { recursive: true }); fs.writeFileSync(path.join(P, f), s); };
const tor = (x, { cwd = P, env = {}, alet = N, node = process.execPath } = {}) => { const r = spawnSync(node, [path.join(alet, 'tor.mjs'), ...x], { cwd, encoding: 'utf8', timeout: 40_000, env: { ...process.env, TOR_EV: path.join(D, 'ev'), TOR_DIL: 'az', ...env } }); return { k: r.status, out: r.stdout ?? '', err: r.stderr ?? '', m: (r.stdout ?? '') + (r.stderr ?? '') }; };
try {
  fs.mkdirSync(P);
  yazF('src/bus.js', "export const bus = { on(a, f) {}, emit(a, x) {} };\n");
  yazF('src/notes.js', "import { bus } from './bus.js';\nexport function addNote(t) { bus.emit('note.added', { t }); }\n");
  yazF('src/stats.js', "import { bus } from './bus.js';\nexport function watchNotes() { bus.on('note.added', e => e.t); }\n");
  yazF('dil/en.json', '{"note.added": "Saved"}\n'); // eyni ad tərcümə açarı da olanda ortaq ad sayılmır — söz axtarışına düşürdü
  de(tor(['qos', '.']).k === 0, 'qos');
  let r = tor(['sual', 'note.added']); de(r.k === 0 && /src\/notes\.js/.test(r.m) && /src\/stats\.js/.test(r.m) && !/fayl yoxdur/.test(r.m), 'note.added: göndərən və dinləyən', r.m);
  r = tor(['sual', 'note.nothing']); de(r.k === 0 && !/fayl yoxdur/.test(r.m), 'tapılmayan nöqtəli ad fayl sayılmır', r.m);
  for (const f of ['src/yoxdur.ts', 'yoxdur.js']) { r = tor(['sual', f]); de(r.k === 3 && /fayl yoxdur/.test(r.m), 'olmayan fayl: ' + f, r.m); }
} finally { fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
