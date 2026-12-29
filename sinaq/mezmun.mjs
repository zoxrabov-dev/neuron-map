// Qarmağın iş bitəndə istifadə etdiyi məzmun müqayisəsi.
// Eyni həcm və vaxt iki fərqli proqramı gizlətməməlidir.
import './ev.mjs';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, utimesSync, statSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { yukle } from '../lib/layihe.mjs';
import { veziyyet } from '../lib/qebul.mjs';
import { oxu } from '../lib/oxu-js.mjs';

// Dilin daxili adı (Worker, object) idxal və ya yerli funksiya ilə örtülübsə, çağırış itmir
const cagiris = kod => oxu('a.js', kod).r.filter(r => r[1] === 'c').map(r => r[2]);
assert.deepEqual(cagiris("import {Worker} from './is.js';new Worker('a.js');"), ['Worker']);
assert.deepEqual(cagiris("new Worker('a.js')"), []);
assert.deepEqual(cagiris('const Map=x=>x;Map(1);'), ['Map']);
assert.deepEqual(cagiris("function f(Worker){new Worker('a.js')}"), []);

const kok = mkdtempSync(path.join(tmpdir(), 'tor-mezmun-'));
const fayl = path.join(kok, 'saf.js');
const yaz = ad => {
  writeFileSync(fayl, 'export function '+ad+'(g){return g * 0.75}\n', 'utf8');
  utimesSync(fayl, 1700000000, 1700000000);
  return statSync(fayl);
};
try {
  const a = yaz('saf');
  const ilk = yukle(kok, { yazma:true, kes:false });
  const eyni = yukle(kok, { kes:'mezmun' });
  assert.equal(veziyyet(ilk),veziyyet(eyni));
  assert(eyni.S.N.has('saf.js#saf'));
  const b = yaz('net');
  assert.equal(a.size,b.size);
  assert.equal(a.mtimeMs,b.mtimeMs);
  const sonra = yukle(kok, { kes:'mezmun', yazma:true });
  const tam = yukle(kok, { kes:false });
  assert.notEqual(veziyyet(ilk),veziyyet(sonra));
  assert.equal(veziyyet(tam),veziyyet(sonra));
  assert(sonra.S.N.has('saf.js#net'));
  assert(!sonra.S.N.has('saf.js#saf'));
  assert.deepEqual([...sonra.S.N.keys()].sort(),[...tam.S.N.keys()].sort());
  console.log('TOR_MEZMUN_OK');
} finally {
  if(path.dirname(kok)===path.resolve(tmpdir()) && path.basename(kok).startsWith('tor-mezmun-'))
    rmSync(kok,{recursive:true,force:true,maxRetries:3});
}
