// Hər dəyişikliyi esas-ın müvəqqəti nüsxəsinə qoyur, testləri işlədir, düşən halları cavab.json ilə tutuşdurur.
//   node yoxla.mjs            hamısı
//   node yoxla.mjs 03 17      seçilənlər
//   node yoxla.mjs --yaz      düşən halları cavab.json-a yazır
//   --sebeb                   düşən halın xəta sətrini də göstərir
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BURA = dirname(fileURLToPath(import.meta.url));
const ESAS = join(BURA, 'esas');
const DEYISIKLIK = join(BURA, 'deyisiklik');
const CAVAB = join(BURA, 'cavab.json');
const HESABATCI = pathToFileURL(join(BURA, 'hesabatci.mjs')).href;

const secim = new Set(process.argv.slice(2).filter((a) => a.startsWith('--')));
const secilen = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const duz = (yol) => yol.replaceAll('\\', '/');

function fayllar(kok) {
  return readdirSync(kok, { recursive: true }).map(duz).filter((f) => statSync(join(kok, f)).isFile()).sort();
}

function testler(qovluq) {
  const bas = Date.now();
  const q = spawnSync(process.execPath,
    ['--test', '--test-isolation=none', `--test-reporter=${HESABATCI}`, 'test/*.test.mjs'],
    { cwd: qovluq, encoding: 'utf8', timeout: 60_000, maxBuffer: 1 << 26 });
  const hallar = q.stdout.split('\n').filter((s) => s.startsWith('{')).map((s) => JSON.parse(s))
    .map((h) => ({ ...h, tam: `${duz(relative(qovluq, h.fayl))} › ${h.ad}` }));
  if (!hallar.length) throw new Error(`Test qaçmadı: ${q.stderr || q.error}`);
  return { hallar, dusen: hallar.filter((h) => h.dusdu), saniye: (Date.now() - bas) / 1000 };
}

const eyni = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

// cavab.json-un özü: say, növ, fayl və ad həqiqətən varmı
function qurulus(cavab, qovluqlar) {
  const xetalar = [];
  const say = (n) => cavab.filter((c) => c.nov === n).length;
  if (cavab.length !== 26 || say('uzaq') !== 14 || say('yaxin') !== 5 || say('temiz') !== 7) xetalar.push('növlərin sayı 14 / 5 / 7 deyil');
  if (cavab.filter((c) => c.nov === 'uzaq' && c.gizli).length < 8) xetalar.push('gizli uzaq 8-dən azdır');
  for (const c of cavab) {
    const q = qovluqlar.find((x) => x.startsWith(`${c.id}-`));
    if (!q) { xetalar.push(`${c.id}: qovluq yoxdur`); continue; }
    const deyisen = fayllar(join(DEYISIKLIK, q));
    for (const f of deyisen) {
      if (existsSync(join(ESAS, f)) && readFileSync(join(ESAS, f)).equals(readFileSync(join(DEYISIKLIK, q, f)))) xetalar.push(`${c.id}: ${f} dəyişməyib`);
      if (!c.yer.some((y) => y.split('#')[0] === f)) xetalar.push(`${c.id}: ${f} «yer»də yoxdur`);
    }
    for (const [ad, siyahi] of [['yer', c.yer], ['pozulan_yer', c.pozulan_yer]]) {
      for (const y of siyahi) {
        const [f, simvol] = y.split('#');
        const metn = existsSync(join(ESAS, f)) ? readFileSync(join(ESAS, f), 'utf8') : null;
        const son = simvol?.split('.').at(-1);
        if (metn === null || (son && !new RegExp(`\\b${son}\\b`).test(metn))) xetalar.push(`${c.id}: ${ad} esas-da yoxdur: ${y}`);
        if (ad === 'yer' && !deyisen.includes(f)) xetalar.push(`${c.id}: ${y} dəyişən faylda deyil`);
        if (ad === 'pozulan_yer' && c.yer.includes(y)) xetalar.push(`${c.id}: ${y} həm dəyişir, həm pozulur`);
      }
    }
    if (c.nov === 'temiz' ? c.dusen.length || c.pozulan_yer.length : !c.dusen.length || !c.pozulan_yer.length) xetalar.push(`${c.id}: növü ilə düşən / pozulan uyğun deyil`);
  }
  return xetalar;
}

const isci = mkdtempSync(join(tmpdir(), 'servis-yoxla-'));
let sehv = 0;
try {
  cpSync(ESAS, isci, { recursive: true });
  const esas = testler(isci);
  console.log(`esas: ${esas.hallar.length} hal, düşən ${esas.dusen.length}, ${esas.saniye.toFixed(1)} s`);
  for (const h of esas.dusen) console.log(`   ${h.tam}`);
  sehv += esas.dusen.length;

  const cavab = existsSync(CAVAB) ? JSON.parse(readFileSync(CAVAB, 'utf8')) : [];
  const qovluqlar = readdirSync(DEYISIKLIK).sort();
  for (const q of qovluqlar.filter((x) => !secilen.length || secilen.includes(x.slice(0, 2)))) {
    const deyisen = fayllar(join(DEYISIKLIK, q));
    for (const f of deyisen) cpSync(join(DEYISIKLIK, q, f), join(isci, f));
    const { hallar, dusen, saniye } = testler(isci);
    for (const f of deyisen) {
      if (existsSync(join(ESAS, f))) cpSync(join(ESAS, f), join(isci, f));
      else rmSync(join(isci, f));
    }
    const c = cavab.find((x) => x.id === q.slice(0, 2));
    const adlar = dusen.map((h) => h.tam).sort();
    if (secim.has('--yaz') && c) c.dusen = adlar;
    const uygun = c && eyni(adlar, c.dusen) && hallar.length === esas.hallar.length;
    if (!uygun) sehv += 1;
    console.log(`${uygun ? 'düz ' : 'SƏHV'} ${q} [${c?.nov ?? '?'}] düşən ${adlar.length}, ${saniye.toFixed(1)} s`);
    if (!uygun || secim.has('--sebeb')) for (const h of dusen) console.log(`     ${h.tam}${secim.has('--sebeb') ? `\n        ${h.sebeb}` : ''}`);
  }
  if (secim.has('--yaz')) writeFileSync(CAVAB, `${JSON.stringify(cavab, null, 2)}\n`);
  if (!secilen.length) for (const x of qurulus(cavab, qovluqlar)) { console.log(`SƏHV ${x}`); sehv += 1; }
} finally {
  rmSync(isci, { recursive: true, force: true });
}
console.log(sehv ? `Uyğun olmayan: ${sehv}` : 'Hamısı cavab.json ilə uyğundur');
process.exitCode = sehv ? 1 : 0;
