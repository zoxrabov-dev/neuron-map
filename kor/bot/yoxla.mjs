// Bütün dəyişiklikləri bir-bir esas-ın nüsxəsində sınayır və cavab.json ilə tutuşdurur.
//   nice -n 19 node yoxla.mjs            — yoxlama
//   nice -n 19 node yoxla.mjs 07 12      — yalnız bunlar
//   nice -n 19 node yoxla.mjs --yaz      — düşən testləri cavab.json-a yazır
import { spawnSync } from 'node:child_process';
import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync, globSync } from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';

os.setPriority(os.constants.priority.PRIORITY_LOW);
const KOK = import.meta.dirname;
const QACIS = join(KOK, '.qacis');
const args = process.argv.slice(2);
const yaz = args.includes('--yaz');
const secilen = args.filter((a) => /^\d+$/.test(a));

function qac(deyisiklik) {
  rmSync(QACIS, { recursive: true, force: true });
  cpSync(join(KOK, 'esas'), QACIS, { recursive: true });
  if (deyisiklik) cpSync(join(KOK, 'deyisiklik', deyisiklik), QACIS, { recursive: true });
  const basla = performance.now();
  const r = spawnSync(process.execPath, ['--test', '--test-isolation=none', '--test-reporter=tap', 'test/*.test.ts'],
    { cwd: QACIS, encoding: 'utf8', timeout: 20_000 });
  const ms = Math.round(performance.now() - basla);
  rmSync(QACIS, { recursive: true, force: true });
  const cem = Number(/^# tests (\d+)/m.exec(r.stdout)?.[1] ?? 0);
  const dusen = [...r.stdout.matchAll(/^not ok \d+ - (.+)$/gm)].map((m) => m[1].replace(/ # .*$/, '').trim()).sort();
  return { cem, dusen, ms };
}

let sehv = 0;
const de = (duz, metn) => { if (!duz) sehv += 1; console.log(`${duz ? 'düz ' : 'SƏHV'} ${metn}`); };

const esas = qac(null);
de(esas.cem > 0 && esas.dusen.length === 0, `esas: ${esas.cem} test, düşən ${esas.dusen.length}, ${esas.ms} ms`);

const cavabFayl = join(KOK, 'cavab.json');
const cavab = JSON.parse(readFileSync(cavabFayl, 'utf8'));
const qovluqlar = readdirSync(join(KOK, 'deyisiklik')).sort();
de(qovluqlar.length === 26 && cavab.length === 26, `say: ${qovluqlar.length} qovluq, ${cavab.length} cavab`);

for (const qovluq of qovluqlar) {
  const id = qovluq.slice(0, 2);
  if (secilen.length && !secilen.includes(id)) continue;
  const c = cavab.find((x) => x.id === id);
  if (!c) { de(false, `${qovluq}: cavab yoxdur`); continue; }
  const r = qac(qovluq);
  if (yaz) c.dusen = r.dusen;
  const eyni = JSON.stringify(r.dusen) === JSON.stringify([...c.dusen].sort());
  const nov = c.nov === 'temiz' ? r.dusen.length === 0 : r.dusen.length > 0;
  const dolu = r.cem === esas.cem;
  // yer: cavabdakı fayllar həqiqətən dəyişib, pozulan yerlər dəyişməyib
  const fayllar = globSync('**/*.*', { cwd: join(KOK, 'deyisiklik', qovluq) }).map((f) => f.replaceAll('\\', '/'));
  const varmi = (y) => {
    const [fayl, ...ad] = y.split('#');
    return readFileSync(join(KOK, 'esas', fayl), 'utf8').includes(ad.join('#').split('.').at(-1));
  };
  const yer = c.yer.every((y) => fayllar.includes(y.split('#')[0]) && varmi(y))
    && c.pozulan_yer.every((y) => !fayllar.includes(y.split('#')[0]) && varmi(y))
    && (c.nov !== 'uzaq' || c.pozulan_yer.length > 0);
  de(eyni && nov && dolu && yer, `${qovluq} [${c.nov}${c.gizli ? ', gizli' : ''}] düşən ${r.dusen.length}, ${r.ms} ms`
    + (eyni ? '' : ' | siyahı fərqlidir') + (dolu ? '' : ` | test sayı ${r.cem}`) + (yer ? '' : ' | yer uyğun deyil'));
  if (yaz || !eyni) for (const ad of r.dusen) console.log(`       - ${ad}`);
}
if (yaz) writeFileSync(cavabFayl, JSON.stringify(cavab, null, 2) + '\n');
console.log(sehv ? `\n${sehv} səhv` : '\nHamısı düzdür');
process.exitCode = sehv ? 1 : 0;
