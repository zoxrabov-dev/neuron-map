// Dəyişiklikləri bir-bir esas-ın müvəqqəti nüsxəsinə qoyur, testləri işlədir və cavab.json ilə tutuşdurur.
//   node yoxla.mjs           bütün dəyişikliklər; uyğunsuzluq varsa, çıxış kodu 1
//   node yoxla.mjs 05 12     yalnız bu nömrələr
//   node yoxla.mjs --yaz     cavab.json-da «dusen» siyahısını əsl qaçışdan təzələyir
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const KOK = import.meta.dirname;
const ESAS = path.join(KOK, 'esas');
const DEYISIKLIK = path.join(KOK, 'deyisiklik');
const CAVAB = path.join(KOK, 'cavab.json');
const NOVLER = { uzaq: 14, yaxin: 5, temiz: 7 };

// node:test hesabatçısı: qrupun özünü yox, düşən halları yığır.
export default async function* hesabatci(axin) {
  const yol = [];
  const dusen = [];
  let say = null;
  for await (const { type, data } of axin) {
    if (type === 'test:start') {
      yol.length = data.nesting;
      yol.push(data.name);
    } else if (type === 'test:fail' && data.details.type !== 'suite') {
      dusen.push([data.file, ...yol.slice(0, data.nesting), data.name]);
    } else if (type === 'test:summary') {
      say = data.counts;
    }
  }
  yield JSON.stringify({ dusen, say });
}

const fayllar = (qovluq) =>
  readdirSync(qovluq, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => path.relative(qovluq, path.join(f.parentPath, f.name)).replaceAll('\\', '/'))
    .sort();

const eyni = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

function testler(nusxe, tmp) {
  const netice = path.join(tmp, 'netice.json');
  rmSync(netice, { force: true });
  const { NODE_TEST_CONTEXT, NODE_OPTIONS, ...muhit } = process.env;
  const qacis = spawnSync(
    process.execPath,
    [
      '--test',
      '--test-isolation=none',
      `--test-reporter=${import.meta.url}`,
      `--test-reporter-destination=${netice}`,
      'test/*.test.ts',
    ],
    { cwd: nusxe, env: { ...muhit, TEMP: tmp, TMP: tmp, TMPDIR: tmp }, encoding: 'utf8', timeout: 60_000 },
  );
  if (!existsSync(netice)) throw new Error(`testlər başlamadı:\n${qacis.stderr}`);
  const { dusen, say } = JSON.parse(readFileSync(netice, 'utf8') || '{}');
  if (!say) throw new Error(`testlər yarımçıq qaldı:\n${qacis.stderr}`);
  const adlar = dusen.map(([fayl, ...ad]) => [path.relative(nusxe, fayl).replaceAll('\\', '/'), ...ad].join(' › '));
  return { dusen: adlar.sort(), say: say.tests };
}

// Ünvan esas-da var: fayl durur, funksiyanın adı orada keçir.
function yerVar(yer) {
  const [fayl, ad] = yer.split('#');
  if (!existsSync(path.join(ESAS, fayl))) return false;
  return !ad || new RegExp(`\\b${ad.split('.').at(-1)}\\b`).test(readFileSync(path.join(ESAS, fayl), 'utf8'));
}

function tutusdur(cavab, deyisen, qacis, esasSay) {
  const sehv = [];
  if (qacis.say !== esasSay) sehv.push(`test sayı ${qacis.say}, esas-da ${esasSay}`);
  if (!cavab) return [...sehv, 'cavab.json-da yoxdur'];
  const artiq = qacis.dusen.filter((ad) => !cavab.dusen.includes(ad));
  const itkin = cavab.dusen.filter((ad) => !qacis.dusen.includes(ad));
  sehv.push(...artiq.map((ad) => `cavabda yoxdur: ${ad}`), ...itkin.map((ad) => `düşmədi: ${ad}`));
  if ((cavab.nov === 'temiz') !== (qacis.dusen.length === 0)) sehv.push(`növ «${cavab.nov}», düşən ${qacis.dusen.length}`);
  if ((cavab.nov === 'temiz') !== (cavab.pozulan_yer.length === 0)) sehv.push('pozulan_yer növə uyğun deyil');
  if (!eyni(new Set(cavab.yer.map((y) => y.split('#')[0])), deyisen)) sehv.push('yer dəyişən fayllarla tutmur');
  sehv.push(...[...cavab.yer, ...cavab.pozulan_yer].filter((y) => !yerVar(y)).map((y) => `esas-da yoxdur: ${y}`));
  return sehv;
}

