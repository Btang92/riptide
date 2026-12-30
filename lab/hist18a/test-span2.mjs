// Dec 30 morning. PRE-REGISTERED (written and committed before any result was read).
// A SECOND untouched Kalshi /historical/ span: Mar 1 – Jun 8 2026 (lab/hist18a/dl.mjs 2026-03-01 2026-06-08; cb.mjs 2026-02-27 2026-06-10).
// No lab test has ever used rounds before Jun 9. Purpose: fresh-span check of the three leads that only a NEW span can settle
// (NEXT RUN list, Dec 29 eve):
//   S5   = second-chance 5:00: if the live 4:00 decision makes no bet, run the same LIVE rule at the 5:00 candle close (passed Jun–Sep at 1.2 SE).
//   SAT  = skipAgainstTrend: skip 18a bets whose side opposes the app's TRENDING regime (Jun–Sep Δ +0.035±0.027, 1.3 SE).
//   CHT  = churn top tercile only: bet only when churn ratio (contracts 0:00–4:00 ÷ OI at 4:00, ÷ its median over the previous 96 rounds)
//          is at or above the 67th percentile of that ratio among this span's LIVE bets (cut set from the ratio alone, outcome-blind).
//          Post-hoc Jun–Sep lead: top tercile +5.2±2.1 vs +1.4/+1.7.
//   CH1  = skip when that churn ratio < 1.0 (below its own 96-round median), a cut needing no fitting.
// Same LIVE() rule, read (pUp with 660 s / 600 s left), offset (median of last 32 gaps) and σ (last 60 one-minute moves) as test-second / test-trend / test-oi.
// Hold to settlement; fee 0.07·P·(1−P) per contract. Daily $75 loss cut never fired on the archive (test-risk), so not modelled.
// PASS (set now), paired ¢ per span round vs LIVE: full-span Δ mean − 1 SE > 0, newest 25% Δ ≥ 0, both halves Δ ≥ 0,
// S5 needs 150+ add-on bets; filters must keep 150+ bets and remove 30+. Four candidates, so anything under 2 SE is a lead only.
// A candidate becomes proposable only if it passes here AND passed on Jun–Sep (S5, SAT) — CHT/CH1 would need a third span.
// Usage: node lab/hist18a/test-span2.mjs   (needs lab/data/hist18a.json + lab/data/candles-hist.json for the span)
import fs from 'fs';import {pUp} from '../replay/lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4,feeP=a=>0.07*a*(100-a)/100,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const med=a=>{const s=[...a].sort((p,q)=>p-q),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const H=J('lab/data/hist18a.json'),C=J('lab/data/candles-hist.json');
const typ=t=>{const x=C[t];return x?(x[1]+x[2]+x[3]+x[4])/4:null;};
const quote=(cd,s)=>{const q=cd.find(x=>x[0]===s);if(!q||q[1]==null||q[2]==null)return null;const ya=q[2]*100,na=100-q[1]*100;return(ya<=0||na<=0||ya>=100||na>=100)?null:{ya,na};};
const R=[];for(const t of Object.keys(H.mk).map(Number).sort((a,b)=>a-b)){const m=H.mk[t];if(!m||m.r==null||!m.k)continue;const cd=H.cd[t]||[];
  if(!quote(cd,240))continue;const v=cd.filter(x=>x[0]<=240&&x[3]!=null),q4=cd.find(x=>x[0]===240);
  const vol=v.length?v.reduce((s,x)=>s+x[3],0):null,oi=q4&&q4[4]!=null?q4[4]:null;R.push({t,k:m.k,up:m.r,cd,ch:oi>0&&vol!=null?vol/oi:null});}
for(let i=0;i<R.length;i++){const prev=[];for(let j=i-1;j>=0&&prev.length<96;j--){if(R[i].t-R[j].t>96*9e5*2)break;if(R[j].ch!=null)prev.push(R[j].ch);}
  R[i].chr=prev.length>=48&&R[i].ch!=null&&med(prev)>0?R[i].ch/med(prev):null;}
