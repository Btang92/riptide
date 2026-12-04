// Dec 4 evening. Live = 2026-11-18a (4:00 lock, 75–90 rule m=3 + 91–93 favourite add-on, all hours).
// (A) ANCHOR LEVELS (new): session reference prices traders watch — UTC daily open, ET-midnight open, weekly open
//     (Mon 00:00 UTC), current UTC hour open, previous UTC day high / low. For each 18a bet at 4:00:
//       with   = spot is on our side of the anchor (agrees with the call)
//       betw   = anchor lies between spot and strike (price must cross it back to flip the round)
//       near   = anchor within 0.5·σ·√11 min of the strike (a "magnet" level at the strike → late-flip risk)
//       z      = (spot − anchor) toward our side in σ·√11 units (continuous, causal terciles)
//     Rules: skip / 2× by flag or tercile; on/off chosen on older rounds only (expanding WF Q2–Q4).
// (B) TURN RISK aimed at the "turned against by 3:00–5:00" losses: same anchors, but measured on rounds where the
//     18a call was right at 4:00 then turned by 5:00–6:00 (diagnostic: share with each flag vs held rounds).
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),M=60000,H=3600000,D=86400000,L=Math.log;
const ms=d=>{if(!d.length)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0,n:d.length};};
const side=(a,c)=>c?a.ya:a.na,n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)],cut=Math.floor(n*.75);
function rule(pu,a,m=3){if(pu==null||a.ya==null||a.na==null)return null;const c=pu>=.5?1:0,ask=side(a,c);if(ask<75||ask>90)return null;
 if(Math.max(pu,1-pu)*100-ask-feeP(ask)<m)return null;return{c,ask};}
