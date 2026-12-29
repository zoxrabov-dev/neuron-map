// Yalnız yaddaşda təkrarolunan qraf, ehtimal və qəbul sınaqları.
import assert from 'node:assert/strict';
import { proqnoz, dataYig, deyen, HEDD } from '../lib/beyin.mjs';
import { gezis, enGuc, ucYol } from '../lib/siqnal.mjs';
import { secim, birles } from '../lib/secim.mjs';
import { sirala, secilenIsler, aktivOlsun } from '../lib/imtahan.mjs';
import { secilen } from '../lib/emr-yoxla.mjs';
import { NEYRON, isle, oyret } from '../lib/neyron.mjs';
import { qebul, subutYararlidir, veziyyet } from '../lib/qebul.mjs';
import { kecmisElam } from '../lib/uygun-bax.mjs';
const yeni = () => ({N:new Map(),G:new Map(),F:new Map(),isler:new Map()});
const kenar = (S,a,b,w,nov='oxuyur') => {
  if (!S.G.has(a)) S.G.set(a,new Map());
  S.G.get(a).set(b,{w,wb:w,n:[[nov,w,b]]});
};
function qraf(z) {
  const S=yeni();
  for (const k of ['D','Y','X','Z','F','T1','T2'])
    S.N.set(k,{ad:k,f:k+'.js',nov:k.startsWith('T')?'iş':k==='F'||k==='Z'?'fn':'deyer',sinaq:k.startsWith('T')});
  S.isler=new Map([['T1',new Set(['Z'])],['T2',new Set(['F'])]]);
  if(z!==null) kenar(S,'D','X',z);
  for (const [a,b] of [['D','Y'],['Y','X'],['X','F'],['D','Z']]) kenar(S,a,b,0.5);
  kenar(S,'Z','T1',0.9,'yol'); kenar(S,'F','T2',0.9,'yol');
  return S;
}
const tox=[['D',1]], files=['T1.js','T2.js'];
let ugur=0, eyniSira=0;
for(let i=1;i<=100;i++) {
  const S=qraf(i/100), x=proqnoz(S,tox,{xam:true}), p=proqnoz(S,tox);
  const L=sirala({...x,M:new Set(x.mecburi.keys()),X:x.X.filter(z=>z.nov.startsWith('sinaq'))},NEYRON);
  const a=secilenIsler(L,HEDD.sinaqYol);
  assert.deepEqual(a,new Set(p.sinaqlar.map(z=>z.k)));
  const b=secilen({S,sec:{yollar:files.map(fayl=>({fayl,h:[1]}))}},{js:files},['D.js'],p); // izi olan fayl: ən azı bir hüceyrə yazılıb (boş iz yolsuz sayılır)
  assert.deepEqual(b,new Set(files)); eyniSira++; assert(p.sinaqlar.every(z=>z.mecburi));
  assert.equal(deyen(S,tox).T.get(1),Math.max(0.125,i/200)); ugur++;
}
// Dolayı zəif əlaqə keçmişdə başqa yerdən keçən işi özü-özlüyündə məcburi etmir.
assert(!secim(0.02,HEDD.sinaqYol)); assert(secim(0.03,HEDD.sinaqYol));
assert(secim(0,HEDD.sinaqYol,true));
assert.equal(secim(0,0.99,true),true);assert.equal(secim(0,0.99,false),false);
assert.throws(()=>secim(NaN,0.1)); assert.throws(()=>secim(1,Infinity));
const oxu=qraf(0.04);oxu.oyr=new Map([['D',new Set(['T3'])]]);
oxu.N.set('T3',{ad:'T3',f:'ayri.js',nov:'iş',sinaq:true});
assert(proqnoz(oxu,tox).sinaqlar.some(o=>o.k==='T3'&&o.p===0&&o.sebeb==='yaddaş'));
const e=birles([{k:'T',p:0,mecburi:true,sebeb:'iz'}],[{k:'T',p:0.05}])[0];
assert.equal(e.p,0.05);assert.equal(e.sebeb,'iz');
function eyni(n,d) {
  const S=yeni(), a=Array.from({length:n},(_,i)=>'F'+i);
  S.N.set('D',{nov:'deyer',ad:'D',f:'a.js'});
  for(const k of a) S.N.set(k,{ad:k,f:'dir/'+k+'.json',nov:'acar',data:true,i:1});
  for(const k of a.slice(d).concat(a.slice(0,d))) kenar(S,'D',k,.5);
  const p=proqnoz(S,tox);
  assert.equal(new Set(a.map(k=>p.hami.get(k))).size,1);
  return p.yerler.map(o=>[o.k,o.p]);
}
const ref=eyni(100,0);assert.equal(ref.length,20);
for(let d=1;d<100;d++) assert.deepEqual(eyni(100,d),ref);
const sq=yeni();const q=[];
for(let i=0;i<5;i++){sq.N.set(i,{f:'A'});q.push([i,.02]);}
assert.equal(dataYig(sq,q)[0][1],.02);
const gitQ={K:['D','X','Y'],F:['A','B','C'],nd:{f:[0,1,2]}};
const ev=kecmisElam(gitQ,[0],[],[2,1],[1,.1,.1]);assert.deepEqual(ev.get(1),ev.get(2));
let olcu=0, enBoyuk=0;
for (const sf of [1,0.5]) for(const w of [0,.1,.9,1]){
  const Q={K:['D','X','Y','F'],off:[0,2,3,4,4],w:[w,w,.5,.8],to:[1,2,0,3]};
  const g=gezis(Q,tox.map(()=>[0,1]),{it:40,sf,iz:x=>{
    olcu++;enBoyuk=Math.max(enBoyuk,Math.abs(1-x.cem));
    assert(Math.abs(1-x.cem)<1e-12); assert(x.qayit>0&&x.qayit<=1+1e-12);
  }});
  assert(g.P.every(x=>x>=0&&x<=1+1e-12));
}
const yol=q=>ucYol(q,enGuc(q,[[0,1]]))(4);
for(const [off,to] of [[[0,2,3,4,5,5],[1,2,3,3,4]],[[0,1,3,4,5,5],[1,2,3,4,4]]])
  assert(Math.abs(yol({K:['A','B','C','D','E'],w:Array(5).fill(.9),to,off})-.729)<1e-12);
