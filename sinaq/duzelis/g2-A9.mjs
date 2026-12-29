// g2-A9: quraşdırılmış asılılıq və ya .env dəyişibsə, əvvəlki tam sübut keçərli deyil
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { hazirla, test } from './_qebul-yardim.mjs';
import { gez } from '../../lib/gez.mjs';
const Q = hazirla();
try {
  const dey = /Qrafdan kənar giriş dəyişib/;
  Q.layihe('js', {
    'package.json': '{"type":"module","scripts":{"test":"node --test"},"dependencies":{"dep":"1.0.0"},"devDependencies":{"@a/b":"1.0.0"}}',
    '.gitignore': 'node_modules\n.env*\nenv\n',
    'src/r.js': "export const rate = () => 18;\n",
    'test/r.test.js': test + "import { rate } from '../src/r.js';\ntest('rate', () => assert.equal(rate(), 18));\n",
    'node_modules/dep/package.json': '{"name":"dep","version":"1.0.0"}',
    'node_modules/@a/b/package.json': '{"name":"@a/b","version":"1.0.0"}',
    'node_modules/dep/i.js': 'export const k = 1;\n',
    '.env': 'SIRR=cox-gizli-deyer-1\n',
  });
  Q.tor('qos', '.', '--tam');
  const tamYoxla = () => { const r = Q.tor('yoxla', '--hamisi'); Q.de(r.k === 0, 'tam yoxlama keçir', r); };
  const sakit = ad => { const r = Q.tor('yoxla'); Q.de(r.k === 0, ad, r); };
  const gorur = ad => { const r = Q.tor('yoxla'); Q.de(r.k === 3 && dey.test(r.m), ad, r); tamYoxla(); };
  tamYoxla(); sakit('dəyişiklik yoxdursa sübut qalır');
  Q.yaz('node_modules/dep/i.js', 'export const k = 2;\n'); sakit('node_modules-un başqa faylı oxunmur');
  Q.yaz('node_modules/dep/package.json', '{"name":"dep","version":"2.0.0"}'); gorur('birbaşa asılılığın versiyası');
  Q.yaz('node_modules/@a/b/package.json', '{"name":"@a/b","version":"1.1.0"}'); gorur('devDependencies, @ adlı paket');
  Q.yaz('node_modules/.package-lock.json', '{"v":1}'); gorur('.package-lock.json yarandı');
  Q.yaz('node_modules/.package-lock.json', '{"v":2}'); gorur('.package-lock.json dəyişdi');
  Q.yaz('.env', 'SIRR=cox-gizli-deyer-2\n'); gorur('.env dəyişdi');
  Q.yaz('.env.local', 'A=1\n'); gorur('yeni .env.local');
  Q.yaz('src/.env', 'A=1\n'); gorur('alt qovluqdakı .env');
  const kok = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-a9-'));
  try {
    const yaz = (f, x) => { fs.mkdirSync(path.dirname(path.join(kok, f)), { recursive: true }); fs.writeFileSync(path.join(kok, f), x); };
    const iz = () => gez(kok, { subut: true }).elaveIz;
    yaz('a.py', 'x = 1\n');
    const bos = iz(); yaz('.venv/lib/python3.12/site-packages/x-1.0.dist-info/METADATA', ''); const bir = iz();
    Q.de(bos !== bir, 'venv-də yeni paket görünür');
    fs.renameSync(path.join(kok, '.venv/lib/python3.12/site-packages/x-1.0.dist-info'), path.join(kok, '.venv/lib/python3.12/site-packages/x-2.0.dist-info'));
    Q.de(iz() !== bir, 'venv-də paket versiyası');
    fs.rmSync(path.join(kok, '.venv'), { recursive: true });
    yaz('venv/Lib/site-packages/x-1.0.dist-info/METADATA', ''); Q.de(iz() !== bos, 'Windows venv quruluşu');
    fs.rmSync(path.join(kok, 'venv'), { recursive: true });
    const ad = Array.from({ length: 1000 }, (_, i) => 'p' + i);
    yaz('package.json', JSON.stringify({ dependencies: Object.fromEntries(ad.map(a => [a, '1'])) }));
    for (const a of ad) yaz(`node_modules/${a}/package.json`, JSON.stringify({ name: a, version: '1.0.0' }));
    const olc = () => Math.min(...[0, 1, 2].map(() => { const t = performance.now(); iz(); return performance.now() - t; }));
    const ile = olc(); fs.renameSync(path.join(kok, 'node_modules'), path.join(kok, '.nm')); const siz = olc(); // .nm izlənməsin deyə kənara
    fs.rmSync(path.join(kok, '.nm'), { recursive: true });
    Q.de(ile - siz < 250, '1000 asılılıq tez ölçülür', `${ile.toFixed(0)} ms / ${siz.toFixed(0)} ms`);
  } finally { fs.rmSync(kok, { recursive: true, force: true, maxRetries: 5 }); }
  const r = Q.tor('yoxla'); Q.de(r.k === 0, 'sonda sübut qalır', r);
  const oxu = d => fs.readdirSync(d, { withFileTypes: true }).map(e => { const p = path.join(d, e.name); return e.isDirectory() ? oxu(p) : e.isFile() ? fs.readFileSync(p, 'latin1') : ''; }).join('\n');
  Q.de(!oxu(path.join(Q.yer(), '.tor')).includes('cox-gizli-deyer'), '.env-in məzmunu yaddaşa yazılmır');
} finally { Q.bitir(); }