function sayYoxla(cavablar, adlar) {
  const sehv = [];
  if (!eyni(cavablar.map((c) => c.id), adlar.map((ad) => ad.slice(0, 2)))) sehv.push('cavab.json və deyisiklik nömrələri tutmur');
  for (const [nov, say] of Object.entries(NOVLER)) {
    const var_ = cavablar.filter((c) => c.nov === nov).length;
    if (var_ !== say) sehv.push(`${nov}: ${var_}, olmalıdır ${say}`);
  }
  const gizli = cavablar.filter((c) => c.nov === 'uzaq' && c.gizli).length;
  if (gizli < 8) sehv.push(`gizli bağla uzaq: ${gizli}, olmalıdır ən azı 8`);
  return sehv;
}

function yoxla(secim) {
  const yaz = secim.includes('--yaz');
  const nomreler = secim.filter((s) => /^\d\d$/.test(s));
  const adlar = readdirSync(DEYISIKLIK).sort();
  const secilen = adlar.filter((ad) => !nomreler.length || nomreler.includes(ad.slice(0, 2)));
  const cavablar = JSON.parse(readFileSync(CAVAB, 'utf8'));

  os.setPriority(os.constants.priority.PRIORITY_LOW);
  const is = mkdtempSync(path.join(os.tmpdir(), 'otel-yoxla-'));
  const nusxe = path.join(is, 'nusxe');
  const tmp = path.join(is, 'tmp');
  let uygunsuz = 0;
  const yazil = (ad, sehv, elave = '') => {
    console.log(`${sehv.length ? 'UYĞUNSUZ' : 'uyğun   '} ${ad}${elave}`);
    for (const s of sehv) console.log(`           ${s}`);
    uygunsuz += sehv.length ? 1 : 0;
  };

  try {
    mkdirSync(tmp);
    cpSync(ESAS, nusxe, { recursive: true });
    const esas = testler(nusxe, tmp);
    yazil('esas', esas.dusen.map((ad) => `düşdü: ${ad}`), ` — ${esas.say} hal`);

    for (const ad of secilen) {
      const qovluq = path.join(DEYISIKLIK, ad);
      const deyisen = fayllar(qovluq);
      for (const fayl of deyisen) copyFileSync(path.join(qovluq, fayl), path.join(nusxe, fayl));
      const bas = performance.now();
      const qacis = testler(nusxe, tmp);
      const saniye = ((performance.now() - bas) / 1000).toFixed(1);
      for (const fayl of deyisen) copyFileSync(path.join(ESAS, fayl), path.join(nusxe, fayl));

      const cavab = cavablar.find((c) => c.id === ad.slice(0, 2));
      if (yaz && cavab) cavab.dusen = qacis.dusen;
      yazil(ad, tutusdur(cavab, deyisen, qacis, esas.say), ` — ${cavab?.nov}, düşən ${qacis.dusen.length}, ${saniye} s`);
    }
  } finally {
    rmSync(is, { recursive: true, force: true });
  }

  if (yaz) writeFileSync(CAVAB, JSON.stringify(cavablar, null, 2) + '\n');
  yazil('cavab.json', sayYoxla(cavablar, adlar));
  console.log(uygunsuz ? `\n${uygunsuz} uyğunsuzluq` : `\nHamısı uyğundur: ${secilen.length} dəyişiklik.`);
  process.exitCode = uygunsuz ? 1 : 0;
}

if (import.meta.main) yoxla(process.argv.slice(2));