const hal={hal:new Map([['t',{kecdi:true,fayl:'a'}]])};
assert.equal(qebul(hal,['a']).kod,0);
for(const h of [{hal:new Map()},{...hal,xeta:'x'},{...hal,bosFayl:new Set(['a'])},{...hal,islemedi:['a']},
 {hal:new Map([['t',{kecdi:true,fayl:'a',kec:true}]])}])assert.equal(qebul(h,['a']).kod,3);
assert.equal(qebul(hal,['a','b']).kod,3);
assert.equal(qebul({hal:new Map([['t',{kecdi:false,fayl:'a'}]])},['a']).kod,1);
const iz=a=>veziyyet({G:{hamisi:['a']},heslar:{a},ayar:{}});
assert(!subutYararlidir({hal:'tam',say:1,iz:iz('x')},iz('y')));
assert(!subutYararlidir({hal:'seçilmiş',say:1,iz:iz('x')},iz('x')));
assert(subutYararlidir({hal:'tam',say:1,iz:iz('x')},iz('x')));
// Öyrənmə dağılmır: cərimələnmiş xəta qəbul edilən heç bir addımda artmır (tam Nyuton addımı bu verilənlərdə artırırdı).
let oyrenmeAddimi=0;
for (let toxum=1; toxum<=20; toxum++) {
  let s=toxum; const t=()=>(s=(s*48271)%2147483647)/2147483647, w0=NEYRON.sinaqYol, X=[], Y=[];
  for(let r=0;r<600;r++){const y=t()<0.12?1:0; X.push([1,-14*t()*(1-y*0.8),-14*t()*(1-y*0.8),-Math.log(1+200*t()),-Math.log(1+200*t()),-9+18*t()*(0.3+0.7*y),t()<0.05+0.5*y?1:0,t()*y,t()*0.5,t(),t()*3,t()*5].slice(0,w0.length));Y.push(y);}
  const xeta=w=>X.reduce((o,v,r)=>{const p=Math.min(1-1e-12,Math.max(1e-12,isle(w,v)));return o-Y[r]*Math.log(p)-(1-Y[r])*Math.log(1-p);},0)+w.reduce((o,x,i)=>o+0.5*(i?4:0.04)*(x-w0[i])**2,0);
  let evvelki=xeta(w0);
  for(let d=1;d<=12;d++){const o=xeta(oyret(X,Y,{l2:4,evvel:w0,dovr:d}));assert(o<=evvelki*1.001+0.5,`toxum ${toxum}, addım ${d}: ${evvelki} → ${o}`);evvelki=o;oyrenmeAddimi++;}
  assert(evvelki<xeta(w0));
}
// Öyrənilən sınaq çəkiləri sıralamanı (MRR, birinci sətir) pisləşdirirsə, siyahı qısalsa da yazılmır.
const qapi={n:20,yer:10,hisse:5,tutma:1,ilkin:1,uz:3,olcu:5,yeni:{mrr:0.8,bir:0.7},kohne:{mrr:0.8,bir:0.7}};
assert(aktivOlsun(qapi)); assert(!aktivOlsun({...qapi,yeni:{mrr:0.7,bir:0.7}})); assert(!aktivOlsun({...qapi,yeni:{mrr:0.9,bir:0.6}}));
console.log(JSON.stringify({ugur,eyniSira,olcu,enBoyuk,oyrenmeAddimi}));
console.log('TOR_RIYAZI_OK');
