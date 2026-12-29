// Neyron Xəritənin ümumi oxuyucusu: JavaScript və Python-dan başqa bütün dillər. oxu(yol, metn) → Oxu (sened/QURULUS.md): sinxron, xəta atmır, kodu işlətmir.
// Hissələri: oxu-leks (sözlər, gizli süzgəc) · oxu-kod (mötərizəli dillər) · oxu-rb (Ruby) · oxu-emr (shell, Docker, Make) · oxu-data (SQL, JSON, YAML, .env, sənəd) · oxu-html (HTML, şablon, CSS).
// İdxal qeydi: ünvanı dəqiq bilinməyən daxili idxal (Go paketi, Kotlin, PHP, Rust modulu, C #include) yerliAd-ı '' ilə yazılır, xariciAd-da ad qalır: şəbəkə onda adı layihə üzrə axtarır, itirmir.
import { yigan, setirSay } from './oxu-leks.mjs';
import { kodOxu } from './oxu-kod.mjs';
import { rbOxu } from './oxu-rb.mjs';
import { shOxu, dockerOxu, makeOxu } from './oxu-emr.mjs';
import { sqlOxu, jsonOxu, yamlOxu, tomlOxu, envOxu, mdOxu } from './oxu-data.mjs';
import { htmlOxu, cssOxu, jsAlt } from './oxu-html.mjs';

// uzantı (və ya uzantısız faylın kiçik hərflə adı) → dil
export const DILLER = { '.go': 'go', '.java': 'java', '.kt': 'kt', '.kts': 'kt', '.cs': 'cs', '.csx': 'cs', '.php': 'php', '.phtml': 'php', '.rb': 'rb', '.rake': 'rb', '.gemspec': 'rb', '.ru': 'rb', '.rs': 'rs', '.swift': 'swift', '.c': 'c', '.h': 'cpp', '.cc': 'cpp', '.cpp': 'cpp', '.cxx': 'cpp', '.hpp': 'cpp', '.hh': 'cpp', '.hxx': 'cpp', '.ino': 'cpp', '.dart': 'dart', '.sh': 'sh', '.bash': 'sh', '.zsh': 'sh', '.ksh': 'sh', '.ps1': 'ps1', '.psm1': 'ps1', '.psd1': 'ps1',
  '.sql': 'sql', '.html': 'html', '.htm': 'html', '.xhtml': 'html', '.vue': 'vue', '.svelte': 'svelte', '.jinja': 'html', '.jinja2': 'html', '.j2': 'html', '.njk': 'html', '.twig': 'html', '.liquid': 'html', '.hbs': 'html', '.handlebars': 'html', '.mustache': 'html', '.tmpl': 'html', '.tpl': 'html', '.eml': 'html', '.gohtml': 'html', '.ejs': 'html', '.erb': 'html', '.css': 'css', '.scss': 'css', '.sass': 'css', '.less': 'css', '.pcss': 'css',
  '.json': 'json', '.jsonc': 'json', '.json5': 'json', '.webmanifest': 'json', '.yaml': 'yaml', '.yml': 'yaml', '.toml': 'toml', '.ini': 'ini', '.cfg': 'ini', '.conf': 'ini', '.editorconfig': 'ini', '.properties': 'properties', '.env': 'env', '.md': 'md', '.mdx': 'md', '.markdown': 'md', '.txt': 'txt', '.dockerfile': 'docker', '.mk': 'make', dockerfile: 'docker', containerfile: 'docker', makefile: 'make', gnumakefile: 'make', rakefile: 'rb', gemfile: 'rb', guardfile: 'rb', podfile: 'rb', fastfile: 'rb' };
const GIZLI_UZ = /\.(pem|key|pfx|p12|p8|crt|cer|der|csr|jks|keystore|bks|kdbx|kdb|ppk|gpg|pgp|asc|ovpn|mobileprovision|token|secret)$|(^|[\\/])(id_(rsa|dsa|ecdsa|ed25519)(\.pub)?|\.netrc|\.pgpass|\.npmrc|\.pypirc|\.htpasswd|credentials|secrets?\.(json|ya?ml|toml)|service[-_]?account[\w-]*\.json|client_secret[\w.-]*\.json|\.git-credentials)$/i;
const KILID = /(^|[\\/])(package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.ya?ml|composer\.lock|go\.sum|packages\.lock\.json|pubspec\.lock|Podfile\.lock|[^\\/]*\.lock|[^\\/]*\.lockb|[^\\/]*\.lock\.json|[^\\/]*\.min\.(css|json))$/i;
const DATA = new Set(['json', 'yaml', 'toml', 'ini', 'properties', 'env', 'txt', 'md']), DATA_HEDD = 400 * 1024;

