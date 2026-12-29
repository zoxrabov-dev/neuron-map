// Bir layihə və icra mühiti üçün tək növbə. Boş qalanda bağlanır: 20 saniyə, qrafı uzun qurulan layihədə 10 dəqiqəyə qədər.
// Cavabın vaxtı ötsə, iş yenə başa çatır (qraf keşdə qalır), yalnız o cavab atılır.
import fs from 'node:fs';
import {randomBytes} from 'node:crypto';
import path from 'node:path';
import {Worker} from 'node:worker_threads';
import {kanal,bosMuddet} from './hazir.mjs';
import {yerlidir} from '../lib/yerli.mjs';
const id=process.argv[2];
if(!/^[a-f0-9]{40}$/.test(id))process.exit(1);
const {d,yaz,oxu,uygun}=kanal(id),file=f=>path.join(d,f);
try{if(fs.readFileSync(file('basla'),'utf8')!==process.argv[3])process.exit(0)}catch{process.exit(0)}
const nisan=process.pid+'-'+randomBytes(12).toString('hex');
const menim=()=>{try{return fs.readFileSync(file('hazir'),'utf8')===nisan}catch{return false}};
let hazir=false,aktiv=null,son=Date.now(),saat,watch,say=0,qurma=0;
function temizle(f){try{fs.unlinkSync(file(f))}catch{}}
function bagla(){
  if(!menim()){if(!hazir)temizle('basla');process.exit(0)}
  temizle('hazir');
  try{for(const f of fs.readdirSync(d))if(/^[\da-f]{32}\.(in|run|out)(\.tmp)?$/.test(f))temizle(f);fs.rmdirSync(d)}catch{}
  process.exit(0);
}
process.on('uncaughtException',bagla);process.on('unhandledRejection',bagla);
process.on('SIGTERM',bagla);process.on('SIGINT',bagla);
const w=new Worker(new URL('./qarmaq.mjs',import.meta.url),{workerData:{isti:true},stdout:true,stderr:true});
w.on('error',bagla);w.on('exit',bagla);
function tap(){
  if(!hazir||aktiv)return;
  if(!menim())process.exit(0);
  for(const f of fs.readdirSync(d)){
    if(!/^[\da-f]{32}\.in$/.test(f))continue;
    const n=f.slice(0,-3);
    try{fs.renameSync(file(f),file(n+'.run'))}catch{continue}
    let g;
    try{g=oxu(f,n+'.run')}catch{temizle(n+'.run');continue}
    if(!Number.isFinite(g.bitme)||Date.now()>=g.bitme){temizle(n+'.run');continue}
    if(!yerlidir(g.kok)||!uygun(g.kok)){
      yaz(n+'.out',{yeniden:true});temizle(n+'.run');continue;
    }
    aktiv={n,bitme:g.bitme};
    saat=setTimeout(bagla,Math.max(0,g.bitme-Date.now())+120000); // yalnız ilişən iş üçün: gecikən cavab işçini öldürmür
    w.postMessage(g);return;
  }
}
w.on('message',m=>{
  if(!hazir){fs.writeFileSync(file('hazir'),nisan,{flag:'wx',mode:0o600});hazir=true;temizle('basla');tap();return}
  if(!menim())process.exit(0);
  clearTimeout(saat);
  qurma=Math.max(qurma,m.qurma);
  if(Date.now()<aktiv.bitme)yaz(aktiv.n+'.out',{c:m.c});
  temizle(aktiv.n+'.run');aktiv=null;son=Date.now();say++;tap();
});
try{watch=fs.watch(d,(_,f)=>{if(!f||f.endsWith('.in'))tap()});watch.on('error',()=>watch.close())}catch{}
setInterval(()=>{
  if(hazir){
    if(!menim())process.exit(0);
    const t=new Date();fs.utimesSync(file('hazir'),t,t);
  }
},4000);
setInterval(()=>{
  if(!aktiv&&(Date.now()-son>bosMuddet(qurma)||say>=400&&Date.now()-son>1500))bagla();
  tap();
},60);
