// 1.5.1 düzəlişlərinin reqressiya yoxlamaları: bu qovluqdakı hər fayl ayrıca proses kimi işləyir, hamısı 0 kodu ilə bitməlidir.
// node sinaq/duzelis/_hamisi.mjs [ad hissəsi]   — məsələn: node sinaq/duzelis/_hamisi.mjs g4-
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
const D = import.meta.dirname, N = path.resolve(D, '../..'), suz = process.argv[2] ?? '';
const F = fs.readdirSync(D).filter(f => f.endsWith('.mjs') && !f.startsWith('_') && f.includes(suz)).sort();
const isle = f => new Promise(bitdi => { const p = spawn(process.execPath, [path.join('sinaq', 'duzelis', f)], { cwd: N, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, TOR_DIL: 'az' } }); let m = '', kesildi = false;
  p.stdout.setEncoding('utf8').on('data', d => { m += d; }); p.stderr.setEncoding('utf8').on('data', d => { m += d; }); const saat = setTimeout(() => { kesildi = true; p.kill(); }, 600_000);
  p.on('error', e => { m += '\n' + e.message; kesildi = true; });
  p.on('close', (kod, siqnal) => {
    clearTimeout(saat);
    const bos = /(?:^|\n)\s*0\s*\/\s*0\s+düz\s*$/u.test(m);
    const buraxilan = m.split(/\r?\n/).filter(l => /^\s*(?:pytest yoxdur,|venv yaranmadı,|keçid yaradılmadı,)\s*yoxlanmadı|^\s*BURAXILDI/u.test(l));
    if (bos && !buraxilan.length) buraxilan.push('0 / 0');
    const ok = !kesildi && kod === 0 && !siqnal && !buraxilan.length;
    if (buraxilan.length) console.log('BURAXILDI ' + f + ' — ' + buraxilan.map(x => x.trim()).join(', '));
    const say = m.trim().split(/\r?\n/).at(-1)?.match(/(\d+)\s*\/\s*(\d+)\s+düz$/u);
    console.log('DƏST ' + f + ' — ' + (ok ? '+' : '✖') + (say ? ' ' + say[1] + '/' + say[2] : ''));
    bitdi({ f, ok, m: kesildi ? m + '\nVaxt bitdi.' : m });
  });
});
const R = []; let i = 0; await Promise.all(Array.from({ length: Math.min(2, F.length) }, async () => { while (i < F.length) R.push(await isle(F[i++])); }));
for (const r of R.filter(r => !r.ok).sort((a, b) => (a.f < b.f ? -1 : 1))) console.log(`✖ ${r.f}\n    ${r.m.trim().split('\n').slice(-8).join('\n    ')}`);
console.log(`${R.filter(r => r.ok).length} / ${R.length} düz`); process.exitCode = R.length && R.every(r => r.ok) ? 0 : 1;
