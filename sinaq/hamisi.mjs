// node sinaq/hamisi.mjs. Standartda 4 işçi işləyir, TOR_ISCI üçün 1–32 seçilir.
import path from 'node:path';
import { spawn } from 'node:child_process';
import {
  isciSayi, tam, sonIsare, duz, itki, tsOlcu, yolOlcu, dozum, gizli, pozuq, qarmaq
} from './qapi/olcu.mjs';

process.env.TOR_DIL = 'az'; // sınaqlar cavabı Azərbaycanca tutuşdurur; en və ru — sinaq/ucdil.mjs
const N = path.resolve(import.meta.dirname, '..');
const n = process.execPath;
const py = process.env.TOR_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const s = f => path.join('sinaq', f);
const L = [
  ['Qəbul qaydalarının öz sınağı', [n, s('qapi/yoxla.mjs')], m => sonIsare(m, 'TOR_QAPI_OK')],
  ['Seçilmiş yoxlama tam qəbulu əvəz etmir', [n, s('secilmis.mjs')], m => sonIsare(m, 'TOR_SECILMIS_OK')],
  ['Yayılma ↔ birbaşa sayma və matris', [n, s('xasse.mjs')], m => sonIsare(m, 'TOR_XASSE_OK')],
  ['Məzmun yoxlaması', [n, s('mezmun.mjs')], m => sonIsare(m, 'TOR_MEZMUN_OK')],
  ['Qəbul başdan-sona', [n, s('qebul.mjs')], m => /TOR_QEBUL_OK \d+\s*$/.test(m)],
  ['Tam siyahı və əvvəlki sübut', [n,s('tamliq.mjs')], m => /TOR_TAMLIQ_OK [1-9]\d*\s*$/.test(m)],
  ['Python parametr uyğunluğu',[n,s('py/baglama.mjs')],duz],
  ['Riyazi qərar və əlaqələr', [n, s('riyaziyyat.mjs')], m => sonIsare(m, 'TOR_RIYAZI_OK')],
  ['Python oxuyucusu və dil halları', [n, s('py/hallar.mjs')], duz],
  ['Python oxuyucusu ↔ dilin öz ayrıştırıcısı', [py, '-X', 'utf8', '-I', '-B', s('py/tutusdur.py'), '-', '150'], m => itki(m, 'py')],
  ['JavaScript oxuyucusu ↔ Node-un öz ayrıştırıcısı', [n, '--expose-internals', s('js/acorn-tutusdur.mjs'), '.'], m => itki(m, 'js')],
  ['TypeScript oxuyucusu ↔ tipləri Node-un çıxardığı kod', [n, '--no-warnings', s('js/ts-tutusdur.mjs'), 'sinaq/js/hal/cetin.ts', 'sinaq/qarmaq/layihe/bot'], tsOlcu],
  ['26 dilin nümunələri', [n, s('dil/tutusdur.mjs')], duz],
  ['Dillərin ikinci nümunə dəsti', [n, s('dil/tutusdur.mjs'), '2'], duz],
  ['Yarımçıq və pozulmuş fayllar', [n, s('dil/dozum.mjs')], dozum],
  ['İşin yolunun yazılması (Node və Python)', [n, s('yol/yoxla.mjs')], yolOlcu],
  ['Bütün əmrlər, başdan-sona', [n, s('emr.mjs')], duz],
  ['İmtahan təhlükəli yeri pozmur', [n, s('tehluke/yoxla.mjs')], duz],
  ['Açar və parol tora düşmür', [n, s('gizli/yoxla.mjs')], gizli],
  ['Parolun kodda yazılışları', [n, s('gizli/yazilis.mjs')], duz],
  ['Yad adamdan gələn layihə', [n, s('yad/yoxla.mjs')], duz],
  ['Pozuq yazılış tutulur, düzgünü tutulmur', [n, s('pozuq/yoxla.mjs')], pozuq],
  ['«Nə qırıldı» düz yeri göstərir', [n, s('qiriq/yoxla.mjs')], duz],
  ['Hökmün gücü: yalançı ✖ yoxdur, səssiz qırıqlar görünür', [n, s('qiriq/hokm.mjs')], duz],
  ['Real tarixçədən hallar: işlək koda ✖ yoxdur (qovluq idxalı, yığma çıxışı, versiya artımı, standart kitabxana, cüt qaydası)', [n, s('qiriq/tarixce.mjs')], duz],
  ['İstisnaların o biri tərəfi: əsl qırıq gizlənmir (səhv yazılmış idxal yolu, CommonJS ixracı, qovluq idxalı, versiyalı ad, CI əmrinin faylı)', [n, s('qiriq/itki.mjs')], duz],
  ['İxrac modeli: CommonJS-in verdiyi adlar və ötürmə zənciri (index → core), iki tərəfdən', [n, s('qiriq/ixrac.mjs')], duz],
  ['İdxal ünvanının həlli: silinən giriş faylı, yığma çıxışı, yalnız tip faylı, sorğu sonluğu, baxılmayan qovluq, exports xəritəsi', [n, s('qiriq/unvan.mjs')], duz],
  ['Müstəqil yoxlamanın tapdığı hallar: işlək koda yalançı hökm yoxdur, əks hal isə susmur (96 hal: qorunan idxal, seçimli parametr, qaytarılan forma, dinamik idxal, cüt qaydası …)', [n, s('qiriq/yalanci.mjs')], duz],
  ['Ölçüyə və keçmişə uyğunlaşma', [n, s('uygun/yoxla.mjs')], duz],
  ['Üç dil: ingiliscə və rusca cavab', [n, s('ucdil.mjs')], duz],
  ['vitest, jest, mocha hesabatı', [n, s('cerceve.mjs')], duz],
  ['İki budaq birlikdə', [n, s('birles.mjs')], duz, 'ayrı'],
  ['Başqa AI proqramları üçün server', [n, s('mcp.mjs')], duz],
  ['Yaddaş kənarda oxunmur', [n, s('sifre.mjs')], duz],
  ['1.5.1 düzəlişlərinin reqressiya yoxlamaları', [n, s('duzelis/_hamisi.mjs')], duz, 'ayrı'],
  ['Claude Code qarmağı', [n, s('qarmaq/yoxla.mjs')], qarmaq, 'ayrı'],
  ['Qarmaq: eyni vaxtda gələn hadisələr', [n, s('qarmaq/paralel.mjs')], m => /TOR_EXTRA_OK \d+/.test(m), 'ayrı']
];

