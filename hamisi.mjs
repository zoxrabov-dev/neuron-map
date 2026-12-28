// İmtahan layihələri bir əmrlə: paketin indiki kodu onların üstündə necə işləyir. Paket (neuron-map) yan qovluqda olmalıdır.
//   node hamisi.mjs        (kompüter məşğuldursa: TOR_ISCI=1)
import path from 'node:path'; import fs from 'node:fs'; import { spawn } from 'node:child_process';
const I = import.meta.dirname, T = path.join(I, '..', 'neuron-map'), n = process.execPath, py = process.platform === 'win32' ? 'python' : 'python3', t = f => path.join(T, 'sinaq', f);
const itki = (m, sutun, hedd) => [...m.matchAll(sutun)].every(x => +x[1] <= hedd);
const L = [
  ['JavaScript oxuyucusu ↔ Node-un öz ayrıştırıcısı', [n, '--expose-internals', t('js/acorn-tutusdur.mjs'), 'kor'], m => itki(m, /itdi \d+ ([\d.]+)%/g, 0.6)],
  ['TypeScript oxuyucusu ↔ tipləri Node-un çıxardığı kod', [n, '--no-warnings', t('js/ts-tutusdur.mjs'), 'kor/bot', 'kor2/otel', 'kor3/bilet'], m => [...m.matchAll(/itən (\d+)/g)].length >= 9 && itki(m, /itən (\d+)/g, 0)],
  ...['kor', 'kor2', 'kor3'].flatMap(q => fs.readdirSync(path.join(I, q)).filter(d => fs.existsSync(path.join(I, q, d, '.heqiqet/yollar.json')) || fs.existsSync(path.join(I, q, d, 'cavab.json'))).map(d => [`imtahan layihəsi: ${d}`, [n, 'olcu/son.mjs', d, `--qovluq=${q}`], m => +(m.match(/düşən iş[^\n]*?(\d+)%/)?.[1] ?? 0) >= 90 && !/yalan [1-9]/.test(m)])) ];
const isle = ([ad, [e, ...a], ok]) => new Promise(r => { const t = performance.now(), p = spawn(e, a, { cwd: I, windowsHide: true }); let m = ''; p.stdout.on('data', d => m += d); p.stderr.on('data', d => m += d); const s = setTimeout(() => p.kill(), 150_000); p.on('error', x => { m += x.message; }); p.on('close', k => { clearTimeout(s); const y = k === 0 && ok(m, k); console.log(`${y ? '+' : '✖'} ${ad} — ${((performance.now() - t) / 1000).toFixed(1)} s`); if (!y) console.log('    ' + m.trim().split('\n').slice(-8).join('\n    ')); r(y); }); });
const Q = [...L], R = []; await Promise.all(Array.from({ length: +(process.env.TOR_ISCI ?? 4) || 4 }, async () => { while (Q.length) R.push(await isle(Q.shift())); })); const d = R.filter(Boolean).length; console.log(`${d} / ${R.length} yoxlama keçdi`); process.exitCode = d === R.length ? 0 : 1;
