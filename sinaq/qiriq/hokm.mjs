// Hökmün GÜCÜ düzdürmü: düzgün dəyişiklikdə ✖ (dəqiq qırıq) çıxmamalı, yarımçıq dəyişiklikdə ✖ düz yeri göstərməlidir.
// Paketin öz nümunələri (bot, jurnal) yaddaşda dəyişdirilir, heç nə işə salınmır. İşlətmə: node sinaq/qiriq/hokm.mjs [--goster]
import '../ev.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { qur } from '../../lib/sebeke.mjs'; import { oxuHamisi } from '../../lib/layihe.mjs'; import { qiriqlar } from '../../lib/qiriq.mjs';
process.env.TOR_DIL ??= 'az';
const BURA = path.dirname(fileURLToPath(import.meta.url));
const yukle = ad => { const kok = path.join(BURA, '..', 'qarmaq', 'layihe', ad), F = {}; (function gez(q) { for (const e of fs.readdirSync(path.join(kok, q), { withFileTypes: true })) { if (e.name[0] === '.' || e.name === 'node_modules' || e.name === '__pycache__') continue; const y = q ? q + '/' + e.name : e.name; if (e.isDirectory()) gez(y); else F[y] = fs.readFileSync(path.join(kok, y), 'utf8'); } })(''); return F; };
const BOT = yukle('bot'), JURNAL = yukle('jurnal');
const d = (o, ...Z) => { const R = { ...o }; for (const [f, a, b] of Z) { if (a == null) { R[f] = b; continue; } if (!R[f]?.includes(a)) throw new Error(`nümunədə yoxdur: ${f}: ${a}`); R[f] = R[f].replace(a, b); } return R; };
const sebeke = F => qur(oxuHamisi(Object.entries(F).map(([yol, metn]) => ({ yol, metn }))), { fayllar: Object.keys(F) });

// hadisə adı: yayan, sayğac və qəlibli abunə
const YAY = ['src/services/notes.ts', "bus.emit('note.added'", "bus.emit('note.created'"], SAY = ['src/commands/system.ts', "'event:note.added'", "'event:note.created'"], ABUNE = ['src/services/search.ts', 'bus.on(`${kind}.added`, add', "bus.on(kind === 'note' ? 'note.created' : `${kind}.added`, add"];
// xəta kodu: dörd yerdə atılır, tərcümə açarı onunla qurulur («error.» + kod); panel.ts-dəki { error: 'not_found' } başqa şeydir (HTTP cavabı)
const KOD = ['src/commands/system.ts', 'src/services/expenses.ts', 'src/services/notes.ts', 'src/services/reminders.ts'].map(f => [f, "BotError('not_found'", "BotError('missing'"]), ACAR = ['az', 'en', 'ru'].map(l => [`dil/${l}.json`, '"error.not_found"', '"error.missing"']);
const XATIRLAT = [['src/services/reminders.ts', "emit('reminder.due'", "emit('reminder.fired'"], ['src/app.ts', "s.bus.on('reminder.due'", "s.bus.on('reminder.fired'"]];
const KOHNE_SINAQ = ['test/kohne.test.ts', null, "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\nimport { setup } from './helper.ts';\n\ntest('köhnə adla heç nə gəlmir', async () => {\n  const { bot } = setup();\n  const old: any[] = [];\n  bot.bus.on('reminder.due', (p: any) => void old.push(p));\n  await bot.tick();\n  assert.equal(old.length, 0);\n});\n"];
const IKI = Object.fromEntries(['a', 'b'].flatMap(m => [[`${m}/bus.js`, "import { EventEmitter } from 'node:events';\nexport const bus = new EventEmitter();\nexport const log = [];\n"], [`${m}/pub.js`, `import { bus } from './bus.js';\nexport function save${m.toUpperCase()}() { bus.emit('save', 1); }\n`], [`${m}/sub.js`, `import { bus, log } from './bus.js';\nexport function listen${m.toUpperCase()}() { bus.on('save', (x) => log.push(x)); }\n`]]));
const MARSRUT = ['src/web/panel.ts', "'GET /panel': panel", "'GET /dashboard': panel"], KECID = ['src/commands/system.ts', "}/panel?user=", "}/dashboard?user="];
const YER = ['sablon/panel.html', '{{notes.count}}', '{{notes.total}}'], DOLDURAN = ['src/web/panel.ts', "'notes.count'", "'notes.total'"];
const YUK = ['src/services/expenses.ts', 'text: expense.memo,', 'memo: expense.memo,'], DINLE = ['src/services/search.ts', "payload.text ?? ''", "(kind === 'expense' ? payload.memo : payload.text) ?? ''"];
const QELIB = ['src/services/stats.ts', 'this.#bump(`event:${event.name}`, 1)', 'this.#bump(`evt:${event.name}`, 1)'], OXUYAN = [['src/commands/system.ts', "'event:message.in'", "'evt:message.in'"], ['src/commands/system.ts', "'event:note.added'", "'evt:note.added'"]];
const TEK_DINLE = ['src/services/search.ts', 'bus.on(`${kind}.added`, add, { priority: 5 });', "bus.on(`${kind}.added`, add, { priority: 5 }); if (kind === 'note') bus.on('note.created', add);"];
const SABLON = ['asagi_bal', 'borc', 'gecikme', 'qayib'].map(s => [`jurnal/sablon/bildiris_${s}.txt`, '$mekteb, $telefon', '$mekteb, $elaqe_nomresi']);

