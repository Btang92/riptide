// Dec 23 morning. CALIBRATION WINDOW for the read under 18a at the 4:00 lock.
// Untouched check: ROUNDS=/path/rounds-from-khist-server.json UNTIL=2026-10-20 CUT=8.66 node lab/replay/test-1223.mjs
// Live 2026-12-22a subtracts an offset from the price: median of the last 32 per-round samples (0 until 8 exist),
// sample = our price's 60-s average before the open − Kalshi's strike (the strike is the BRTI 60-s average before the open).
// Dec 22 eve found the previous round's offset alone tracks Kalshi's settlement value best (median miss $2.26 vs $3.45 for 32).
// Here: which offset window gives the most ¢/round after fees on 18a (fixed rule, nothing else changed)?
// Variants: raw (no offset, = 18a before 22a), last 1, median of last 4 / 8 / 16 / 32 (LIVE) / 96, mean of last 8.
// Coinbase 1-min candles stand in for the composite: 60-s average before the open ≈ (o+h+l+c)/4 of the minute before the open.
// Walk-forward: pick the best variant on older rounds (expanding, by quarter) and score it on the next quarter vs LIVE (32);
// final test = newest 25%. Also: read log-loss at 4:00 per variant, and an untouched check on server-history rounds before Oct 20.
import fs from 'fs';import {pUp} from './lib.mjs';import {feeP} from './sim.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),C=J('lab/data/candles.json'),R=J(process.env.ROUNDS||'lab/data/rounds.json').filter(o=>!process.env.UNTIL||o.t<Date.parse(process.env.UNTIL)),M=6e4,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const typ=t=>{const x=C[t];return x?(x[1]+x[2]+x[3]+x[4])/4:null;};
const med=a=>{const s=[...a].sort((p,q)=>p-q),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
// per-round offset sample, known at the open
const rs=R.filter(o=>o.strike&&o.at[240]&&o.at[240].ya!=null&&o.at[240].na!=null).sort((a,b)=>a.t-b.t);
const samp=new Map();for(const o of R){const v=typ(o.t-M);if(v!=null&&Math.abs(v-o.strike)<150)samp.set(o.t,v-o.strike);}
const allT=[...samp.keys()].sort((a,b)=>a-b);
const hist=(t,n)=>{const out=[];let i=allT.length-1;while(i>=0&&allT[i]>=t)i--;for(;i>=0&&out.length<n;i--){if(t-allT[i]>n*9e5*3)break;out.push(samp.get(allT[i]));}return out;};
const V={raw:()=>0,last1:t=>{const h=hist(t,1);return h.length?h[0]:0;},med4:t=>{const h=hist(t,4);return h.length>=2?med(h):0;},
 med8:t=>{const h=hist(t,8);return h.length>=4?med(h):0;},med16:t=>{const h=hist(t,16);return h.length>=8?med(h):0;},
 LIVE32:t=>{const h=hist(t,32);return h.length>=8?med(h):0;},med96:t=>{const h=hist(t,96);return h.length>=16?med(h):0;},
 mean8:t=>{const h=hist(t,8);return h.length>=4?h.reduce((a,b)=>a+b,0)/h.length:0;}};
const sig=(t,s)=>{const prev=[];for(let i=60;i>=0;i--){const x=C[t+s*1000-M-i*M];if(x)prev.push(x[4]);}if(prev.length<40)return null;let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return Math.sqrt(v/(prev.length-1)/60);};
const r18=(pu,a)=>{const c=pu>=.5?1:0,k=c?a.ya:a.na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=a.ya>=a.na?1:0,g=v?a.ya:a.na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
const rows=[];let chk=0,chkN=0;
for(const o of rs){const a=o.at[240],cm=C[o.t+240e3-M],sg=sig(o.t,240);if(!cm||!sg)continue;const spot=cm[4];
 const pr=pUp(spot,o.strike,660,sg);chk+=Math.abs(pr-a.pu);chkN++;
 const r={t:o.t,up:o.up,v:{},ll:{}};for(const[k,fn]of Object.entries(V)){const off=fn(o.t),pu=pUp(spot-off,o.strike,660,sg),z=r18(pu,a);
  const won=z?z.c===o.up:null;r.v[k]=z?{pnl:(won?100-z.k:-z.k)-feeP(z.k),won,k:z.k}:null;const q=Math.min(1-1e-6,Math.max(1e-6,pu));r.ll[k]=-(o.up?Math.log(q):Math.log(1-q));}
 rows.push(r);}
console.log('rounds',rows.length,new Date(rows[0].t).toISOString().slice(0,16),'→',new Date(rows.at(-1).t).toISOString().slice(0,16),'| raw pu rebuild check mean |Δ|',(chk/chkN).toFixed(5));
const offs=rows.map(r=>V.LIVE32(r.t));console.log('LIVE32 offset: median',med(offs).toFixed(2),'| last1 − LIVE32 sd',Math.sqrt(rows.map(r=>(V.last1(r.t)-V.LIVE32(r.t))**2).reduce((a,b)=>a+b,0)/rows.length).toFixed(2));
const S=(A,k)=>{const b=A.map(r=>r.v[k]).filter(Boolean),n=b.length;if(!n)return'0';const m=b.reduce((s,x)=>s+x.pnl,0)/n,se=Math.sqrt(b.reduce((s,x)=>s+(x.pnl-m)**2,0)/Math.max(1,n-1)/n);return`${n} ${Math.round(b.filter(x=>x.won).length/n*100)}% ${f(m)}±${se.toFixed(1)}`;};
const P=(A,k,base='LIVE32')=>{const d=A.map(r=>(r.v[k]?.pnl||0)-(r.v[base]?.pnl||0)),n=d.length,m=d.reduce((a,b)=>a+b,0)/n,se=Math.sqrt(d.reduce((a,b)=>a+(b-m)**2,0)/(n-1)/n);return{m,se,ch:A.filter(r=>!!r.v[k]!==!!r.v[base]||(r.v[k]&&r.v[base]&&r.v[k].k!==r.v[base].k)).length};};
const LL=(A,k)=>A.reduce((s,r)=>s+r.ll[k],0)/A.length;
const q=n=>Math.floor(rows.length*n),Q=[rows.slice(0,q(.25)),rows.slice(q(.25),q(.5)),rows.slice(q(.5),q(.75)),rows.slice(q(.75))];
console.log('\nvariant | all bets ¢/ct | Δ vs LIVE32 ¢/round (all) | per quarter Δ | newest 25% bets | newest Δ | log-loss×1000 − LIVE32 (all, newest)');
for(const k of Object.keys(V)){const p=P(rows,k),pq=Q.map(A=>f(P(A,k).m,3)).join('/'),pn=P(Q[3],k);
 console.log(k.padEnd(7),'|',S(rows,k).padEnd(18),'|',`${f(p.m,3)}±${p.se.toFixed(3)} (${p.ch} changed)`.padEnd(26),'|',pq,'|',S(Q[3],k).padEnd(16),'|',`${f(pn.m,3)}±${pn.se.toFixed(3)}`,'|',f((LL(rows,k)-LL(rows,'LIVE32'))*1000,2),f((LL(Q[3],k)-LL(Q[3],'LIVE32'))*1000,2));}
// walk-forward: expanding train, pick best ¢/round variant, score next quarter
let wf=[],picks=[];for(let i=1;i<4;i++){const tr=rows.slice(0,q(.25*i));let best=null,bm=-1e9;for(const k of Object.keys(V)){const b=tr.reduce((s,r)=>s+(r.v[k]?.pnl||0),0)/tr.length;if(b>bm){bm=b;best=k;}}picks.push(best);for(const r of Q[i])wf.push({r,k:best});}
{const d=wf.map(x=>(x.r.v[x.k]?.pnl||0)-(x.r.v.LIVE32?.pnl||0)),n=d.length,m=d.reduce((a,b)=>a+b,0)/n,se=Math.sqrt(d.reduce((a,b)=>a+(b-m)**2,0)/(n-1)/n);
 const bets=wf.filter(x=>x.r.v[x.k]).length;console.log('\nWF picks',picks.join(','),'| Δ vs LIVE32',f(m,3)+'±'+se.toFixed(3),'¢/round over',n,'rounds,',bets,'test bets');}
// pnl of the bets that differ (where variant bets and LIVE32 does not, and vice versa)
for(const k of['raw','last1','med8','med96']){const add=rows.filter(r=>r.v[k]&&!r.v.LIVE32).map(r=>r.v[k]),drop=rows.filter(r=>!r.v[k]&&r.v.LIVE32).map(r=>r.v.LIVE32);
 const s=b=>{const n=b.length;if(!n)return'0';const m=b.reduce((a,x)=>a+x.pnl,0)/n,se=Math.sqrt(b.reduce((a,x)=>a+(x.pnl-m)**2,0)/Math.max(1,n-1)/n);return`${n} ${f(m)}±${se.toFixed(1)}`;};
 console.log(`${k}: bets only it makes ${s(add)} | LIVE32-only bets it drops ${s(drop)}`);}
fs.writeFileSync('/tmp/claude-0/cal1223.json',JSON.stringify(rows.map(r=>({t:r.t,up:r.up,v:r.v}))));
// PART B. OFFSET-NOISE GATE: skip an 18a (LIVE32) bet when the calibrated cushion |price − offset − strike| is under k × sd of the
// last 16 offset samples (how unsure we are about the price Kalshi will settle on). k = 0.5/1/2/3; also skip when sd16 is in the top third.
{const sd=t=>{const h=hist(t,16);if(h.length<8)return null;const m=h.reduce((a,b)=>a+b,0)/h.length;return Math.sqrt(h.reduce((a,b)=>a+(b-m)**2,0)/(h.length-1));};
 const info=new Map();for(const o of rs){const cm=C[o.t+240e3-M];if(!cm)continue;info.set(o.t,{cush:Math.abs(cm[4]-V.LIVE32(o.t)-o.strike),sd:sd(o.t)});}
 const sds=rows.map(r=>info.get(r.t)?.sd).filter(x=>x!=null).sort((a,b)=>a-b),hi=process.env.CUT?+process.env.CUT:sds[Math.floor(sds.length*2/3)];
 console.log('\nPART B offset noise: sd16 median',sds[sds.length>>1].toFixed(2),'top-third cut',hi.toFixed(2));
 const G={k0_5:(c,s)=>c<0.5*s,k1:(c,s)=>c<s,k2:(c,s)=>c<2*s,k3:(c,s)=>c<3*s,sdTop3:(c,s)=>s>=hi};
 for(const[g,fn]of Object.entries(G)){const sk=[],kp=[];for(const r of rows){const b=r.v.LIVE32;if(!b)continue;const x=info.get(r.t);if(!x||x.sd==null){kp.push(b);continue;}(fn(x.cush,x.sd)?sk:kp).push(b);}
  const s=b=>{const n=b.length;if(!n)return'0';const m=b.reduce((a,x)=>a+x.pnl,0)/n,se=Math.sqrt(b.reduce((a,x)=>a+(x.pnl-m)**2,0)/Math.max(1,n-1)/n);return`${n} ${Math.round(b.filter(x=>x.won).length/n*100)}% ${f(m)}±${se.toFixed(1)}`;};
  const skN=rows.filter(r=>r.v.LIVE32&&info.get(r.t)?.sd!=null&&fn(info.get(r.t).cush,info.get(r.t).sd));const half=rows[q(.5)].t;
  const h1=skN.filter(r=>r.t<half).map(r=>r.v.LIVE32),h2=skN.filter(r=>r.t>=half).map(r=>r.v.LIVE32);
  console.log(g.padEnd(7),'skipped',s(sk).padEnd(18),'kept',s(kp).padEnd(18),'| skipped older half',s(h1),'newer half',s(h2));}}
