// Dec 16 morning. Both ideas run on the app's REAL entries (recorded 4:12–4:45 calls: real clock, real Kalshi ask, read after the app's own calibration;
// learned blocks not applied), since Nov 2 20:00 UTC. Baseline = live rule 18a on those entries.
// (A) RE-FIT THE BET RULE ON REAL ENTRIES: price band × margin × favourite add-on (18a's settings were chosen on exact-4:00 replay quotes).
// (B) 4:00 CONFIRMATION: take the live bet only if the 4:00 minute close (Kalshi quote + Coinbase read) supported it too
//     (needs a server fetch of Kalshi's 1-min candle). Several strengths; plus a cap on how far the ask rose since 4:00.
import fs from 'fs';import {R} from './sim.mjs';import {O,st,pr,ms,fee,f,rule} from './test-1215-eve.mjs';
const calls=new Map(JSON.parse(fs.readFileSync('lab/data/calls.json')).map(c=>[c.start,c])),RB=new Map(R.map(o=>[o.t,o]));
const T0=Date.UTC(2026,10,2,20);
const gen=(pu,ya,na,{lo,hi,m,add})=>{if(pu==null||ya==null||na==null)return null;const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=lo&&k<=hi&&p-k-fee(k)>=m)return{c,k};
 if(add){const fv=ya>=na?1:0,g=fv?ya:na;if(g>=add[0]&&g<=add[1]&&fv===c)return{c:fv,k:g};}return null;};
const LIVE={lo:75,hi:90,m:3,add:[91,93]};
const mk=(o,z)=>z?{...z,won:z.c===o.up,pnl:(z.c===o.up?100-z.k:-z.k)-fee(z.k)}:null;
const A=O.filter(o=>o.t>=T0&&o.ct>=240&&o.ct<=299).map(o=>{const c=calls.get(o.t),u=(x,p)=>x==='UP'?p:1-p;return{...o,pa:u(c.call,c.prob),pr:u(c.rawCall,c.rawProb),ya:c.ya,na:c.na,r:RB.get(o.t)?.at[240]};});
const n=A.length,Q=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)];
const iso=t=>new Date(t).toISOString().slice(0,16);
console.log(`${n} real entries ${iso(A[0].t)} → ${iso(A[n-1].t)}; with rebuilt 4:00 ${A.filter(o=>o.r).length}`);
function run(title,X,V,base,top=12){const N=X.length,q=i=>[Math.floor(N*i/4),Math.floor(N*(i+1)/4)];const P=k=>V[k],B=V[base];
 const d=(k,a,b)=>{const D=[];for(let i=a;i<b;i++)D.push((P(k)[i]?.pnl||0)-(B[i]?.pnl||0));return ms(D);};
 const ks=Object.keys(V),rows=ks.filter(k=>k!==base).map(k=>({k,w:d(k,0,N)}));
 console.log(`\n${title}: ${rows.length} settings, ${rows.filter(r=>r.w.m>0).length} positive. Baseline ${base}: ${st(B)} | quarters ${[0,1,2,3].map(i=>st(B.slice(...q(i)))).join(' / ')}`);
 for(const r of rows.sort((a,b)=>b.w.m/(b.w.se||1)-a.w.m/(a.w.se||1)).slice(0,top))console.log(`   ${r.k.padEnd(34)} ${f(r.w.m)}±${r.w.se.toFixed(3)} (${(r.w.m/(r.w.se||1)).toFixed(1)} SE) | ${[0,1,2,3].map(i=>f(d(r.k,...q(i)).m,2)).join('/')} | ${st(P(r.k))}`);
 const D=[],W=[],pk=[];let last;for(let i=1;i<4;i++){const[a,b]=q(i);let best=base,bv=0;for(const k of ks){const v=d(k,0,a).m;if(v>bv){bv=v;best=k;}}pk.push(best);for(let j=a;j<b;j++){D.push((P(best)[j]?.pnl||0)-(B[j]?.pnl||0));W.push(P(best)[j]);}last=[best,d(best,a,b),st(P(best).slice(a,b))];}
 const w=ms(D);console.log(`   WF Q2–Q4 picks ${pk.join(' → ')}: ${f(w.m)}±${w.se.toFixed(3)} (${(w.m/w.se).toFixed(1)} SE), test bets ${st(W)} vs live ${st(B.slice(q(1)[0]))}; newest 25% ${f(last[1].m)}±${last[1].se.toFixed(3)} (${last[2]})`);}
for(const[nm,p]of[['calibrated read','pa'],['raw read','pr']]){const V={live:A.map(o=>mk(o,gen(o[p],o.ya,o.na,LIVE)))};
 for(const lo of [60,65,70,75,78,80,82])for(const hi of [85,88,90,92])for(const m of [0,1,2,3,4,5,7])for(const add of [null,[91,93],[91,95]]){if(lo===75&&hi===90&&m===3&&add&&add[1]===93)continue;V[`${lo}–${hi} m${m} add ${add?add.join('–'):'none'}`]=A.map(o=>mk(o,gen(o[p],o.ya,o.na,{lo,hi,m,add})));}
 run(`(A) RE-FIT, ${nm}`,A,V,'live');}
const X=A.filter(o=>o.r&&o.r.f);
for(const[nm,p]of[['calibrated read','pa'],['raw read','pr']]){const L=X.map(o=>mk(o,gen(o[p],o.ya,o.na,LIVE))),V={live:L};
 const keep=(k,g)=>V[k]=L.map((e,i)=>e&&g(X[i].r,e)?e:null);const sd=(a,e)=>e.c?a.ya:a.na,rd=(a,e)=>e.c?a.pu:1-a.pu;
 keep('4:00 rule cleared, same side',(a,e)=>rule(a.pu,a.ya,a.na)?.c===e.c);
 for(const m of [0,1,2,3])keep(`4:00 read ≥ 4:00 ask+fee+${m}`,(a,e)=>rd(a,e)*100>=sd(a,e)+fee(sd(a,e))+m);
 for(const b of [65,70,75])keep(`4:00 ask ≥ ${b}`,(a,e)=>sd(a,e)>=b);
 for(const j of [0,2,4,6,10])keep(`ask rose ≤ ${j}¢ since 4:00`,(a,e)=>e.k-sd(a,e)<=j);
 for(const j of [0,2,4,6])keep(`ask rose ≥ −${j}¢ since 4:00`,(a,e)=>e.k-sd(a,e)>=-j);
 V['also add 4:00-only bets at real ask']=X.map((o,i)=>{if(L[i])return L[i];const z=rule(o.r.pu,o.r.ya,o.r.na);if(!z)return null;const k=z.c?o.ya:o.na;return k>=75&&k<=93?mk(o,{c:z.c,k}):null;});
 run(`(B) 4:00 CONFIRMATION, ${nm} (${X.length} rounds)`,X,V,'live',20);
 for(const[t,g]of[['entry ≤4:20',o=>o.ct<=260],['entry 4:30–4:50',o=>o.ct>=270&&o.ct<=290]]){const c=V['4:00 rule cleared, same side'];console.log(`   ${t}: confirmed ${st(c.filter((e,i)=>g(X[i])))}; not confirmed ${st(L.filter((e,i)=>e&&!c[i]&&g(X[i])))}`);}}
