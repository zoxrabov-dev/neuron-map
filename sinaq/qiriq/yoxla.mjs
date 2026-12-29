// «Nə qırıldı» xəbəri düz yeri göstərirmi, düzgün dəyişiklikdə susurmu? Hər şey yaddaşda, heç nə işə salınmır. İşlətmə: node sinaq/qiriq/yoxla.mjs
import '../ev.mjs'; import { qur } from '../../lib/sebeke.mjs'; import { oxuHamisi } from '../../lib/layihe.mjs'; import { qiriqlar } from '../../lib/qiriq.mjs';
process.env.TOR_DIL ??= 'az';
const SEHIFE = '<!doctype html>\n<link rel="stylesheet" href="style.css">\n<ul id="slot-list" class="slots"></ul>\n<p id="message" class="message"></p>\n<script type="module" src="app.js"></script>\n';
const APP = "export async function yukle(doc = document) {\n  const list = doc.getElementById('slot-list');\n  list.textContent = '';\n}\nexport function yazildi(doc, ok) {\n  const m = doc.getElementById('message');\n  m.textContent = ok ? 'Yazıldı' : 'Alınmadı';\n  m.classList.toggle('message-error', !ok);\n}\n";
const USLUB = '.slots { display: flex; }\n.message { min-height: 1rem; }\n.message-error { color: red; }\n#slot-list { flex-wrap: wrap; }\n';
const WEB = { 'public/index.html': SEHIFE, 'public/app.js': APP, 'public/style.css': USLUB, 'test/page.test.js': "import test from 'node:test';\nimport { yukle } from '../public/app.js';\ntest('siyahı', () => { yukle({ getElementById: id => (id === 'slot-list' ? {} : null) }); });\n" };
const SXEM = 'CREATE TABLE products (\n  sku TEXT PRIMARY KEY,\n  name TEXT NOT NULL\n);\nCREATE TABLE moves (\n  sku TEXT NOT NULL,\n  quantity INTEGER NOT NULL,\n  reason TEXT NOT NULL\n);\n';
const BAZA = { 'schema.sql': SXEM, 'anbar/stock.py': "def move(con, sku, q, reason):\n    con.execute('INSERT INTO moves (sku, quantity, reason) VALUES (?, ?, ?)', (sku, q, reason))\n\n\ndef names(con):\n    return con.execute('SELECT sku, name FROM products').fetchall()\n" };
const DIL = { 'locales/az.json': '{\n  "save": "Yadda saxla",\n  "status": "Hal"\n}\n', 'src/text.js': "import L from '../locales/az.json' with { type: 'json' };\nexport const t = k => L[k] ?? k;\nexport function duymeler() { return [t('save'), t('status')]; }\n", 'src/item.js': "export function yarat() { return { status: 'new' }; }\nexport function etiket(item) { return item.status + '!'; }\n" };
const JURNAL = { 'src/store.js': "export function setir(b) { return [b.id, b.day, b.client].join('|'); }\n", 'src/report.js': "export function oxu(m) { return m.split('\\n').map(s => { const [id, day, client] = s.split('|'); return { id, day, client }; }); }\n" };
const AYAR = { 'config/app.json': '{\n  "port": 80,\n  "waitSeconds": 5\n}\n', 'src/config.js': "import fs from 'node:fs';\nexport const ayar = JSON.parse(fs.readFileSync(new URL('../config/app.json', import.meta.url), 'utf8'));\nexport function gozle() { return ayar.waitSeconds * 1000; }\n" };
const ICICE = { 'config/app.json': '{\n  "loan": {\n    "days": 14,\n    "max": 2\n  }\n}\n', 'src/config.js': "import fs from 'node:fs';\nconst ayar = JSON.parse(fs.readFileSync(new URL('../config/app.json', import.meta.url), 'utf8'));\nexport const setting = yol => yol.split('.').reduce((o, k) => o[k], ayar);\n", 'src/loans.js': "import { setting } from './config.js';\nexport function ver(gun) { return gun + setting('loan.days'); }\nexport function cem({ days, qiymet }) { return days * qiymet; }\nexport function hesab(gun) { return cem({ days: gun, qiymet: 2 }); }\n" };
const d = (o, ...Z) => { const R = { ...o }; for (const [f, a, b] of Z) { if (a == null) { R[f] = b; continue; } if (!R[f].includes(a)) throw new Error(`nümunədə yoxdur: ${f}: ${a}`); R[f] = R[f].replace(a, b); } return R; };
const sebeke = F => qur(oxuHamisi(Object.entries(F).map(([yol, metn]) => ({ yol, metn }))), { fayllar: Object.keys(F) });
// [ad, layihə, dəyişiklik, olmalı yerlər, olmamalı yerlər] — olmalı boşdursa, ciddi xəbər (✖ və !) ümumiyyətlə olmamalıdır
const L = [
  ['id yalnız səhifədə dəyişir', WEB, [['public/index.html', 'id="message"', 'id="note"']], ['public/app.js#yazildi:6'], ['public/style.css#.message']],
  ['id səhifədə və kodda düzgün dəyişir, sinif yerində qalır', WEB, [['public/index.html', 'id="message"', 'id="note"'], ['public/app.js', "getElementById('message')", "getElementById('note')"]], [], []],
  ['id dəyişir: həm kod, həm üslub qaydası gözləyir', WEB, [['public/index.html', 'id="slot-list"', 'id="times"']], ['public/app.js#yukle:2', 'public/style.css##slot-list'], ['public/style.css#.slots']],
  ['id hər yerdə düzgün dəyişir', WEB, [['public/index.html', 'id="slot-list"', 'id="times"'], ['public/app.js', "'slot-list'", "'times'"], ['public/style.css', '#slot-list', '#times'], ['test/page.test.js', "'slot-list'", "'times'"]], [], []],
  ['element silinir, kod onu axtarır', WEB, [['public/index.html', '<ul id="slot-list" class="slots"></ul>\n', '']], ['public/app.js#yukle:2'], []],
  ['sinif yalnız səhifədə dəyişir', WEB, [['public/index.html', 'class="slots"', 'class="saatlar"']], ['public/style.css#.slots'], ['public/app.js#yukle']],
  ['sinif səhifədə və üslubda dəyişir', WEB, [['public/index.html', 'class="slots"', 'class="saatlar"'], ['public/style.css', '.slots', '.saatlar']], [], []],
  ['sütun sxemdən çıxır, sorğu onu yazır', BAZA, [['schema.sql', ',\n  reason TEXT NOT NULL', '']], ['anbar/stock.py#move'], ['anbar/stock.py#names']],
  ['sütun sxemdən və sorğudan çıxır', BAZA, [['schema.sql', ',\n  reason TEXT NOT NULL', ''], ['anbar/stock.py', 'quantity, reason) VALUES (?, ?, ?)', 'quantity) VALUES (?, ?)'], ['anbar/stock.py', '(sku, q, reason))', '(sku, q))']], [], []],
  ['eyni adlı sütun başqa cədvəldən çıxır', BAZA, [['schema.sql', ',\n  name TEXT NOT NULL', '']], ['anbar/stock.py#names'], ['anbar/stock.py#move']],
  ['tərcümə açarı dəyişir, kod köhnəni çağırır', DIL, [['locales/az.json', '"save"', '"saxla"']], ['src/text.js#duymeler:3'], []],
  ['tərcümə açarı: eyni adlı sahə günahsızdır', DIL, [['locales/az.json', '"status"', '"veziyyet"']], ['src/text.js#duymeler:3'], ['src/item.js']],
  ['tərcümə açarı hər iki yerdə dəyişir', DIL, [['locales/az.json', '"save"', '"saxla"'], ['src/text.js', "t('save')", "t('saxla')"]], [], []],
  ['ayırıcı işarə yalnız yazanda dəyişir', JURNAL, [['src/store.js', "join('|')", "join(';')"]], ['src/report.js#oxu'], []],
  ['ayırıcı işarə hər iki tərəfdə dəyişir', JURNAL, [['src/store.js', "join('|')", "join(';')"], ['src/report.js', "split('|')", "split(';')"]], [], []],
  ['ayar açarı dəyişir, kod köhnəni oxuyur', AYAR, [['config/app.json', '"waitSeconds"', '"pause"']], ['src/config.js#gozle:3'], []],
  ['iç-içə ayar açarı hər yerdə dəyişir, eyni adlı parametr qalır', ICICE, [['config/app.json', '"days"', '"periodDays"'], ['src/loans.js', "'loan.days'", "'loan.periodDays'"]], [], []],
  ['iç-içə ayar açarı dəyişir, kod köhnəni oxuyur', ICICE, [['config/app.json', '"days"', '"periodDays"']], ['src/loans.js#ver:2'], []],
  ['.js faylında JSX pozuq sayılmır', AYAR, [['src/Duyme.js', null, 'export function Duyme({ ad }) { return <button>{ad}</button>; }\n']], [], []],
  ['.js faylı həqiqətən pozuqdur', AYAR, [['src/config.js', 'export function gozle() {', 'export function gozle( {']], ['src/config.js'], []],
  ['kodun oxumadığı JSON-da şərh', AYAR, [['alet.json', null, '{\n  // yığma\n  "a": 1\n}\n']], [], []],
  ['kodun oxuduğu JSON-a şərh yazılır', AYAR, [['config/app.json', '"port": 80,', '"port": 80, // port']], ['config/app.json'], []],
  ['kodun oxuduğu JSON-da artıq vergül', AYAR, [['config/app.json', '"waitSeconds": 5', '"waitSeconds": 5,']], ['config/app.json'], []],
];
let duz = 0; const goster = process.argv.includes('--goster'); for (const [ad, F, Z, olmali, olmamali] of L) { const Y = d(F, ...Z), Q = qiriqlar(sebeke(F), sebeke(Y), Object.keys(Y).filter(f => Y[f] !== F[f])).filter(q => q.agir > 1), kim = Q.flatMap(q => q.kim), iki = Q.filter((q, i) => Q.some((z, j) => j < i && z.ad === q.ad && z.kim.join() === q.kim.join())), ok = (olmali.length ? olmali.every(y => kim.some(k => k.startsWith(y))) : !Q.length) && !olmamali.some(y => kim.some(k => k.startsWith(y))) && !iki.length; if (ok) duz++; if (!ok || goster) console.log((ok ? '  + ' : 'SƏHV: ') + ad + Q.map(q => `\n      ${q.agir} ${q.nov}: ${q.metn} ⟵ ${q.kim.join(', ')}`).join('')); }
console.log(`${duz} / ${L.length} düz`); process.exitCode = duz === L.length ? 0 : 1;