export function dilTap(yol) { const ad = yol.split(/[\\/]/).pop().toLowerCase(); if (/^\.env(\.|$)|\.env$|^\.envrc$/.test(ad)) return 'env'; if (/^(dockerfile|containerfile)(\.|$)/.test(ad)) return 'docker'; if (/^makefile(\.|$)/.test(ad)) return 'make'; if (DILLER[ad]) return DILLER[ad]; const k = ad.lastIndexOf('.'); return k < 0 ? null : DILLER[ad.slice(k)] ?? (/^\.([cm]?[jt]sx?)$/.test(ad.slice(k)) ? 'js' : /^\.pyi?$/.test(ad.slice(k)) ? 'py' : null); }
const sablon = (yol, metn) => { const a = yol.toLowerCase(); if (/\.vue$/.test(a)) return 'vue'; if (/\.svelte$/.test(a)) return 'svelte'; if (/\.ejs$/.test(a)) return 'ejs'; if (/\.erb$/.test(a)) return 'erb'; if (/\.(j2|jinja2?|njk|twig|liquid)$/.test(a)) return 'jinja'; if (/\.(hbs|handlebars|mustache)$/.test(a)) return 'hbs'; if (/\{%/.test(metn)) return 'jinja'; if (/<%[=_-]?\s/.test(metn) && /\.html?$/.test(a)) return /<%[=-]?\s*(end|@|\w+\s+do\b)/.test(metn) ? 'erb' : 'ejs'; return 'html'; };
const bos = (yol, metn, dil, sebeb) => { const Y = yigan(yol, metn, dil); if (sebeb) Y.KOR.push([1, sebeb]); return Y.bitir(); };

function oxu1(yol, metn, dil) { switch (dil) {
  case 'php': if (/\.blade\.php$/i.test(yol)) return htmlOxu(yol, metn, 'html', 'blade'); { const o = kodOxu(yol, metn, 'php'); const q = metn.replace(/<\?(?:php\b|=)?[\s\S]*?(?:\?>|$)/g, ''); if (/<[A-Za-z][\w-]*[\s>]/.test(q)) { delete o.iz; return qatPhp(yol, metn, o); } return o; }
  case 'rb': return rbOxu(yol, metn); case 'sh': return shOxu(yol, metn); case 'docker': return dockerOxu(yol, metn); case 'make': return makeOxu(yol, metn); case 'sql': return sqlOxu(yol, metn);
  case 'json': return jsonOxu(yol, metn); case 'yaml': return yamlOxu(yol, metn); case 'toml': case 'ini': case 'properties': return tomlOxu(yol, metn, dil); case 'env': return envOxu(yol, metn); case 'txt': if (metn.length < 60000 && /\$\{?[A-Za-z_]\w+|\{\{?\s*[A-Za-z_][\w.]*\s*\}|%\([A-Za-z_]\w*\)s/.test(metn)) return htmlOxu(yol, metn, 'html', /\{%/.test(metn) ? 'jinja' : 'html'); // doldurma yeri olan mətn — şablondur
  case 'md': return mdOxu(yol, metn, dil);
  case 'html': case 'vue': case 'svelte': return htmlOxu(yol, metn, dil, sablon(yol, metn)); case 'css': return cssOxu(yol, metn, /\.(scss|sass|less)$/i.test(yol) ? 'scss' : 'css'); case 'js': return jsAlt(yol, metn);
  default: return kodOxu(yol, metn, dil); } }
// PHP + HTML: kod hissələri əsasdır, elementlər yanına qoyulur
function qatPhp(yol, metn, o) { const h = htmlOxu(yol, metn, 'php', 'php'), d = o.h.length; const M = k => (k ? k + d - 1 : 0); for (const [k, z] of h.h.entries()) if (k) o.h.push({ ...z, ata: M(z.ata) }); for (const z of h.r) o.r.push([M(z[0]), ...z.slice(1)]); o.i.push(...h.i); o.kor.push(...h.kor); return o; }

export function oxu(yol, metn) {
  yol = String(yol); const dil0 = dilTap(yol), ad = yol.split(/[\\/]/).pop();
  if (GIZLI_UZ.test(yol) && dil0 !== 'env') return { dil: dil0 ?? 'gizli', h: [{ ad, nov: 'fayl', a: 1, b: 1, ata: -1, hes: '', say: 0 }], r: [], i: [], x: [], kor: [[1, 'gizli fayl: oxunmur']] };
  metn = typeof metn === 'string' ? metn : metn == null ? '' : String(metn); let dil = dil0;
  if (!dil && metn.startsWith('#!')) { const m = metn.slice(0, 80).match(/\b(bash|sh|zsh|ksh|dash|ruby|php|pwsh|node|python3?)\b/); if (m) dil = { ruby: 'rb', php: 'php', pwsh: 'ps1', node: 'js', python: 'py', python3: 'py' }[m[1]] ?? 'sh'; }
  try { if (!dil) return bos(yol, metn, 'metn'); if (KILID.test(yol)) return bos(yol, metn, dil, 'kilid faylı: oxunmur'); if (DATA.has(dil) && metn.length > DATA_HEDD) return bos(yol, metn, dil, 'böyük data: oxunmur'); if (metn.includes('\0')) return bos(yol, '', dil, 'mətn deyil'); if (metn.charCodeAt(0) === 0xFEFF) metn = metn.slice(1); if (metn.includes('\r')) metn = metn.replace(/\r\n/g, '\n').replace(/\r/g, '\n'); return oxu1(yol, metn, dil); }
  catch (e) { return { dil: dil ?? 'metn', h: [{ ad, nov: 'fayl', a: 1, b: setirSay(metn), ata: -1, hes: '', say: 0 }], r: [], i: [], x: [], kor: [[1, 'oxunmadı: ' + e.message]] }; }
}
