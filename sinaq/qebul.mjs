// Heç bir kənar layihəyə toxunmur. Boş müvəqqəti qovluqda iki funksiyanın davranışını ölçür.
import './ev.mjs';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
process.env.TOR_DIL ??= 'az'; process.env.TOR_ACIQ = '1'; // sınaq .tor/ fayllarının içini oxuyur (şifrəli halı — sinaq/sifre.mjs)
const wd=mkdtempSync(path.join(tmpdir(),'tor-qebul-'));
const CLI=path.resolve(import.meta.dirname,'../tor.mjs');
const yaz=(f,x)=>writeFileSync(path.join(wd,f),x,'utf8');
const detal=f=>JSON.parse(readFileSync(path.join(wd,'.tor',f),'utf8'));
const dayaq=()=>detal('3-sinir/dayaq.json');
const subut=()=>detal('7-beyin/qebul.json');
let say=0;
function tor(kod,...args) {
 const r=spawnSync(process.execPath,[CLI,...args],{cwd:wd,encoding:'utf8',timeout:60000,windowsHide:true});
 assert.equal(r.status,kod,JSON.stringify({args,kod,status:r.status,out:r.stdout,err:r.stderr}));
 say++;console.log('✓',args.join(' '),kod); return r.stdout;
}
const mehsul=(ad='saf',m=750)=>'export function '+ad+'(ceki){return ceki*'+m+'/1000;}\n';
const satis=(ad='saf')=>'import {'+ad+'} from "./metal.mjs"; export const net = g => '+ad+'(g);\n';
const yoxlama=(nov='test')=>'import test from "node:test";import assert from "node:assert/strict";import {net} from "../satis.mjs";'+nov+'("xalis kütlə",()=>{assert.equal(net(100),75); assert.equal(net(0),0); assert.equal(net(20),15)});\n';
try {
 mkdirSync(path.join(wd,'test'));yaz('metal.mjs',mehsul());yaz('satis.mjs',satis());yaz('test/metal.test.mjs',yoxlama());
 tor(0,'qos','.');assert.equal(dayaq().subut.hal,'başlanğıc');
 tor(3,'yoxla');tor(0,'yoxla','--hamisi');
 assert.equal(subut().hal,'tam');const ilkin=dayaq().subut.iz;
 yaz('metal.mjs',mehsul('saf',700));tor(1,'yoxla','--hamisi');assert.equal(dayaq().subut.iz,ilkin);assert.notEqual(subut().hal,'tam');
 yaz('metal.mjs',mehsul('xalis'));tor(2,'bax','--json');
 yaz('satis.mjs',satis('xalis'));const bax=JSON.parse(tor(0,'bax','--json'));assert.equal(bax.deyisen.length,2);
 tor(0,'yoxla','--hamisi');assert.notEqual(subut().iz,ilkin);const oldu=dayaq().subut.iz;
 yaz('test/metal.test.mjs',yoxlama('test.skip'));tor(3,'yoxla','--hamisi');assert.equal(dayaq().subut.iz,oldu);
 yaz('test/metal.test.mjs',yoxlama());tor(0,'yoxla','--hamisi');tor(0,'yoxla');
 tor(0,'tesdiq');tor(3,'yoxla');assert.equal(dayaq().subut.hal,'əl ilə');
 console.log('TOR_QEBUL_OK',say);
} finally {
 if(path.dirname(wd)===path.resolve(tmpdir()) && path.basename(wd).startsWith('tor-qebul-')) rmSync(wd,{recursive:true,force:true,maxRetries:3});
}
