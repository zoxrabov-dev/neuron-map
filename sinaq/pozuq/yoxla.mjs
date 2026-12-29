// «Yalnız şərh və ya boşluq dəyişib» sözü yalnız həqiqətən belə olanda deyilir; yazılışca pozuq fayl həmişə tutulur; düz fayl pozuq sayılmır.
import '../ev.mjs'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { yukle } from '../../lib/layihe.mjs'; import { yazilmazdan } from '../../lib/yazi.mjs';
process.env.TOR_DIL ??= 'az';
const F = {
  'config/app.json': '{\n  "openHour": 9,\n  "reminder": { "before": 24 }\n}\n',
  'tsconfig.json': '{\n  // şərhli JSON olar\n  "compilerOptions": { "strict": true, }\n}\n',
  'src/a.js': "import { on, emit } from './bus.js';\nconst plan = new Map();\nexport function mins(h, m) {\n  return h * 60 + m; // dəqiqə\n}\nexport function start() {\n  on('a:yeni', (b) => plan.set(b.id, mins(b.h, b.m)));\n  on('a:sil', (b) => plan.delete(b.id));\n}\nexport function add(b) {\n  let n = 0;\n  n++;\n  emit('a:yeni', b);\n  return n;\n}\n",
  'src/bus.js': "const L = {};\nexport function on(ad, fn) { (L[ad] ??= []).push(fn); }\nexport function emit(ad, x) { for (const f of L[ad] ?? []) f(x); }\n",
  'src/c.cjs': "#!/usr/bin/env node\nconst fs = require('node:fs');\nif (!process.argv[2]) return;\nmodule.exports = { oxu: (f) => fs.readFileSync(f, 'utf8') };\n",
  'src/t.ts': "enum Hal { A = 1, B }\nexport abstract class Q<T extends object> { constructor(private readonly x: T) {} abstract al(): Hal; }\nexport const y = <T,>(a: T) => a satisfies unknown;\n",
  'src/w.jsx': "export const W = ({ a }) => <div className=\"w\">{a}</div>;\n",
  'py/yuk.py': "def yukle(setirler):\n    say = 0\n    for s in setirler:\n        if s:\n            print(s)\n            say += 1\n    return say  # neçə sətir\n",
  'css/s.css': "/* rəng */\n.mesaj { min-height: 1rem; }\n.mesaj-sehv { color: #b00020; }\n",
  'db/s.sql': "-- mallar\nCREATE TABLE mal (\n  id INTEGER PRIMARY KEY,\n  ad TEXT NOT NULL\n);\nINSERT INTO mal (ad) VALUES ('a -- b');\n",
  'web/i.html': '<!-- baş -->\n<body>\n  <h1 class="b">Salam</h1>\n</body>\n',
  'ayar.ini': '; qeyd\n[anbar]\nayirici = ;\nmenfi = no\n',
  'k.yaml': '# qeyd\nad: x\nsiyahi:\n  - a\n  - b\nmetn: |\n  # bu şərh deyil\n  salam\n',
  'go/m.go': 'package m\n\n// Cem toplayır\nfunc Cem(a int, b int) int {\n\treturn a + b\n}\n',
  'is.sh': '#!/bin/sh\n# qeyd\nset -e\necho "salam"\n',
  // düz, amma əvvəllər pozuq sayılan yazılışlar
  'src/g.ts': "e().b<<C>(s: C) => D>();\nlet x: A<<T>(a: T) => void>;\ntype F = Array<<T, U extends T>() => U>;\nexport const n = 1 << 2;\n",
  'src/types.d.ts': 'export const VERSION: string;\nexport function f(a: string): void;\nexport class C { m(): void; }\n', 'src/m.d.mts': 'export const A: number;\n', 'src/s.d.css.ts': 'export const red: string;\n',
  'cs/A.cs': 'class A { string H(bool x) { return $"a {(x ? "y" : "z")} b"; } }\n',
  'cs/B.cs': 'class B { string H(int i, int[] q) { return $"{q[i > 0 ? 1 : 0]:N2} {(i > 0 ? $"b {i}" : "c"),8} {global::System.Math.Abs(i)}"; } }\n',
  'cs/C.cs': 'class C { string H(int v) { return $$\"\"\"{"x": {{v}}, "y": {"z": 1}}\"\"\"; } }\n' };
