// Ayrı hesablama ilə tutuşdurma. Təsadüfi ədədlərin başlanğıcı sabitdir.
import assert from 'node:assert/strict';
import { deyen } from '../lib/beyin.mjs';
import { gezis, yig } from '../lib/siqnal.mjs';
let seed=28122026;
const rnd=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
let yalnis=0,say=0,sapma=0,axin=0;
const n=12;
for(let s=0;s<250;s++){
  const k=i=>'d'+i;
  const S={G:new Map(),F:new Map(),N:new Map(),isler:new Map()};
  for(let i=0;i<n;i++){
    S.N.set(k(i),{nov:i<9?'deyer':'fn',f:k(i)+'.js',ad:k(i)});
    S.G.set(k(i),new Map());
    if(i>=9) S.isler.set('t'+i,new Set([k(i)]));
  }
  for(let a=0;a<9;a++) for(let b=0;b<n;b++) if(a!==b&&rnd()<.3){
    const w0=[.03,.05,.15,.25,.5,.75,.9,1][Math.floor(rnd()*8)];
    S.G.get(k(a)).set(k(b),{w:w0*.8,wb:w0,n:[['oxuyur',w0,k(b)]]});
  }
  // Dörd addıma qədər bütün yolları sayır. Burada eyni nöqtədən təkrar keçməyə də icazə var.
  const en=[0,0,0];
  function axtar(a,c,d){
    if(d===4)return;
    for(const [b,e] of S.G.get(a)){
      const v=c*(d?e.w:e.wb), i=Number(b.slice(1));
      if(i>=9) en[i-9]=Math.max(en[i-9],v);else axtar(b,v,d+1);
    }
  }
  axtar(k(0),1,0);
  const t=deyen(S,[[k(0),1]]).T;
  for(let i=0;i<3;i++){say++;if(Math.abs((t.get(i)??0)-(en[i]<.03?0:en[i]))>1e-12) yalnis++;}
  // Sıx matris ilə hesab. Əvvəl sütunlar tam 1-ə gətirilir, sonra 8 dəfə vurulur.
  const Q=yig(S);
  for(const sf of [.5,1]){
    const mat=Array.from({length:n},()=>Array(n).fill(0));
    for(let a=0;a<n;a++){
      const g=[...S.G.get(k(a))].map(([b,e])=>[Number(b.slice(1)),Math.fround(e.w)**sf]);
      const c=Math.max(1,g.reduce((s,[,v])=>s+v,0));
      for(const [b,v] of g) mat[b][a]=.75*v/c;
      mat[0][a]+=1-mat.reduce((x,r)=>x+r[a],0);
    }
    let v=Array.from({length:n},(_,i)=>i?0:1);
    for(let d=0;d<8;d++) v=mat.map(row=>row.reduce((s,w,i)=>s+w*v[i],0));
    const {P}=gezis(Q,[[0,1]],{sf});
    for(let i=0;i<n;i++){sapma=Math.max(sapma,Math.abs(P[i]-v[i]));axin++;}
  }
}
assert.equal(yalnis,0);
assert(sapma<1e-12);
console.log(JSON.stringify({qraf:250,say,yalnis,axin,sapma}));
console.log('TOR_XASSE_OK');
