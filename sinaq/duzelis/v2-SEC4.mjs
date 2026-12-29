// SEC4 + secret-leak-fallback: kontekstinə görə parol olan dəyər (pwd / pass / requirepass, HTTP açar başlığı, k8s Secret,
// Python «password or "…"», C# avto-xassə) nişanla yazılır; adi dəyərlər gizlədilmir. İşlətmə: node sinaq/duzelis/v2-SEC4.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const kok = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')); process.env.TOR_EV = path.join(kok, 'ev'); process.env.TOR_DIL = 'az';
const TOR = path.join(import.meta.dirname, '..', '..', 'tor.mjs'); let ok = 0, sehv = 0;
const de = (sert, ad, iz = '') => { if (sert) { ok++; console.log('düz  ', ad); } else { sehv++; console.log('SƏHV ', ad, String(iz).slice(0, 600)); } };
try { const { oxuHamisi } = await import('../../lib/layihe.mjs'), J = (f, m) => JSON.stringify(oxuHamisi([{ yol: f, metn: m }]).get(f));
  const GIZLI = [['a.js', 'const PASS = "zqMaviA"; const pass = "zqMaviB";'], ['b.js', 'export const pwd = "zebrapwdqzv"; login("a", { pass: "zebrapassfield" });'], ['c.js', 'if (x.pass === "zqMaviC") f();'],
    ['a.py', 'self.password = password or "8472913056"\nPASS = "zqMaviD"\n'], ['A.cs', 'class A { public string Password { get; set; } = "7361840295"; public string Pwd { get; private set; } = "zqMaviE"; }'],
    ['d.js', 'const h = { "X-Api-Key": "zqMaviF", Authorization: "Bearer zqMaviG", "Api-Key": "zqMaviH", "X-Auth-Token": "zqMaviI" };'], ['e.js', 'res.setHeader("X-Api-Key", "zqMaviJ");'],
    ['f.sh', 'curl -H "Authorization: zqMaviK" https://x.test\n'], ['s.yaml', 'apiVersion: v1\nkind: Secret\nstringData:\n  dbhost: zqMaviL\n  x: "zqMaviM"\ndata:\n  k: enFHaXpsaU4=\n'], ['s.json', '{"kind":"Secret","stringData":{"a":"zqMaviO"}}'], ['a.go', 'package a\nvar pass = "zqMaviP"\n']];
  for (const [f, m] of GIZLI) { const x = J(f, m), L = (m.match(/zqMavi\w|zebrapwdqzv|zebrapassfield|8472913056|7361840295|enFHaXpsaU4=/g) ?? []).filter(v => x.includes(v)); de(!L.length, 'gizlənir: ' + f, L.join(' ')); }
  const ACIQ = [['a.js', 'const pass = "passed"; const r = { pass: "green", passed: "zqAcigA", passCount: "zqAcigB", bypass: "zqAcigC", passThrough: "zqAcigD" };'], ['b.js', 'const pwd = "password_field"; const password = "forgotPassword"; const secret = "reset-password";'],
    ['c.py', 'mode = passed or "zqAcigE"\nif not password or "zqAcigF" in name: pass\n'], ['d.js', 'const c = { authorization: "enabled" }; const d = { "X-Api-Key": "required" };'],
    ['k.yaml', 'kind: ConfigMap\ndata:\n  color: zqAcigG\n---\nkind: Secret\nmetadata:\n  name: zqAcigH\ndata:\n  a: enFHaXpsaU4=\n'], ['A.cs', 'class A { public string Name { get; set; } = "zqAcigI"; }']];
  for (const [f, m] of ACIQ) { const x = J(f, m), L = (m.match(/zqAcig\w|passed|green|password_field|forgotPassword|reset-password|enabled|required/g) ?? []).filter(v => !x.includes(v)); de(!L.length, 'açıq qalır: ' + f, L.join(' ')); }
  // ucdan-uca: diff --json köhnə və yeni parolu çap etmir, əlaqənin qırılması yenə deyilir
  const p = path.join(kok, 'p'); fs.mkdirSync(path.join(p, 'src'), { recursive: true }); const yaz = (f, m) => fs.writeFileSync(path.join(p, f), m), tor = (...x) => spawnSync(process.execPath, [TOR, ...x], { cwd: p, encoding: 'utf8', timeout: 30000 });
  yaz('src/a.js', 'export const pwd = "zebrapwdqzv";\n'); yaz('src/b.js', 'export function b(x){ if (x === "zebrapwdqzv") return 1; return 2 }\n'); tor('connect', '.'); yaz('src/a.js', 'export const pwd = "zebrapwdnew";\n');
  const r = tor('diff', '--json'); de(!/zebrapwd(qzv|new)/.test(r.stdout + r.stderr), 'diff --json parolu çap etmir', r.stdout); de(r.status === 2 && /‹gizli:/.test(r.stdout), 'dəyişən parolun qırığı yenə deyilir', r.status + ' ' + r.stdout);
} finally { fs.rmSync(kok, { recursive: true, force: true }); }
console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0;