const D = [ // [ad, fayl, köhnə, yeni, gözlənən: bos | deyisib | pozuq]
  ['json: vergül itib', 'config/app.json', '9,', '9', 'pozuq'], ['json: mötərizə itib', 'config/app.json', '24 }\n}', '24 }\n', 'pozuq'], ['json: BOM', 'config/app.json', '{\n  "openHour"', '\uFEFF{\n  "openHour"', 'pozuq'], ['json: rəqəm', 'config/app.json', '9,', '10,', 'deyisib'], ['json: rəqəm mətn olub', 'config/app.json', '9,', '"9",', 'deyisib'], ['json: yalnız boşluq', 'config/app.json', '"openHour": 9,\n', '"openHour":   9,\n\n', 'bos'], ['şərhli json pozuq sayılmır', 'tsconfig.json', 'true, }', 'false, }', 'deyisib'],
  ['js: mötərizə itib', 'src/a.js', '  return n;\n}', '  return n;\n', 'pozuq'], ['js: vergül yerinə boşluq', 'src/a.js', 'mins(h, m)', 'mins(h m)', 'pozuq'], ['js: return-dən sonra yeni sətir', 'src/a.js', 'return h * 60 + m;', 'return\n    h * 60 + m;', 'deyisib'], ['js: iki qeydiyyatın yeri', 'src/a.js', "  on('a:yeni', (b) => plan.set(b.id, mins(b.h, b.m)));\n  on('a:sil', (b) => plan.delete(b.id));", "  on('a:sil', (b) => plan.delete(b.id));\n  on('a:yeni', (b) => plan.set(b.id, mins(b.h, b.m)));", 'deyisib'], ['js: dırnaq içində boşluq', 'src/a.js', "emit('a:yeni', b)", "emit('a:yeni ', b)", 'deyisib'], ['js: şərh', 'src/a.js', '// dəqiqə', '// saatı dəqiqəyə çevirir', 'bos'], ['js: girinti və uzun çağırışın bölünməsi', 'src/a.js', "  emit('a:yeni', b);", "    emit(\n      'a:yeni',\n      b\n    );", 'bos'], ['js: CommonJS, yuxarıda return', 'src/c.cjs', "'utf8'", "'latin1'", 'deyisib'], ['js: CommonJS pozuq', 'src/c.cjs', "'utf8') };", "'utf8' };", 'pozuq'],
  ['ts: enum, abstract, generic düzdür', 'src/t.ts', 'A = 1', 'A = 2', 'deyisib'], ['ts: pozuq', 'src/t.ts', 'A = 1, B }', 'A = 1, B', 'pozuq'], ['jsx-ə hökm verilmir', 'src/w.jsx', '{a}', '{a}!', 'deyisib'],
  ['py: dövrdən çıxan sətir', 'py/yuk.py', '            say += 1', '        say += 1', 'deyisib'], ['py: iki nöqtə itib', 'py/yuk.py', 'if s:', 'if s', 'pozuq'], ['py: mötərizə itib', 'py/yuk.py', 'print(s)', 'print(s', 'pozuq'], ['py: şərh və boş sətir', 'py/yuk.py', '    return say  # neçə sətir', '\n    return say  # sayı', 'bos'],
  ['css: qaydaların yeri', 'css/s.css', '.mesaj { min-height: 1rem; }\n.mesaj-sehv { color: #b00020; }', '.mesaj-sehv { color: #b00020; }\n.mesaj { min-height: 1rem; }', 'deyisib'], ['css: mötərizə itib', 'css/s.css', '1rem; }', '1rem;', 'pozuq'], ['css: şərh', 'css/s.css', '/* rəng */', '/* rənglər və ölçü */', 'bos'],
  ['sql: NOT NULL', 'db/s.sql', ' NOT NULL', '', 'deyisib'], ['sql: mötərizə itib', 'db/s.sql', 'NOT NULL\n);', 'NOT NULL\n;', 'pozuq'], ['sql: mətnin içindəki --', 'db/s.sql', "'a -- b'", "'a -- c'", 'deyisib'], ['sql: şərh', 'db/s.sql', '-- mallar', '-- anbardakı mallar', 'bos'],
  ['html: görünən mətn', 'web/i.html', 'Salam', 'Xoş gəldin', 'deyisib'], ['html: şərh', 'web/i.html', '<!-- baş -->', '<!-- başlıq -->', 'bos'],
  ['ini: qiymət', 'ayar.ini', 'menfi = no', 'menfi = yes', 'deyisib'], ['ini: sətir şərhə çevrilib', 'ayar.ini', 'menfi = no', '# menfi = no', 'deyisib'], ['yaml: girinti', 'k.yaml', '  - a\n  - b', '  - a\n    - b', 'deyisib'], ['yaml: mətnin içində # ilə başlayan sətir', 'k.yaml', '# bu şərh deyil', '# bu heç şərh deyil', 'deyisib'],
  ['go: şərh', 'go/m.go', '// Cem toplayır', '// Cem iki ədədi toplayır', 'bos'], ['go: əməl', 'go/m.go', 'a + b', 'a - b', 'deyisib'], ['go: mötərizə itib', 'go/m.go', 'a + b\n}', 'a + b\n', 'pozuq'], ['sh: şərh', 'is.sh', '# qeyd', '# başqa qeyd', 'bos'], ['sh: bayraq', 'is.sh', 'set -e\n', '', 'deyisib'],
  ['ts: <<T> generic pozulub', 'src/g.ts', '=> D>();', '=> >();', 'pozuq'], ['ts: <<T> yanında başqa səhv', 'src/g.ts', 'n = 1 << 2;', 'n = 1 << ;', 'pozuq'], ['ts: .d.ts yazılışı adi .ts-də pozuqdur', 'src/t.ts', 'enum Hal', 'export const V: string;\nenum Hal', 'pozuq'],
  ['cs: ternardakı mötərizə itib', 'cs/A.cs', '"z")}', '"z"}', 'pozuq'], ['cs: indeksdəki mötərizə itib', 'cs/B.cs', '1 : 0]', '1 : 0', 'pozuq'], ['cs: $$ yerindəki mötərizə itib', 'cs/C.cs', '{{v}}', '{{(v}}', 'pozuq'] ];