// [ad, layihə, dəyişiklik, gözlənən]: var3 — ✖ bu yerləri göstərməlidir; yox3 — ✖ bu yerləri göstərməməlidir ('*' — heç bir ✖ olmamalıdır);
// var2 — «!» bu yerləri göstərməlidir; sus — bu yerlər nə ✖, nə «!» ilə göstərilməməlidir ('*' — ümumiyyətlə ciddi xəbər olmamalıdır)
const L = [
  ['hadisə adı: yayan, sayğac və qəlibli abunə birlikdə dəyişir — sınaqdakı öz şini günahsızdır', BOT, [YAY, SAY, ABUNE], { sus: ['*'] }],
  ['hadisə adı: yalnız yayan dəyişir, qəlibli abunə yeni ada çatmır', BOT, [YAY], { var3: ['src/services/search.ts#SearchIndex'] }],
  ['xəta kodu və onunla qurulan tərcümə açarı birlikdə dəyişir — başqa sahənin dəyəri ✖ deyil', BOT, [...KOD, ...ACAR], { yox3: ['*'], var2: ['src/web/panel.ts#createWeb.handle'], sus: ['src/core/', 'dil/'] }],
  ['xəta kodu dəyişir, tərcümə açarı köhnə qalır — ✖ açarı göstərir, panel.ts-i yox', BOT, KOD, { var3: ['dil/az.json#error.not_found', 'dil/en.json#error.not_found', 'dil/ru.json#error.not_found'], yox3: ['src/web/panel.ts'] }],
  ['export sözü silinir, funksiya faylda qalır — onu alan yerlər qırılır', BOT, [['src/store/schema.ts', 'export function nextId(', 'function nextId(']], { var3: ['src/services/notes.ts', 'src/services/expenses.ts', 'src/services/reminders.ts', 'src/ai/planner.ts'] }],
  ['export sözü ayrıca sətrə köçür — heç nə qırılmır', BOT, [['src/store/schema.ts', 'export function nextId(', 'export { nextId };\nfunction nextId(']], { sus: ['*'] }],
  ['hadisə adı hər yerdə dəyişir, köhnə adı yalnız sınaq dinləyir — ✖ yox, «!»', BOT, [...XATIRLAT, KOHNE_SINAQ], { yox3: ['*'], var2: ['test/kohne.test.ts'] }],
  ['hadisə adı: yalnız yayan dəyişir, dinləyən köhnə adda qalır', BOT, [XATIRLAT[0]], { var3: ['src/app.ts#createBot.on reminder.due'] }],
  ['marşrut açarı dəyişir, botun verdiyi keçid köhnə ünvanda qalır', BOT, [MARSRUT], { var3: ['src/commands/system.ts#systemCommands.run'] }],
  ['marşrut açarı və keçid birlikdə dəyişir — sınaqlardan başqa heç kim günahkar deyil', BOT, [MARSRUT, KECID], { yox3: ['*'], sus: ['src/'] }],
  ['şablondakı nöqtəli yer adı dəyişir, dolduran kod köhnə açarı verir', BOT, [YER], { var3: ['src/web/panel.ts#createWeb.panel'] }],
  ['şablondakı nöqtəli yer adı və dolduran açar birlikdə dəyişir', BOT, [YER, DOLDURAN], { sus: ['*'] }],
  ['hadisə yükündə sahənin adı dəyişir, dinləyən köhnəni oxuyur — «!»', BOT, [YUK], { yox3: ['*'], var2: ['src/services/search.ts#SearchIndex.attach'] }],
  ['hadisə yükündə sahə və onu oxuyan dinləyən birlikdə dəyişir', BOT, [YUK, DINLE], { sus: ['src/services/search.ts'] }],
  ['ad qəlibi dəyişir (`event:${ad}` → `evt:${ad}`), köhnə qəlibə düşən adı oxuyan qalır', BOT, [QELIB], { var3: ['src/commands/system.ts#systemCommands.run'] }],
  ['ad qəlibi və onu oxuyan yerlər birlikdə dəyişir', BOT, [QELIB, ...OXUYAN], { sus: ['*'] }],
  ['yeni ad dinlənir, onu isə heç kim yaymır (oxşarı yayılır) — «!»', BOT, [TEK_DINLE], { yox3: ['*'], var2: ['src/services/search.ts#SearchIndex.attach'] }],
  ['yeni ad dinlənir və yayılır — xəbər yoxdur', BOT, [TEK_DINLE, YAY, SAY], { sus: ['*'] }],
  ['iki ayrı şin: biri həm verən, həm dinləyən tərəfi ilə yeni ada keçir — o biri ✖ deyil', IKI, [['a/pub.js', "'save'", "'saved'"], ['a/sub.js', "'save'", "'saved'"]], { yox3: ['*'] }],
  ['iki ayrı şin: yalnız verən tərəf yeni ada keçir — xəbər olmalıdır', IKI, [['a/pub.js', "'save'", "'saved'"]], { var2: [''] }],
  ['şablondakı yer adı və onu dolduran kod birlikdə dəyişir — hələ oxunan ayar açarı günahsızdır', JURNAL, [...SABLON, ['jurnal/xidmet/bildiris.py', '"telefon": mekteb["telefon"]', '"elaqe_nomresi": mekteb["telefon"]']], { sus: ['*'] }],
  ['şablondakı yer adı dəyişir, onu dolduran kod köhnə adı verir', JURNAL, SABLON, { var2: ['jurnal/xidmet/bildiris.py'] }],
];
let duz = 0; const goster = process.argv.includes('--goster');
for (const [ad, F, Z, G] of L) {
  const Y = d(F, ...Z), Q = qiriqlar(sebeke(F), sebeke(Y), Object.keys(Y).filter(f => Y[f] !== F[f])).filter(q => q.agir > 1), k3 = Q.filter(q => q.agir === 3).flatMap(q => q.kim), k2 = Q.filter(q => q.agir === 2).flatMap(q => q.kim), var_ = (K, y) => K.some(k => k.startsWith(y));
  const sehv = [...(G.var3 ?? []).filter(y => !var_(k3, y)).map(y => '✖ yoxdur: ' + y), ...(G.yox3 ?? []).filter(y => (y === '*' ? k3.length : var_(k3, y))).map(y => 'artıq ✖: ' + y), ...(G.var2 ?? []).filter(y => !var_(k2, y)).map(y => '! yoxdur: ' + y), ...(G.sus ?? []).filter(y => (y === '*' ? Q.length : var_([...k3, ...k2], y))).map(y => 'artıq xəbər: ' + y)];
  if (!sehv.length) duz++; if (sehv.length || goster) console.log((sehv.length ? 'SƏHV: ' : '  + ') + ad + sehv.map(s => '\n      → ' + s).join('') + Q.map(q => `\n      ${q.agir} ${q.nov}: ${q.metn} ⟵ ${q.kim.join(', ')}`).join(''));
}
console.log(`${duz} / ${L.length} düz`); process.exitCode = duz === L.length ? 0 : 1;
