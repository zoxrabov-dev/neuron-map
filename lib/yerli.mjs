// Bu kompüterə aid iki şey: gizli açar (~/.tor/acar, layihədən kənarda) və layihənin «burada qoşulub» nişanı.
// .tor/ qovluğu layihə ilə birlikdə yad adamdan gələ bilər (klon, arxiv): qarmaq yalnız bu kompüterdə `tor qos` edilmiş layihəyə inanır.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
process.env.NoDefaultCurrentDirectoryInExePath ??= '1'; // Windows proqramı əvvəl cari qovluqda axtarır: yad layihənin kökündəki git.exe və ya python.exe işə düşməsin
// Proqramın tam yolu yalnız PATH-dakı mütləq qovluqlardan götürülür: nə cari qovluq, nə də layihənin içi
const YOL = new Map(); export function proqram(ad, kok = process.env.TOR_IS_KOK || process.cwd()) { if (path.isAbsolute(ad)) return ad; const k = path.resolve(kok).toLowerCase(), q = ad + '\0' + k; if (YOL.has(q)) return YOL.get(q); let t = null; const P = process.env[Object.keys(process.env).find(x => x.toUpperCase() === 'PATH') ?? 'PATH'] ?? '', S = process.platform === 'win32' ? [ad + '.exe', ad + '.com'] : [ad];
  for (const d of P.split(path.delimiter).map(x => x.replace(/^"|"$/g, ''))) { if (!d || !path.isAbsolute(d) || (path.resolve(d).toLowerCase() + path.sep).startsWith(k + path.sep)) continue; for (const x of S) { const f = path.join(d, x); try { if (fs.statSync(f).isFile() || fs.lstatSync(f).isSymbolicLink()) { t = f; break; } } catch { try { if (fs.lstatSync(f).isSymbolicLink()) { t = f; break; } } catch { /* burada yoxdur */ } } } if (t) break; } YOL.set(q, t); return t; }