function isle([ad, [e, ...a], ok]) {
  return new Promise(resolve => {
    const t = performance.now();
    const p = spawn(e, a, { cwd: N, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let m = '', xeta = '', kesildi = false;
    p.stdout.setEncoding('utf8').on('data', d => { m += d; });
    p.stderr.setEncoding('utf8').on('data', d => { xeta += d; });
    const timer = setTimeout(() => { kesildi = true; xeta += '\nVaxt bitdi.'; p.kill(); }, /duzelis/.test(a.join(' ')) ? 1_500_000 : /emr\.mjs|qarmaq|uygun|ucdil|birles/.test(a.join(' ')) ? 420_000 : 150_000);
    p.on('error', err => { kesildi = true; xeta += '\n' + err.message; });
    p.on('close', (kod, siqnal) => {
      clearTimeout(timer);
      const kecdi = !kesildi && kod === 0 && !siqnal && ok(m) === true;
      console.log((kecdi ? '+ ' : '✖ ') + ad + ' — ' + ((performance.now() - t) / 1000).toFixed(1) + ' s');
      for (const l of m.split('\n')) if (l.startsWith('BURAXILDI') || l.startsWith('DƏST ')) console.log('    ' + l);
      if (!kecdi) console.log('    ' + (m + '\n' + xeta).trim().split('\n').filter(l => !/^(DƏST |BURAXILDI )/.test(l)).filter((l,i,L)=> /✖|✗|XƏTA|XETA|DÜŞÜR|İTİB|PİS|Error/.test(l) || /✖|✗|XƏTA|PİS|Error/.test(L[i-1]??'') || i>=L.length-5).slice(-35).join('\n    '));
      resolve(kecdi);
    });
  });
}

process.exitCode = 1;
try {
  const say = Math.min(isciSayi(process.env.TOR_ISCI), L.length);
  const netice = Array(L.length);
  // Budaqların sınağı çoxlu Git prosesi açır. Vaxt həddini saxlayaraq onu ayrıca işlədirik.
  // Qarmağın sınağı hadisələrin real müddətini ölçür. Paralel dəstlər bitəndə ayrıca işlədirik.
  const sirali = L.map((_, j) => j).filter(j => L[j][3] === 'ayrı');
  const paralel = L.map((_, j) => j).filter(j => L[j][3] !== 'ayrı');
  let i = 0;
  await Promise.all(Array.from({ length: say }, async () => {
    while (i < paralel.length) {
      const j = paralel[i++];
      netice[j] = await isle(L[j]);
    }
  }));
  for (const j of sirali) netice[j] = await isle(L[j]);
  console.log(netice.filter(Boolean).length + ' / ' + L.length + ' yoxlama keçdi');
  if (tam(L.length, netice)) process.exitCode = 0;
} catch (err) {
  console.error('Yoxlama tamamlanmadı. ' + err.message);
}
