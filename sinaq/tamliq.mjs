// Yalnız müvəqqəti lokal layihələr. Əmr və həqiqi çıxış kodu birlikdə yoxlanır.
import './ev.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { nodeTestFayli, pyTestFayli } from '../lib/sinaq.mjs';
process.env.TOR_ACIQ='1'; // sınaq .tor/ fayllarının içini oxuyur
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tor-tamliq-'));
const cli=path.resolve(import.meta.dirname,'../tor.mjs');
let wd,n=0;
const write=(f,text)=>fs.writeFileSync(path.join(wd,f),text);
const set=(q,files)=>{ wd=path.join(tmp,q); fs.mkdirSync(wd); for(const [f,text] of Object.entries(files))write(f,text); };
function run(expected,args,env={}) {
  const r=spawnSync(process.execPath,args,{cwd:wd,encoding:'utf8',timeout:60000,windowsHide:true,env:{...process.env,...env}});
  assert.equal(r.status,expected,JSON.stringify([path.basename(wd),args,r.status,r.stdout,r.stderr]));
  n++;
  return r.stdout+r.stderr;
}
const tor=(k,...args)=>run(k,[cli,...args]);
const evidence=()=>JSON.parse(fs.readFileSync(path.join(wd,'.tor','7-beyin','qebul.json'),'utf8')).hal;
const clean="import test from 'node:test';test('ok',()=>{});";
try {
  for (const f of ['a.test.js','test.js','x/test.js','test-one.ts','b_test.cjs','foo/test/nested/x.mjs']) assert(nodeTestFayli(f));
  for (const f of ['notest.js','test.py','a.test.d.ts']) assert(!nodeTestFayli(f));
  for (const f of ['test.py','testOne.py','src/test_x.py','src/x_test.py']) assert(pyTestFayli(f));
  set('dolayi',{'a.test.js':clean, 'kit.js':"export {default as test} from 'node:test';",
      'b.test.js':"import {test} from './kit.js';test('indirect',()=>{throw Error('missed')});"});
  run(1,['--test']);tor(0,'qos','.');tor(1,'yoxla','--hamisi');
  assert.notEqual(evidence(),'tam');
  set('adi',{'test.js':"import assert from 'node:assert/strict';assert.equal(2+2,5);", 'a.test.js':clean});
  run(1,['--test']);tor(0,'qos','.');tor(1,'yoxla','--hamisi','--yolsuz');
  set('qrup',{'a.test.js':clean+"import {describe,it} from 'node:test';describe.skip('qrup',()=>{it('səhv',()=>{throw Error('oops')})});"});
  tor(0,'qos','.');assert.match(tor(0,'yoxla','--hamisi'),/1 sınaq buraxılıb/); // elan olunmuş skip yarımçıqlıq deyil
  assert.equal(evidence(),'tam');
  write('a.test.js',clean+"test.todo('ikinci',()=>{throw Error('hələ yox')});");
  assert.match(tor(0,'yoxla','--hamisi'),/1 sınaq buraxılıb/);
  write('a.test.js',"import test from 'node:test';test.skip('ok',()=>{});");
  tor(3,'yoxla','--hamisi');assert.notEqual(evidence(),'tam'); // heç nə keçməyib
  write('a.test.js',clean+"test('ikinci',()=>{});");
  tor(0,'yoxla','--hamisi');assert.equal(evidence(),'tam');
  write('a.test.js',clean);tor(3,'yoxla','--hamisi');
  assert.notEqual(evidence(),'tam');
  tor(0,'tesdiq');tor(0,'yoxla','--hamisi');
  set('yaz',{'a.test.js':clean+"test('saat',()=>{if(process.env.TOR_TEST_CASING==='yes')throw Error('saat')});"});
  tor(0,'qos','.');tor(0,'yoxla','--hamisi');
  run(0,[cli,'yaz'],{TOR_TEST_CASING:'yes'});
  assert.notEqual(evidence(),'tam');tor(3,'yoxla');
  set('basqa',{'package.json':JSON.stringify({scripts:{test:'vitest run'}}),'a.test.js':clean,
    'test_app.py':'import unittest\nclass App(unittest.TestCase):\n    def test_ok(self): pass\n'});
  tor(0,'qos','.');tor(3,'yoxla','--hamisi');
  set('diger',{'a.test.js':clean,'rate.csv':'1'});
  tor(0,'qos','.');tor(0,'yoxla','--hamisi');write('rate.csv','2');
  tor(3,'yoxla');write('a.test.js',clean+"test('yeni',()=>{});");tor(3,'yoxla');
  tor(0,'yoxla','--hamisi');
  console.log('TOR_TAMLIQ_OK',n);
} finally { fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5}); }
