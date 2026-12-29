// Qısaömürlü yerli işçi. Dinləmə portu, şəbəkə və əlavə paket yoxdur.
// Hər iş təzə layihə vəziyyəti ilə başlayır. Təkrar işlənən hissə JS mühərriki və modullardır.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {randomBytes,createHash,createCipheriv,createDecipheriv} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {imza} from '../lib/yerli.mjs';

const baza=path.resolve(process.env.TOR_EV || path.join(os.homedir(),'.tor'));
const isci=fileURLToPath(new URL('./isci.mjs',import.meta.url));
const sil=f=>{try{fs.unlinkSync(f)}catch{}};
const vaxt=()=>Date.now();
// işçinin boş qalma müddəti: qraf nə qədər uzun qurulubsa, o qədər çox saxlanır (20 saniyədən 10 dəqiqəyə qədər)
export const bosMuddet=ms=>Math.min(600000,Math.max(20000,ms*200));
const muhitle=()=>Object.fromEntries(Object.entries(process.env).filter(([k])=>
  /^(PATH|PATHEXT|SYSTEMROOT|WINDIR|HOME|USERPROFILE|LOCALAPPDATA|APPDATA|LANG|LC_\w+|TEMP|TMP|TMPDIR|TOR_EV|TOR_DIL|TOR_ACIQ|TOR_PYTHON|TOR_QARMAQ_VAXT|TOR_QARMAQ_FAYL|TOR_QARMAQ_YADDAS|GIT_(CONFIG_NOSYSTEM|CONFIG_GLOBAL|DIR|WORK_TREE|COMMON_DIR|INDEX_FILE|CEILING_DIRECTORIES)|NoDefaultCurrentDirectoryInExePath)$/i.test(k)).sort(([a],[b])=>a<b?-1:a>b?1:0));