function fav9193(o,a,pu){if(a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<91||ask>93)return null;if(pu!=null&&(pu>=.5?1:0)!==c)return null;return{c,ask};}
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const E18=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;return mk(o,rule(a.pu,a)||fav9193(o,a,a.pu));});
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${J(stat(E18.filter(Boolean)))}`);
// --- anchors (all from candles that closed before the 4:00 lock)
const openAt=t=>{for(let k=0;k<5;k++){const x=C[t+k*M];if(x)return x[3];}return null;};
const hiLo=(t0,t1)=>{let h=-1e9,l=1e9,m=0;for(let t=t0;t<t1;t+=M){const x=C[t];if(x){h=Math.max(h,x[2]);l=Math.min(l,x[1]);m++;}}return m>1000?[h,l]:null;};
const etOff=t=>t<Date.UTC(2026,10,1,6)?4:5;
const pdCache=new Map();
const A=R.map((o,i)=>{if(!E18[i])return null;const lock=o.t+4*M,sp=C[o.t+3*M];if(!sp)return null;const spot=sp[4];
 const r=[];for(let k=1;k<=60;k++){const a=C[lock-k*M],b=C[lock-(k+1)*M];if(a&&b)r.push(L(a[4]/b[4]));}if(r.length<40)return null;
 const sig=Math.sqrt(r.reduce((s,v)=>s+v*v,0)/r.length)*spot*Math.sqrt(11);
 const dUTC=Math.floor(o.t/D)*D,off=etOff(o.t)*H,dET=Math.floor((o.t-off)/D)*D+off,wd=new Date(dUTC).getUTCDay(),wk=dUTC-((wd+6)%7)*D,hr=Math.floor(o.t/H)*H;
 if(!pdCache.has(dUTC))pdCache.set(dUTC,hiLo(dUTC-D,dUTC));const pd=pdCache.get(dUTC);
 const an={dayUTC:openAt(dUTC),dayET:openAt(dET),week:openAt(wk),hour:hr===o.t?null:openAt(hr),pdh:pd?pd[0]:null,pdl:pd?pd[1]:null};
 return{spot,strike:o.strike,sig,c:E18[i].c,an};});
const ANK=['dayUTC','dayET','week','hour','pdh','pdl'];
const feat=(i,k,kind)=>{const a=A[i];if(!a)return null;const v=a.an[k];if(v==null||!a.strike)return null;const s=a.c?1:-1;
 if(kind==='with')return s*(a.spot-v)>0?1:0;
 if(kind==='betw')return (v-a.spot)*(v-a.strike)<0?1:0;
 if(kind==='near')return Math.abs(v-a.strike)<.5*a.sig?1:0;
 if(kind==='z')return s*(a.spot-v)/a.sig;};
// --- generic evaluation
const terc=(X,end)=>{const v=[];for(let i=0;i<end;i++)if(E18[i]&&X[i]!=null)v.push(X[i]);v.sort((a,b)=>a-b);return[v[Math.floor(v.length/3)],v[Math.floor(v.length*2/3)]];};
const grpT=(x,th)=>x<th[0]?0:x<th[1]?1:2;
const RF={flag:{skip1:g=>g===1?0:1,skip0:g=>g===0?0:1,x2_1:g=>g===1?2:1,x2_0:g=>g===0?2:1},
 terc:{skipHi:g=>g===2?0:1,skipLo:g=>g===0?0:1,x2Hi:g=>g===2?2:1,x2Lo:g=>g===0?2:1}};
const apply=(X,g,rf)=>E18.map((e,i)=>{if(!e||X[i]==null)return e;const k=rf(g(X[i]));return k===0?null:k===1?e:{...e,pnl:e.pnl*k};});
const res=[];
for(const k of ANK)for(const kind of['with','betw','near','z']){
 const X=R.map((o,i)=>feat(i,k,kind)),cov=E18.filter((e,i)=>e&&X[i]!=null).length;
 const isT=kind==='z',rules=isT?RF.terc:RF.flag;
 const G=end=>isT?(th=>x=>grpT(x,th))(terc(X,end)):x=>x;
 let line=`\n(A ${k}/${kind}) coverage ${cov} 18a bets`;
 if(isT){const th=terc(X,cut);line+=` terciles ${th.map(v=>v.toFixed(2)).join('/')}`;}
 console.log(line);
 const g0=G(cut),ng=isT?3:2;
 for(const[lab,a,b]of[['older 75%',0,cut],['newest 25%',cut,n]])console.log(`   ${lab}: `+[...Array(ng).keys()].map(q=>`${q}:${J(stat(E18.filter((e,i)=>e&&i>=a&&i<b&&X[i]!=null&&g0(X[i])===q)))}`).join(' | '));
 for(const[rn,rf]of Object.entries(rules)){
  const Aw=apply(X,G(n),rf),d=ms(DD(Aw,E18,0,n));
  const wf=[];let tb=0;for(let q=1;q<4;q++){const[a,b]=Qs(q);const Aq=apply(X,G(a),rf);const on=ms(DD(Aq,E18,0,a)).m>0;const S=on?Aq:E18;wf.push(...DD(S,E18,a,b));tb+=S.slice(a,b).filter(Boolean).length;}
  const w=ms(wf),l=ms(DD(apply(X,G(cut),rf),E18,cut,n));res.push({k,kind,rn,d:d.m,dse:d.se,w:w.m,wse:w.se,l:l.m,lse:l.se,tb});
  console.log(`   ${rn.padEnd(7)} Δ ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) | new25 (fixed on older) ${f(l.m)}±${l.se.toFixed(3)} | WF gated ${f(w.m)}±${w.se.toFixed(3)} (${(w.m/(w.se||1)).toFixed(1)} SE, ${tb} test bets)`);}
}
res.sort((a,b)=>b.w/(b.wse||1)-a.w/(a.wse||1));
console.log('\nTop 8 by WF SE:');for(const r of res.slice(0,8))console.log(`   ${r.k}/${r.kind}/${r.rn}: WF ${f(r.w)}±${r.wse.toFixed(3)} (${(r.w/(r.wse||1)).toFixed(1)} SE, ${r.tb}) | new25 ${f(r.l)}±${r.lse.toFixed(3)} | whole ${f(r.d)}±${r.dse.toFixed(3)}`);
console.log(`variants tested: ${res.length}`);
// --- (B) turn diagnostic: 18a bets that were right at 4:00 vs whether the read turned by 5:00/6:00
const turned=i=>{const o=R[i],e=E18[i];for(const s of[300,360]){const a=o.at[s];if(a&&a.pu!=null&&((a.pu>=.5?1:0)!==e.c))return 1;}return 0;};
console.log('\n(B) share of 18a bets with each flag: turned by 6:00 vs held');
const idx=E18.map((e,i)=>e&&A[i]?i:-1).filter(i=>i>=0),T1=idx.filter(i=>turned(i)),T0=idx.filter(i=>!turned(i));
console.log(`   turned ${T1.length} (won ${(T1.filter(i=>E18[i].won).length/T1.length*100).toFixed(0)}%), held ${T0.length}`);
for(const k of ANK)for(const kind of['with','betw','near']){const sh=S=>{const v=S.map(i=>feat(i,k,kind)).filter(x=>x!=null);return v.length?(v.reduce((s,x)=>s+x,0)/v.length*100).toFixed(0)+'% of '+v.length:'-';};
 console.log(`   ${(k+'/'+kind).padEnd(12)} turned ${sh(T1)} | held ${sh(T0)}`);}
fs.writeFileSync(process.env.OUT||'/dev/null',J(res));
// --- (A2) robustness of the top variant (pdl/z low tercile) by bet side and by half
{const X=R.map((o,i)=>feat(i,'pdl','z')),th=terc(X,cut);
 for(const c of[1,0])for(const[lab,a,b]of[['older',0,cut],['newest',cut,n]]){const g=q=>E18.filter((e,i)=>e&&e.c===c&&i>=a&&i<b&&X[i]!=null&&grpT(X[i],th)===q);
  console.log(`   pdl/z side ${c?'UP':'DOWN'} ${lab}: low ${J(stat(g(0)))} | mid ${J(stat(g(1)))} | high ${J(stat(g(2)))}`);}
 // baseline: doubling a random third of 18a bets
 let s=[];for(let r=0;r<200;r++){const A2=E18.map(e=>e&&Math.random()<1/3?{...e,pnl:e.pnl*2}:e);s.push(ms(DD(A2,E18,Qs(1)[0],n)).m);}
 console.log(`   random-third 2× baseline on Q2–Q4: mean ${f(s.reduce((a,b)=>a+b,0)/s.length)} ¢/round`);}
