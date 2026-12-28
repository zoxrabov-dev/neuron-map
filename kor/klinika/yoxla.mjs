// Hər dəyişikliyi esas-ın müvəqqəti nüsxəsinə qoyur, testləri işlədir, cavab.json ilə tutuşdurur.
//   node yoxla.mjs            hamısı
//   node yoxla.mjs 07 12      yalnız bu nömrələr
//   node yoxla.mjs --yaz      düşən testləri cavab.json-a yazır
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { constants, setPriority } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

setPriority(0, constants.priority.PRIORITY_LOW);

const KOK = dirname(fileURLToPath(import.meta.url));
const ESAS = join(KOK, 'esas');
const DEYIS = join(KOK, 'deyisiklik');
const NUSXE = join(KOK, '.nusxe');
const CAVAB = join(KOK, 'cavab.json');

const yaz = process.argv.includes('--yaz');
const secilen = process.argv.slice(2).filter((a) => /^\d+$/.test(a));

const fayllar = (qovluq) => readdirSync(qovluq, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => relative(qovluq, join(f.parentPath, f.name)).replaceAll('\\', '/'));

function qacis(ustune) {
  rmSync(NUSXE, { recursive: true, force: true });
  cpSync(ESAS, NUSXE, { recursive: true });
  if (ustune) cpSync(ustune, NUSXE, { recursive: true, force: true });
  const basla = Date.now();
  const r = spawnSync(process.execPath, ['--test', '--test-isolation=none', '--test-reporter=tap', 'test/*.test.mjs'], {
    cwd: NUSXE, encoding: 'utf8', timeout: 20000, maxBuffer: 32 * 1024 * 1024,
  });
  const adlar = (nisan) => [...r.stdout.matchAll(new RegExp(`^${nisan} \\d+ - (.*)$`, 'gm'))].map((m) => m[1].replace(/\\([#\\])/g, '$1'));
  const kecen = adlar('ok');
  const dusen = adlar('not ok').sort();
  if (r.error || !/^# tests \d+$/m.test(r.stdout)) throw new Error(`Testlər bitmədi: ${r.error?.message || r.stderr.slice(0, 500)}`);
  return { cem: kecen.length + dusen.length, dusen, ms: Date.now() - basla };
}

// Yer faylda həqiqətən varmı
function yerVar(yer, kokler) {
  const [fayl, ad] = yer.split('#');
  const yol = kokler.map((k) => join(k, fayl)).find(existsSync);
  if (!yol) return false;
  return !ad || ad.split('.').every((n) => new RegExp(`(^|[^\\w$])#?${n}([^\\w$]|$)`).test(readFileSync(yol, 'utf8')));
}

const cavab = JSON.parse(readFileSync(CAVAB, 'utf8'));
const qovluqlar = readdirSync(DEYIS).sort();
const sehv = [];
const yanlis = (metn) => { sehv.push(metn); console.log(`  XƏTA: ${metn}`); };

const esas = qacis(null);
console.log(`esas: ${esas.cem} test, ${esas.dusen.length} düşən, ${esas.ms} ms`);
if (esas.dusen.length || esas.cem < 70) yanlis('esas qırmızıdır və ya test azdır');
if (qovluqlar.length !== cavab.length) yanlis(`qovluq ${qovluqlar.length}, cavab ${cavab.length}`);

for (const c of cavab) {
  if (secilen.length && !secilen.includes(c.id)) continue;
  const qovluq = qovluqlar.find((q) => q.startsWith(`${c.id}-`));
  if (!qovluq) { yanlis(`${c.id}: qovluq yoxdur`); continue; }
  const yol = join(DEYIS, qovluq);
  const deyisen = fayllar(yol);
  const { cem, dusen, ms } = qacis(yol);
  console.log(`${qovluq} [${c.nov}${c.gizli ? ', gizli' : ''}]: ${dusen.length} düşən, ${ms} ms`);
  if (yaz) c.dusen = dusen;

  for (const f of deyisen) {
    const kohne = join(ESAS, f);
    if (existsSync(kohne) && readFileSync(kohne).equals(readFileSync(join(yol, f)))) yanlis(`${c.id}: ${f} dəyişməyib`);
  }
  if (cem !== esas.cem) yanlis(`${c.id}: test sayı ${cem}, esas ${esas.cem}`);
  if ((c.nov === 'temiz') !== (dusen.length === 0)) yanlis(`${c.id}: növ «${c.nov}», düşən ${dusen.length}`);
  if (JSON.stringify(dusen) !== JSON.stringify([...c.dusen].sort())) yanlis(`${c.id}: düşən testlər cavabla uyğun deyil`);
  if (c.nov === 'uzaq' && !c.pozulan_yer.length) yanlis(`${c.id}: pozulan yer yazılmayıb`);
  for (const y of c.yer) {
    if (!deyisen.includes(y.split('#')[0])) yanlis(`${c.id}: ${y} dəyişən fayllarda deyil`);
    if (!yerVar(y, [yol])) yanlis(`${c.id}: ${y} tapılmadı`);
  }
  for (const y of c.pozulan_yer) if (!yerVar(y, [ESAS])) yanlis(`${c.id}: ${y} tapılmadı`);
}

rmSync(NUSXE, { recursive: true, force: true });
if (yaz) writeFileSync(CAVAB, `${JSON.stringify(cavab, null, 2)}\n`);
const say = (nov) => cavab.filter((c) => c.nov === nov).length;
console.log(`uzaq ${say('uzaq')} (gizli ${cavab.filter((c) => c.nov === 'uzaq' && c.gizli).length}), yaxın ${say('yaxin')}, təmiz ${say('temiz')}`);
console.log(sehv.length ? `UYĞUN DEYİL: ${sehv.length} xəta` : 'HAMISI UYĞUNDUR');
process.exit(sehv.length ? 1 : 0);