const samp=new Map();for(const o of R){const v=typ(o.t-M);if(v!=null&&Math.abs(v-o.k)<150)samp.set(o.t,v-o.k);}const allT=[...samp.keys()].sort((a,b)=>a-b);
const off=t=>{const out=[];let lo=0,hi=allT.length;while(lo<hi){const m=(lo+hi)>>1;if(allT[m]<t)lo=m+1;else hi=m;}for(let i=lo-1;i>=0&&out.length<32;i--){if(t-allT[i]>32*9e5*3)break;out.push(samp.get(allT[i]));}return out.length>=8?med(out):0;};
const sig=(t,s)=>{const prev=[];for(let i=60;i>=0;i--){const x=C[t+s*1e3-M-i*M];if(x)prev.push(x[4]);}if(prev.length<40)return null;let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return Math.sqrt(v/(prev.length-1)/60);};
const LIVE=(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=ya>=na?1:0,g=v?ya:na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
function regime(T){const c=[];for(let i=30;i>=1;i--){const x=C[T-i*M];if(x)c.push(x);}if(c.length<20)return null;
  const cl=c.map(x=>x[4]),n=cl.length,xm=(n-1)/2,ym=cl.reduce((a,b)=>a+b)/n;let num=0,den=0;cl.forEach((y,i)=>{num+=(i-xm)*(y-ym);den+=(i-xm)**2;});
  const slope=num/den,atr=c.reduce((s,x)=>s+(x[2]-x[1]),0)/n,st=Math.abs(slope*n)/atr;return st>4?(slope>0?'TU':'TD'):'C';}
const bet=(o,s)=>{const q=quote(o.cd,s),cm=C[o.t+s*1e3-M],sg=sig(o.t,s);if(!q||!cm||!sg)return null;const z=LIVE(pUp(cm[4]-off(o.t),o.k,900-s,sg),q.ya,q.na);if(!z)return null;
  const won=z.c===o.up;return{won,c:z.c,k:z.k,chr:o.chr,pnl:(won?100-z.k:-z.k)-feeP(z.k)};};
const rows=R.filter(o=>C[o.t+240e3-M]&&sig(o.t,240)).map(o=>{const L=bet(o,240),A5=L?null:bet(o,300),rg=regime(o.t+240e3);return{t:o.t,L,A5,S5:L||A5,rg};});
const Lb=rows.map(r=>r.L).filter(Boolean),cv=Lb.filter(x=>x.chr!=null).map(x=>x.chr).sort((a,b)=>a-b),CUT=cv[Math.floor(cv.length*2/3)];
for(const r of rows){const L=r.L;r.SAT=L&&((r.rg==='TU'&&L.c===0)||(r.rg==='TD'&&L.c===1))?null:L;
  r.CHT=L&&!(L.chr!=null&&L.chr>=CUT)?null:L; r.CH1=L&&L.chr!=null&&L.chr<1?null:L;}
const st=a=>{const b=a.filter(Boolean),N=b.length;if(!N)return"0 bets";const m=b.reduce((s,x)=>s+x.pnl,0)/N,se=Math.sqrt(b.reduce((s,x)=>s+(x.pnl-m)**2,0)/Math.max(1,N-1)/N);return`${N} bets ${Math.round(b.filter(x=>x.won).length/N*100)}% @${(b.reduce((s,x)=>s+x.k,0)/N).toFixed(1)}¢ ${f(m)}±${se.toFixed(1)}¢/ct`;};
const dlt=(rs,n)=>{const d=rs.map(r=>(r[n]?.pnl||0)-(r.L?.pnl||0)),N=d.length,m=d.reduce((x,y)=>x+y,0)/N,se=Math.sqrt(d.reduce((x,y)=>x+(y-m)**2,0)/(N-1)/N);return{m,se};};
const q=Math.floor(rows.length*.75),h=rows.length>>1,parts={all:rows,newest25:rows.slice(q),half1:rows.slice(0,h),half2:rows.slice(h)};
console.log(`span rounds ${rows.length} ${new Date(rows[0].t).toISOString().slice(0,10)} → ${new Date(rows.at(-1).t).toISOString().slice(0,10)}; LIVE bets with churn ratio ${cv.length}, top-tercile cut ${CUT?.toFixed(3)}`);
console.log("LIVE 4:00".padEnd(10)+st(rows.map(r=>r.L)));
for(const n of ["S5","SAT","CHT","CH1"]){const D={};let line=n.padEnd(10)+st(rows.map(r=>r[n])).padEnd(40);
  const kept=rows.filter(r=>r[n]).length,rem=rows.filter(r=>r.L&&!r[n]).length,add=rows.filter(r=>r.A5).length;
  line+=n==="S5"?` add-on ${st(rows.map(r=>r.A5))} |`:` removed ${st(rows.filter(r=>r.L&&!r[n]).map(r=>r.L))} |`;
  for(const p in parts){D[p]=dlt(parts[p],n);line+=` ${p} Δ ${f(D[p].m,3)}±${D[p].se.toFixed(3)}`;}
  const ok=D.all.m-D.all.se>0&&D.newest25.m>=0&&D.half1.m>=0&&D.half2.m>=0&&(n==="S5"?add>=150:kept>=150&&rem>=30);
  console.log(line+(ok?"  → PASS":"  → FAIL"));}
console.log("Diagnostics (do not act):");
for(const g of['TU','TD','C'])console.log(`  LIVE bets in regime ${g}: ${st(rows.filter(r=>r.rg===g).map(r=>r.L))}`);
const t1=cv[Math.floor(cv.length/3)];for(const [l,fn] of [[`churn <${t1?.toFixed(2)}`,x=>x.chr<t1],["churn mid",x=>x.chr>=t1&&x.chr<CUT],[`churn ≥${CUT?.toFixed(2)}`,x=>x.chr>=CUT]])console.log("  "+l.padEnd(18)+st(Lb.filter(x=>x.chr!=null&&fn(x))));
const mo={};for(const r of rows){const k=new Date(r.t).toISOString().slice(0,7);(mo[k]=mo[k]||[]).push(r.L);}for(const k in mo)console.log(`  LIVE ${k}: ${st(mo[k])}`);
