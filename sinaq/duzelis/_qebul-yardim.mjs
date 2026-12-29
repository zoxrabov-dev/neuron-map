// g11 / g10 / g8 reqressiya yoxlamalarının ortaq hissəsi: müvəqqəti layihə, tor çağırışı, hesab
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
export function hazirla() {
  const kok = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-dz-')), cli = path.resolve(import.meta.dirname, '../../tor.mjs'); let ok = 0, sehv = 0, wd = kok;
  const env = { ...process.env, TOR_DIL: 'az', TOR_EV: path.join(kok, 'ev'), NODE_OPTIONS: '' }; delete env.NODE_TEST_CONTEXT;
  return {
    de(x, ad, m = '') { if (x) ok++; else { sehv++; console.log(`  ✖ ${ad}\n${String(typeof m === 'string' ? m : JSON.stringify(m)).slice(0, 1500)}`); } },
    layihe(ad, F) { wd = path.join(kok, ad); fs.mkdirSync(wd); for (const [f, x] of Object.entries(F)) this.yaz(f, x); },
    yaz(f, x) { fs.mkdirSync(path.dirname(path.join(wd, f)), { recursive: true }); fs.writeFileSync(path.join(wd, f), x); },
    boy(f, n) { fs.writeFileSync(path.join(wd, f), ''); fs.truncateSync(path.join(wd, f), n); },
    sil(f) { fs.rmSync(path.join(wd, f)); },
    tor(...a) { const r = spawnSync(process.execPath, [cli, ...a], { cwd: wd, env, encoding: 'utf8', timeout: 60_000, windowsHide: true }); return { k: r.status, m: (r.stdout ?? '') + (r.stderr ?? '') }; },
    yer: () => wd,
    bitir() { fs.rmSync(kok, { recursive: true, force: true, maxRetries: 5 }); console.log(`${ok} / ${ok + sehv} düz`); process.exitCode = sehv ? 1 : 0; },
  };
}
export const test = "import test from 'node:test'; import assert from 'node:assert';\n";