// Yad arxivdəki .git/config əmr işlətdirə bilər (textconv, fsmonitor, imza yoxlaması, uzaq anbar): hamısı bağlıdır, şəbəkəyə çıxış da yoxdur
const GIT = ['-c', 'core.quotepath=off', '-c', 'core.fsmonitor=false', '-c', 'log.showSignature=false', '-c', 'core.hooksPath=' + (process.platform === 'win32' ? 'NUL' : '/dev/null'), '-c', 'core.sshCommand=', '-c', 'diff.external=', '-c', 'core.pager='], GIT_ENV = { GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: 'none', GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0' };
// Eyni əmrdə də qovluq sonradan anbara çevrilə bilər. Mənfi cavabı yadda saxlamırıq.
// .git həm qovluq, həm iş ağacına işarə edən fayl ola bilər. HEAD çılpaq anbarı da əhatə edir.
function anbarOlaBiler(kok) {
  if (process.env.GIT_DIR || process.env.GIT_WORK_TREE || process.env.GIT_COMMON_DIR || process.env.GIT_INDEX_FILE) return true;
  try {
    for (const bas of new Set([path.resolve(kok), fs.realpathSync.native(kok)])) {
      for (let d = bas; ; d = path.dirname(d)) {
        if (fs.lstatSync(path.join(d, ".git"), { throwIfNoEntry: false }) || fs.lstatSync(path.join(d, "HEAD"), { throwIfNoEntry: false })) return true;
        if (d === path.dirname(d)) break;
      }
    }
    return false;
  } catch { return true; } // İcazə və ya yol xətasını Git özü yoxlasın.
}
export const git = (kok, a, enCox = 1 << 29, giris = undefined, vaxt = undefined) => {
  if (/^(?:ls-files|check-ignore|rev-parse|log|cat-file)$/.test(a[0]) && !anbarOlaBiler(kok)) return { status: 128, stdout: giris === undefined ? "" : Buffer.alloc(0) };
  const g = proqram('git', kok); return g ? spawnSync(g, [...GIT, ...(a[0] === 'log' ? ['log', '--no-textconv', '--no-ext-diff', '--no-show-signature', ...a.slice(1)] : a)], { cwd: kok, encoding: giris === undefined ? 'utf8' : 'buffer', input: giris === undefined ? undefined : Buffer.from(giris), maxBuffer: enCox, timeout: vaxt, windowsHide: true, env: { ...process.env, ...GIT_ENV } }) : { status: 1, stdout: '' }; };
// .tor/ özü və ya içindəki fayl başqa yerə aparan keçiddirsə, ora yazmaq olmaz
export const kecid = kok => { const t = path.join(kok, '.tor'); try { if (fs.lstatSync(t).isSymbolicLink()) return '.tor'; for (const e of fs.readdirSync(t, { withFileTypes: true, recursive: true })) if (e.isSymbolicLink()) return path.relative(kok, path.join(e.parentPath, e.name)).replace(/\\/g, '/'); } catch { /* .tor hələ yoxdur */ } return null; };
let A = null; const ev = () => process.env.TOR_EV || path.join(os.homedir(), '.tor');
export function acar() { if (A) return A; const f = path.join(ev(), 'acar'), oxu = () => { try { const b = fs.readFileSync(f); return b.length >= 32 ? b : null; } catch { return null; } }; if ((A = oxu())) return A;
  try { fs.mkdirSync(ev(), { recursive: true, mode: 0o700 }); fs.writeFileSync(f, randomBytes(32), { flag: 'wx', mode: 0o600 }); } catch { /* başqa proses elə indi yazıb və ya yer bağlıdır */ } if (!(A = oxu())) throw new Error(`TOR · açar yazılmır və ya xarabdır: «${f}». Qovluğa yazmaq icazəsini yoxla`); return A; } // təxmin oluna bilən ehtiyat açar yoxdur
// açarsız geri tapılmayan qısa iz: eyni mətn — eyni iz
export const imza = (s, n = 8) => createHmac('sha256', acar()).update(s).digest('hex').slice(0, n);
const yer = kok => { let k = path.resolve(kok); try { k = fs.realpathSync.native(k); } catch { /* olduğu kimi */ } return process.platform === 'win32' ? k.toLowerCase() : k; }, fayl = kok => path.join(kok, '.tor', '5-yaddas', 'yerli');
// layihə qovluğundan gələn fayl yalnız adi fayldırsa və həddə sığırsa oxunur: keçid, cihaz (/dev/zero), boru aləti çökdürməsin. Oxunan həcm faylın elan etdiyi ölçüdən artıq olmur (/proc)
export function duzOxu(f, hedd = 16 * 1024 * 1024) { let fd; try { fd = fs.openSync(f, fs.constants.O_RDONLY | (fs.constants.O_NONBLOCK ?? 0)); const s = fs.fstatSync(fd); if (!s.isFile() || s.size > hedd) return null; const b = Buffer.alloc(s.size); let n = 0, k; while (n < s.size && (k = fs.readSync(fd, b, n, s.size - n, n))) n += k; return b.subarray(0, n); } catch { return null; } finally { if (fd !== undefined) fs.closeSync(fd); } }
// layihə faylı üçün: həqiqi yolu da layihənin içində olmalıdır. Oxunmursa null
export const icOxu = (kok, f, hedd) => { try { const k = fs.realpathSync.native(kok), r = fs.realpathSync.native(path.resolve(kok, f)); return r.startsWith(k.endsWith(path.sep) ? k : k + path.sep) ? duzOxu(r, hedd) : null; } catch { return null; } };
export const yerliYaz = kok => { fs.mkdirSync(path.dirname(fayl(kok)), { recursive: true }); fs.writeFileSync(fayl(kok), imza('yer\0' + yer(kok), 32)); };
export const yerlidir = kok => { try { return String(icOxu(kok, '.tor/5-yaddas/yerli', 4096) ?? '').trim() === imza('yer\0' + yer(kok), 32); } catch { return false; } };
// «bu layihə üçün möhürlü yaddaş yazılıb» qeydi torun öz evində (layihədən kənarda) saxlanır: bundan sonra .tor/-da açıq mətnli yaddaş nə möhürlənir, nə də ona inanılır
const muhurYeri = kok => path.join(ev(), 'muhurlu', imza('muhur\0' + yer(kok), 32));
export const muhurVar = kok => fs.existsSync(muhurYeri(kok));
export const muhurYaz = kok => { const f = muhurYeri(kok); if (fs.existsSync(f)) return; fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 }); fs.writeFileSync(f, '', { mode: 0o600 }); };
// .tor/-dakı yaddaş bu kompüterin açarı ilə şifrələnir (AES-256-GCM): qovluq kənara düşsə, süzgəcdən qaçan parol da oxunmur. Açıq qalan: xəritə, ayar, qaydalar
const NISAN = Buffer.from('TOR1'), sifreAcari = () => createHmac('sha256', acar()).update('yaddas').digest();
export const bagla = s => { if (process.env.TOR_ACIQ === '1') return Buffer.from(s); const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', sifreAcari(), iv), b = Buffer.concat([c.update(s, 'utf8'), c.final()]); return Buffer.concat([NISAN, iv, c.getAuthTag(), b]); };
export const ac = b => { if (!b.subarray(0, 4).equals(NISAN)) return b.toString('utf8'); const d = createDecipheriv('aes-256-gcm', sifreAcari(), b.subarray(4, 16)); d.setAuthTag(b.subarray(16, 32)); return Buffer.concat([d.update(b.subarray(32)), d.final()]).toString('utf8'); };
// Layihənin yaddaşı (xəritə keşi, dayaq, imtahan, tarixçə …) yalnız bu kompüterin möhürü ilə oxunur: möhürsüz (açıq mətn) və ya başqa açarla yazılmış fayl yoxdur sayılır. `ac` — qarmağın özünün açıq yazdığı sessiya faylları üçün
export const acMohurlu = b => { if (process.env.TOR_ACIQ !== '1' && !b.subarray(0, 4).equals(NISAN)) throw new Error('möhürsüz fayl'); return ac(b); };
// sətir-sətir artan jurnal: hər sətir ayrıca şifrələnir
export const setirBagla = s => (process.env.TOR_ACIQ === '1' ? s : bagla(s).toString('base64')) + '\n';
export const setirAc = l => { try { return process.env.TOR_ACIQ === '1' && l.startsWith('{') ? l : acMohurlu(Buffer.from(l, 'base64')); } catch { return '{"deyisen":[],"pozulan":[]}'; } }; // yad sətir boş qeyd sayılır: qalan tarixçə itmir
