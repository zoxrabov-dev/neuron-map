// `birles A [B]`: iki budaq kənarda, müvəqqəti qovluqda birləşdirilir. Hərəsi təkbaşına keçən iki iş birlikdə pozula bilər: git mətnin toqquşmasını görür, mənanı yox.
// Layihənin faylları, budaqları və git anbarı dəyişmir: yeni obyektlər ayrıca müvəqqəti anbara yazılır, süzgəc və qarmaq işə düşmür.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { proqram } from './yerli.mjs'; import { yukle, oxuJson } from './layihe.mjs'; import { yaziBax } from './yazi.mjs'; import { qiriqYaz } from './cap.mjs'; import { sinaqTap, islet, pythonSec } from './sinaq.mjs'; import { nusxeSil, qaliqSil } from './imtahan.mjs'; import { gez } from './gez.mjs';
const BOS = process.platform === 'win32' ? 'NUL' : '/dev/null', ID = /^[0-9a-f]{40}([0-9a-f]{24})?$/;
class Dayan extends Error { constructor(metn, kod = 3) { super(metn); this.kod = kod; } }
// Windows-da yazıla bilməyən və ya başqa yerə düşən ad qəbul edilmir
export const adYaxsi = f => f.length <= 1024 && !/[\x00-\x1f\x7f\\:*?"<>|]/.test(f) && f.split('/').every(p => p && !/[. ]$/.test(p) && !/^(\.git|\.tor|con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(p));
function ac(git, agac, d) {
  const L = git(['ls-tree', '-rz', '--full-tree', agac]).toString('utf8').split('\0').filter(Boolean), V = new Set(), F = [];
  for (const l of L) { const m = l.match(/^(\d{6}) (\w+) ([0-9a-f]+)\t(.+)$/s); if (!m || m[2] !== 'blob' || m[1] === '120000') throw new Dayan(`Budaqda keçid və ya alt-layihə var, birgə yoxlama onu aça bilmir: «${m?.[4] ?? '?'}»`); if (/^\.tor\//.test(m[4])) continue; const k = m[4].normalize('NFC').toLowerCase(); if (!adYaxsi(m[4]) || V.has(k)) throw new Dayan(`Fayl adı hər sistemdə açılmır: «${m[4]}»`); V.add(k); F.push([m[3], m[4], m[1] === '100755']); }
  const B = git(['cat-file', '--batch'], F.map(x => x[0]).join('\n') + '\n'); let i = 0;
  for (const [id, f, icra] of F) { const n = B.indexOf(10, i), [a, nov, boy] = B.subarray(i, n).toString().split(' '); if (a !== id || nov !== 'blob') throw new Dayan('Git cavabı natamamdır'); const h = path.join(d, f); fs.mkdirSync(path.dirname(h), { recursive: true }); fs.writeFileSync(h, B.subarray(n + 1, n + 1 + +boy), { mode: icra ? 0o700 : 0o600 }); i = n + 1 + +boy + 1; }
  return F.map(x => x[1]);
}
const icinde = (ana, f) => { const i = path.relative(ana, f); return !path.isAbsolute(i) && i.split(path.sep)[0] !== '..'; };
// nüsxənin node_modules-i bütöv keçid deyil, hər ad ayrıca bağlanır: həqiqi yeri layihənin içində olan (işçi sahə paketi) nüsxədəki eyni yerə, qalanı əsl yerinə.
// Yoxsa paketin adı ilə birləşmiş kodun yerinə layihədəki kod işləyir. Keş qovluqları bağlanmır: sınaq ora yazır.
function modullar(kok, d, fayllar) {
  const K = fs.realpathSync(kok), qovluqlar = new Set(['']); for (const f of fayllar) { const p = f.split('/').slice(0, -1); for (let i = 1; i <= p.length && p[i - 1] !== 'node_modules'; i++) qovluqlar.add(p.slice(0, i).join('/')); }
  for (const q of qovluqlar) {
    const nm = path.join(kok, q, 'node_modules'), yeni = path.join(d, q, 'node_modules'); if (!fs.existsSync(nm) || fs.existsSync(yeni)) continue; const NM = fs.realpathSync(nm);
    const kocur = (m, y) => { fs.mkdirSync(y, { recursive: true }); for (const e of fs.readdirSync(m)) {
      if (/^\.(cache|vite|vite-temp|vitest)$/.test(e)) continue; const s = path.join(m, e), t = path.join(y, e); let r, qv; try { r = fs.realpathSync(s); qv = fs.statSync(r).isDirectory(); } catch { continue; }
      if (qv && (e.startsWith('@') || e === '.bin')) { kocur(s, t); continue; }
      const h = icinde(K, r) && !icinde(NM, r) && !path.relative(K, r).split(path.sep).includes('node_modules') ? path.join(d, path.relative(K, r)) : r;
      // Windows: qovluq üçün «junction» (icazə istəmir), fayl üçün surət
      if (qv) fs.symlinkSync(h, t, 'junction'); else if (process.platform !== 'win32' && fs.lstatSync(s).isSymbolicLink()) fs.symlinkSync(h, t); else fs.copyFileSync(r, t); } };
    kocur(nm, yeni);
  }
}
export function birlesdir(kok, a, b, { vaxt = 600_000, python } = {}) {
  python = pythonSec(kok, python); /* nüsxədə .venv yoxdur: tərcüməçi layihənin özündən götürülür */ qaliqSil(); const G = proqram('git', kok); if (!G) throw new Dayan('Git tapılmadı'); const Q = [], yeni = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), `tor-imtahan-${process.pid}-`)); Q.push(d); return d; };
  try {
    let env = { ...process.env, GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: 'none', GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0', GIT_NO_REPLACE_OBJECTS: '1' }; for (const k of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES']) delete env[k];
    const cagir = (x, giris) => spawnSync(G, ['-c', 'core.quotepath=off', '-c', 'core.hooksPath=' + BOS, '-c', 'core.fsmonitor=false', ...x], { cwd: kok, env, input: giris, windowsHide: true, maxBuffer: 1 << 29, timeout: 120_000 });
    const git = (x, giris) => { const r = cagir(x, giris); if (r.status !== 0 || r.error) throw new Dayan('Git işləmədi: ' + String(r.stderr ?? r.error?.message ?? '').trim().split('\n')[0]); return r.stdout; };
    const commit = x => { if (!x || x.startsWith('-') || /[\x00-\x20\x7f]/.test(x)) throw new Dayan(`Belə budaq yoxdur: «${x}»`, 1); const r = cagir(['rev-parse', '--verify', '--quiet', '--end-of-options', x + '^{commit}']), id = String(r.stdout).trim(); if (r.status !== 0 || !ID.test(id)) throw new Dayan(`Belə budaq yoxdur: «${x}»`, 1); return id; };
    if (cagir(['rev-parse', '--git-dir']).status !== 0) throw new Dayan('Bu qovluqda git tarixçəsi yoxdur'); const ust = String(git(['rev-parse', '--show-prefix'])).trim(); if (ust) throw new Dayan('Bu əmr yalnız git layihəsinin kökündə işləyir');
    const A = commit(a), B = commit(b);
    // yalnız commit-lər tutuşdurulur: işçi qovluqda yazılmamış dəyişiklik varsa, deyilir. status süzgəci işə salmasın deyə süzgəclər boşaldılır
    const suzgec = String(cagir(['config', '--name-only', '--get-regexp', '^filter\\..*\\.(clean|process|required)$']).stdout).split('\n').filter(Boolean).flatMap(k => ['-c', k + (k.endsWith('.required') ? '=false' : '=')]);
    const yazilmamis = git([...suzgec, 'status', '--porcelain', '--ignore-submodules=all', '--', '.', ':(exclude).tor']).length > 0, anbar = String(git(['rev-parse', '--path-format=absolute', '--git-path', 'objects'])).trim(); fs.mkdirSync(path.join(yeni(), 'o')); env = { ...env, GIT_OBJECT_DIRECTORY: path.join(Q[0], 'o'), GIT_ALTERNATE_OBJECT_DIRECTORIES: JSON.stringify(anbar) };
    const E = String(cagir(['merge-base', '--all', A, B]).stdout).trim().split('\n'); if (!ID.test(E[0])) throw new Dayan('Budaqların ortaq başlanğıcı yoxdur'); const e = E[0];
    if (e === A || e === B) return { hal: 'eyni', a, b, yazilmamis };
    const m = cagir(['merge-tree', '--write-tree', '--name-only', '--no-messages', '-z', A, B]), S = String(m.stdout).split('\0').filter(Boolean); if (m.status === 1) return { hal: 'toqqusma', a, b, yazilmamis, fayllar: [...new Set(S.slice(1))] }; if (m.status !== 0 || !ID.test(S[0])) throw new Dayan('Birləşmə hesablanmadı: git 2.38 və ya daha yenisi lazımdır');
    const ayar = oxuJson(kok, 'ayar', {}), hal = {}; for (const [ad, x] of [['e', e], ['a', A], ['b', B], ['ab', S[0]]]) { const d = yeni(), F = ac(git, x, d); fs.mkdirSync(path.join(d, '.tor'), { recursive: true }); fs.writeFileSync(path.join(d, '.tor', 'ayar.json'), JSON.stringify(ayar)); modullar(kok, d, F); hal[ad] = { d, S: yukle(d, { kes: false, tarixceli: false, oyrenilenli: false, yollu: false }).S }; }
    const agac = { e, a: A, b: B, ab: S[0] }, qayda = oxuJson(kok, 'qayda'), iz = q => q.nov + '\0' + q.metn, sin = (x, y) => yaziBax(hal[x].S, hal[y].S, String(git(['diff', '--name-only', '-z', '--no-renames', '--no-ext-diff', '--no-textconv', agac[x], agac[y]])).split('\0').filter(Boolean), { qayda, yungul: true }).Q;
    // hər budaqdan birləşmiş hala baxılır: birinin sildiyi adı o birinin YENİ kodu çağırırsa, ortaq başlanğıcdan bu görünmür
    const gorulen = new Set([...sin('e', 'a'), ...sin('e', 'b')].map(iz)), qiriq = [...sin('a', 'ab'), ...sin('b', 'ab')].filter(q => !gorulen.has(iz(q)) && gorulen.add(iz(q))).sort((p, q) => q.agir - p.agir);
    // sınaqlar üç halda: A, B və birləşmiş. Budağın özündə də düşən sınaq birləşmənin günahı deyil
    const islt = x => { const T = sinaqTap(hal[x].d, gez(hal[x].d).fayllar.map(f => f.yol), { icra: true }); if (!T.js.length && !T.py) return null; const h = islet(hal[x].d, T, { python, vaxt }); return { hal: h.hal, elave: T.tamEmr.length > 0, tam: !h.xeta && !h.islemedi.length && !h.bosFayl.size && !T.basqa, xeta: h.xeta ?? T.basqa }; };
    const a1 = islt('a'), b1 = islt('b'), c1 = islt('ab'); if (!c1) return { hal: 'sinaqsiz', a, b, yazilmamis, qiriq };
    const evvel = k => [a1, b1].some(x => x?.hal.get(k)?.kecdi === false), dusen = h => [...h.hal].filter(([k, x]) => !x.kecdi && !evvel(k)).map(x => x[0]); let D = dusen(c1), titrek = []; if (D.length) { const t = islt('ab'); titrek = D.filter(k => t.hal.get(k)?.kecdi); D = D.filter(k => !titrek.includes(k)); }
    // bir budağın sildiyi sınaq itmiş sayılmır: ortaq başlanğıcda olub, budaqların birində yoxdursa, silinib
    const faylda = (x, k) => fs.existsSync(path.join(hal[x].d, k.split(' :: ')[0])), iten = [...new Set([...(a1?.hal.keys() ?? []), ...(b1?.hal.keys() ?? [])])].filter(k => !c1.hal.has(k) && faylda('ab', k) && !(faylda('e', k) && (!(a1?.hal.has(k)) || !(b1?.hal.has(k)))));
    return { hal: D.length ? 'pozulur' : 'bitdi', a, b, yazilmamis, elave: !!c1.elave, qiriq, say: [a1?.hal.size ?? 0, b1?.hal.size ?? 0, c1.hal.size], dusen: D.map(k => [k, c1.hal.get(k).ad, (c1.hal.get(k).sehv ?? '').replace(/\s+/g, ' ')]), evvelden: [...c1.hal].filter(([k, x]) => !x.kecdi && evvel(k)).length, titrek, iten, tam: !!(a1 ?? { tam: true }).tam && !!(b1 ?? { tam: true }).tam && c1.tam };
  } finally { for (const d of Q) try { nusxeSil(d); } catch { /* növbəti işdə silinəcək */ } }
}
export default async function ({ kok, soz, bay, yaz, bit }) {
  const [a, b = 'HEAD'] = soz; if (!a || soz.length > 2) bit('Hansı budaqları birləşdirim? Məsələn: tor birles yeni-is  və ya  tor birles birinci ikinci');
  let r; try { r = birlesdir(kok, a, b, { vaxt: +(bay.vaxt ?? 600) * 1000, python: oxuJson(kok, 'ayar', {}).python }); } catch (e) { if (!(e instanceof Dayan)) throw e; bit('TOR · ' + e.message, e.kod); }
  const agir = r.qiriq?.some(q => q.agir === 3), kod = r.hal === 'toqqusma' || r.hal === 'pozulur' ? 1 : agir ? 2 : r.hal === 'sinaqsiz' || (r.hal === 'bitdi' && (!r.tam || r.titrek.length || r.iten.length || r.evvelden)) ? 3 : 0; process.exitCode = kod;
  if (bay.json) return yaz(JSON.stringify({ ...r, kod, qiriq: r.qiriq?.map(q => ({ guc: q.agir, nov: q.nov, ad: q.ad, metn: q.metn, yerler: q.kim })) }));
  yaz(`TOR · birgə yoxlama: «${r.a}» + «${r.b}» (layihənin özü dəyişmir)`);
  if (r.yazilmamis) yaz('Commit edilməmiş dəyişikliklər müqayisəyə daxil deyil.');
  if (r.hal === 'eyni') return yaz('Budaqlardan biri o birinin içindədir, birləşdirməyə bir şey yoxdur.');
  if (r.hal === 'toqqusma') { yaz(`TOQQUŞMA: ${r.fayllar.length} fayl, git özü birləşdirə bilmir`); for (const f of r.fayllar.slice(0, 8)) yaz(`  «${f}»`); return; }
  if (r.qiriq.length) { yaz('Hər budaq ayrılıqda düzdür, birlikdə əlaqə qırılır.'); yaz(qiriqYaz(r.qiriq)); }
  if (r.hal === 'sinaqsiz') return yaz('Tanınan sınaq yoxdur: yalnız əlaqələr yoxlandı.');
  yaz(`Sınaqlar: birinci budaq ${r.say[0]}, ikinci budaq ${r.say[1]}, birlikdə ${r.say[2]}`);
  if (r.dusen.length) { yaz(`BİRLİKDƏ POZULUR: ${r.dusen.length} sınaq. Ayrı-ayrı keçirdi, iki dəfə yoxlandı.`); for (const [, ad, sehv] of r.dusen.slice(0, 8)) yaz(`  ✖ «${ad.split(' > ').pop().slice(0, 80)}» — ${sehv}`.slice(0, 220)); }
  if (r.evvelden) yaz(`Budağın özündə də düşən sınaq: ${r.evvelden}. Bu, birləşmədən deyil.`); if (r.titrek.length) yaz(`Gah düşən, gah keçən sınaq: ${r.titrek.length}. Etibarlı deyil.`); if (r.iten.length) yaz(`Birləşəndə işləməyən sınaq: ${r.iten.length}`); if (!r.tam) yaz('Sınaqların hamısı işləmədi, nəticə natamamdır.'); if (r.elave) yaz('Layihənin sınaq əmri başqa addımlar da işlədir (tip yoxlaması, yığma): burada yalnız sınaqlar işlədi.');
  if (!kod) yaz('Birlikdə də hamısı keçdi. Birləşdirmək sizin qərarınızdır.');
}