function kodIzi(){
  const h=createHash('sha256');
  for(const d of [import.meta.dirname,path.resolve(import.meta.dirname,'../lib')])
    for(const f of fs.readdirSync(d).filter(f=>/\.(mjs|py|json)$/.test(f)).sort()){
      const s=fs.statSync(path.join(d,f));
      h.update(JSON.stringify([f,s.size,s.mtimeMs,s.ctimeMs,s.ino]));
    }
  return h.digest('hex');
}
function ozeldir(p,d){
  const s=fs.lstatSync(p);
  return (d?s.isDirectory():s.isFile() && s.size===32) &&
    (process.platform==='win32'||(s.uid===process.getuid() && !(s.mode & 0o077)));
}
function melumat(kok){
  if(process.env.TOR_QARMAQ_ISCI==='0'||!ozeldir(baza,true)||!ozeldir(path.join(baza,'acar'),false))return null;
  const real=fs.realpathSync.native(baza),root=fs.realpathSync.native(kok),r=path.relative(root,real);
  if(!r||(!r.startsWith('..'+path.sep)&&r!=='..'&&!path.isAbsolute(r)))return null;
  const env=muhitle();
  const id=imza('tor-local-2\0'+JSON.stringify([root,import.meta.dirname,process.execPath,process.version,kodIzi(),env]),40);
  return {id,env,d:path.join(real,'q-'+id)};
}
// AES-GCM. Sorğu və cavab ayrı adlara bağlanır. Açar və açıq mətn növbəyə yazılmır.
export function kanal(id){
  const key=Buffer.from(imza('tor-queue-2\0'+id,64),'hex');
  const d=path.join(fs.realpathSync.native(baza),'q-'+id);
  function yaz(ad,x){
    const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv);
    c.setAAD(Buffer.from(ad));
    const b=Buffer.concat([iv,c.update(JSON.stringify(x),'utf8'),c.final(),c.getAuthTag()]);
    const f=path.join(d,ad),tmp=f+'.tmp';
    try{fs.writeFileSync(tmp,b,{mode:0o600,flag:'wx'});fs.renameSync(tmp,f)}finally{sil(tmp)}
  }
  function oxu(ad,f=ad){
    const b=fs.readFileSync(path.join(d,f));
    const c=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));
    c.setAAD(Buffer.from(ad));c.setAuthTag(b.subarray(-16));
    return JSON.parse(Buffer.concat([c.update(b.subarray(12,-16)),c.final()]).toString());
  }
  return {d,yaz,oxu,uygun:kok=>melumat(kok)?.id===id};
}
// Qəfil kəsilmiş işçinin qovluğu. Təzə sahibin fayllarına toxunmadan əvvəl
// köhnə qovluğu ayrıca ada köçürürük. Yalnız qarmağın öz faylları silinir.
const qaliq=/^(basla|hazir|[a-f0-9]{32}\.(in|out|run)(\.tmp)?)$/;
function temiz(d){
  if(!ozeldir(d,true))return;
  const T=fs.statSync(path.join(d,'hazir'),{throwIfNoEntry:false})??fs.statSync(d);
  if(vaxt()-T.mtimeMs<30000)return;
  const yeni=d+'.'+randomBytes(8).toString('hex');
  fs.renameSync(d,yeni);
  for(const f of fs.readdirSync(yeni))if(qaliq.test(f))sil(path.join(yeni,f));
  try{fs.rmdirSync(yeni)}catch{}
}
export function isti(g,ver){
  let m;try{m=melumat(g.kok)}catch{}
  if(!m)return false;
  const {id,d,env}=m,ready=path.join(d,'hazir');
  // Çox qısa büdcədə fon prosesi də açmaq işin özünə vaxt saxlamır.
  if(!fs.existsSync(ready)&&g.bitme-vaxt()<850)return false;
  if(fs.existsSync(d))temiz(d);
  // Eyni layihənin ilk iki hadisəsi də bir işçi bölüşür. Seçki atomikdir.
  let secildi=false,alinmadi=false;
  try{fs.mkdirSync(d,{mode:0o700});secildi=true}catch(e){if(e.code!=='EEXIST')return false}
  const start=vaxt(),basla=path.join(d,'basla');
  if(secildi){
    const b=randomBytes(16).toString('hex');
    fs.writeFileSync(basla,b,{flag:'wx',mode:0o600});
    // cwd layihə deyil: Windows açıq prosesin qovluğunu silməyə və adını dəyişməyə qoymur
    const p=spawn(process.execPath,[isci,id,b],{detached:true,windowsHide:true,stdio:'ignore',env:{...env,TOR_IS_KOK:g.kok},cwd:path.dirname(process.execPath)});
    p.on('error',()=>{alinmadi=true});p.unref();
  }
  if(!ozeldir(d,true))return false;
  const {yaz,oxu}=kanal(id),ad=randomBytes(16).toString('hex'),s=ad+'.in',c=ad+'.out';
  const gir=path.join(d,s),cav=path.join(d,c),is=path.join(d,ad+'.run');
  yaz(s,g);
  let watch,timer,bitdi=false;
  function son(){bitdi=true;watch?.close();clearInterval(timer);sil(gir);sil(cav)}
  function bax(){
    if(bitdi)return;
    if(fs.existsSync(cav)){
      let x;try{x=oxu(c)}catch{son();return ver(null,false,true)}
      son();return ver(x.c,x.yeniden===true);
    }
    if(vaxt()>=g.bitme){son();return}
    // Yalnız hələ götürülməmiş sorğunu geri alırıq. İki dəfə icra edilmir.
    const bos=!fs.existsSync(ready);
    const hazirlanir=bos&&fs.existsSync(basla)&&vaxt()-start<1100;
    if(alinmadi||(bos&&!hazirlanir&&vaxt()-start>70)||g.bitme-vaxt()<850){
      try{fs.unlinkSync(gir);son();return ver(null,true)}catch{}
      if(!hazirlanir&&bos&&!fs.existsSync(is)&&!fs.existsSync(cav)){son();return ver(null,false,true)}
    }
  }
  try{watch=fs.watch(d,(_,f)=>{if(!f||f===c)bax()});watch.on('error',()=>watch.close())}catch{}
  timer=setInterval(bax,18);bax();return true;
}
