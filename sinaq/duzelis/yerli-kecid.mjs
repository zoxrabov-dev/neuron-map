// Fayl keçidləri üçün əlavə icazəsi olmayan Windows-da da gerçək qovluq keçidini yoxlayırıq.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { icOxu, yerliYaz, yerlidir } from '../../lib/yerli.mjs';
import { istisnalar } from '../../lib/gez.mjs';
import { oxuJson } from '../../lib/layihe.mjs';

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-kecid-'));
const kok = path.join(d, 'layihe'), kenar = path.join(d, 'kenar');
const ic = path.join(kok, 'daxil'), kecid = path.join(kok, '.tor');
process.env.TOR_EV = path.join(d, 'ev');
try {
  fs.mkdirSync(kok);
  yerliYaz(kok);
  assert.equal(yerlidir(kok), true);
  fs.renameSync(kecid, ic);
  fs.cpSync(ic, kenar, { recursive: true });
  for (const dir of [ic, kenar]) {
    fs.mkdirSync(path.join(dir, '6-qayda'), { recursive: true });
    fs.writeFileSync(path.join(dir, '6-qayda', 'qaydalar.json'), '{"qoruma":[{"yer":"src/a.js","soz":"yerli"}]}');
    fs.writeFileSync(path.join(dir, 'ayar.json'), '{"oxunma":["src"]}');
    fs.symlinkSync(dir, kecid, process.platform === 'win32' ? 'junction' : 'dir');
    try {
      assert.ok(fs.lstatSync(kecid).isSymbolicLink());
      assert.equal(yerlidir(kok), dir === ic);
      assert.deepEqual(istisnalar(kok), dir === ic ? ['src'] : []);
      assert.deepEqual(oxuJson(kok, 'ayar', {}).oxunma, dir === ic ? ['src'] : undefined);
      assert.deepEqual(oxuJson(kok, 'qayda', {}).qoruma, dir === ic ? [{ yer: 'src/a.js', soz: 'yerli' }] : undefined);
    } finally { fs.unlinkSync(kecid); }
  }
  fs.writeFileSync(path.join(kok, 'olcu'), 'a'.repeat(100));
  assert.equal(icOxu(kok, 'olcu', 100).length, 100);
  for (const f of ['olcu', 'daxil', '../kenar/ayar.json']) assert.equal(icOxu(kok, f, 99), null);
  console.log('15 / 15 düz');
} finally { fs.rmSync(d, { recursive: true, force: true, maxRetries: 3 }); }