const kok = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-pozuq-')); let sehv = 0; const de = (duz, ad, ek = '') => { if (!duz) sehv++; console.log((duz ? 'düz   ' : 'SƏHV  ') + ad + (duz ? '' : ' — ' + ek)); };
try { for (const [f, m] of Object.entries(F)) { fs.mkdirSync(path.dirname(path.join(kok, f)), { recursive: true }); fs.writeFileSync(path.join(kok, f), m); } const P = yukle(kok, { kes: false });
  const pz = [...P.O].filter(([, o]) => o.pozuq).map(([f, o]) => f + ': ' + o.pozuq[1]); de(!pz.length, `düz yazılan ${Object.keys(F).length} faylın heç biri pozuq sayılmır`, pz.join(' | '));
  for (const [ad, f, a, b, gozle] of D) { if (F[f].split(a).length !== 2) { de(false, ad, 'sınağın özü səhvdir: köhnə mətn bir dəfə olmalıdır'); continue; } const B = yazilmazdan(P, { [f]: F[f].replace(a, () => b) }), q = B.Q.find(x => x.nov === 'fayl pozuqdur'), hal = q ? 'pozuq' : B.bos ? 'bos' : 'deyisib'; de(hal === gozle && (gozle !== 'pozuq' || (q.agir === 3 && !B.bos)), `${ad} → ${gozle}`, `${hal} ${JSON.stringify(q ?? B.Q.map(x => x.metn)).slice(0, 200)}`); }
} finally { fs.rmSync(kok, { recursive: true, force: true }); }
console.log(sehv ? `POZUQ: ${sehv} səhv` : `POZUQ: ${D.length + 1} yoxlamanın hamısı düz`); process.exit(sehv ? 1 : 0);
