// Dec 28 morning. PRE-REGISTERED (written and committed before any result was read).
// Question: does the live 18a decision at 4:00 pay the right price, or would the same rule decided one minute earlier (3:00, cheaper
// asks, less known) or one minute later (5:00, more known, dearer asks) make more per round? Earlier tests (Nov 2 test-1102.mjs, Dec 15
// eve server ticks) used rebuilt rounds or stale server asks; this is the first test on the UNTOUCHED Kalshi /historical/ archive
// Jun 9 – Sep 19 2026 (1-minute YES bid/ask candle closes, dl.mjs endSec 300).
// Entry = LIVE 18a rule at decision second s: our ask 75–90¢ and read ≥ ask + fee + 3, else the 91–93¢ favourite when the read agrees
// (same LIVE() as test-exit.mjs). Read = pUp(Coinbase 1-min close ending at s − 22a offset, strike, 900 − s, σ of last 60 1-min moves).
// Ask at s = YES ask (UP) / 100 − YES bid (DOWN) candle close at s. Hold to settlement. Fee 0.07·P·(1−P). $75 daily cut omitted (never fired here).
//   T3 "decide at 3:00" (s = 180)     T5 "decide at 5:00" (s = 300)
// PASS (set now), each rule alone vs LIVE (s = 240), paired ¢ per archive round: full-archive Δ mean − 1 SE > 0, newest 25% of rounds Δ ≥ 0,
// both halves Δ ≥ 0, and 150+ bets for the rule. Two rules tested, so a pass below 2 SE is a lead only.
// Usage: node lab/hist18a/test-timing.mjs   (needs lab/data/hist18a.json + lab/data/candles-hist.json)
import fs from 'fs';import {pUp} from '../replay/lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4,feeP=a=>0.07*a*(100-a)/100,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const med=a=>{const s=[...a].sort((p,q)=>p-q),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const H=J('lab/data/hist18a.json'),C=J('lab/data/candles-hist.json');
const typ=t=>{const x=C[t];return x?(x[1]+x[2]+x[3]+x[4])/4:null;};
const quote=(cd,s)=>{const q=cd.find(x=>x[0]===s);if(!q||q[1]==null||q[2]==null)return null;const ya=q[2]*100,na=100-q[1]*100;return(ya<=0||na<=0||ya>=100||na>=100)?null:{ya,na};};
const R=[];for(const t of Object.keys(H.mk).map(Number).sort((a,b)=>a-b)){const m=H.mk[t];if(!m||m.r==null||!m.k)continue;const cd=H.cd[t]||[];
  if(!quote(cd,240))continue;R.push({t,k:m.k,up:m.r,cd});}
const samp=new Map();for(const o of R){const v=typ(o.t-M);if(v!=null&&Math.abs(v-o.k)<150)samp.set(o.t,v-o.k);}const allT=[...samp.keys()].sort((a,b)=>a-b);
const off=t=>{const out=[];let lo=0,hi=allT.length;while(lo<hi){const m=(lo+hi)>>1;if(allT[m]<t)lo=m+1;else hi=m;}for(let i=lo-1;i>=0&&out.length<32;i--){if(t-allT[i]>32*9e5*3)break;out.push(samp.get(allT[i]));}return out.length>=8?med(out):0;};
const sig=(t,s)=>{const prev=[];for(let i=60;i>=0;i--){const x=C[t+s*1e3-M-i*M];if(x)prev.push(x[4]);}if(prev.length<40)return null;let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return Math.sqrt(v/(prev.length-1)/60);};
const LIVE=(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=ya>=na?1:0,g=v?ya:na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
const bet=(o,s)=>{const q=quote(o.cd,s),cm=C[o.t+s*1e3-M],sg=sig(o.t,s);if(!q||!cm||!sg)return null;const z=LIVE(pUp(cm[4]-off(o.t),o.k,900-s,sg),q.ya,q.na);if(!z)return null;
  const won=z.c===o.up;return{won,k:z.k,pnl:(won?100-z.k:-z.k)-feeP(z.k)};};
const rows=R.filter(o=>C[o.t+240e3-M]&&sig(o.t,240)).map(o=>({t:o.t,L:bet(o,240),T3:bet(o,180),T5:bet(o,300)}));
const st=a=>{const b=a.filter(Boolean),N=b.length;if(!N)return'0 bets';const m=b.reduce((s,x)=>s+x.pnl,0)/N,se=Math.sqrt(b.reduce((s,x)=>s+(x.pnl-m)**2,0)/Math.max(1,N-1)/N);return`${N} bets ${Math.round(b.filter(x=>x.won).length/N*100)}% @${(b.reduce((s,x)=>s+x.k,0)/N).toFixed(1)}¢ ${f(m)}±${se.toFixed(1)}¢/ct`;};
const dlt=(rs,n)=>{const d=rs.map(r=>(r[n]?.pnl||0)-(r.L?.pnl||0)),N=d.length,m=d.reduce((x,y)=>x+y,0)/N,se=Math.sqrt(d.reduce((x,y)=>x+(y-m)**2,0)/(N-1)/N);return{m,se};};
const q=Math.floor(rows.length*.75),h=rows.length>>1,parts={all:rows,newest25:rows.slice(q),half1:rows.slice(0,h),half2:rows.slice(h)};
console.log(`archive rounds ${rows.length} ${new Date(rows[0].t).toISOString().slice(0,10)} → ${new Date(rows.at(-1).t).toISOString().slice(0,10)}; newest 25% from ${new Date(parts.newest25[0].t).toISOString().slice(0,10)}`);
for(const n of['L','T3','T5']){let line=(n==='L'?'LIVE 4:00':n==='T3'?'T3 decide 3:00':'T5 decide 5:00').padEnd(16)+st(rows.map(r=>r[n])).padEnd(42);
  if(n!=='L'){const D={};for(const p in parts){D[p]=dlt(parts[p],n);line+=` ${p} Δ ${f(D[p].m,3)}±${D[p].se.toFixed(3)}`;}
    const nb=rows.filter(r=>r[n]).length;line+=(D.all.m-D.all.se>0&&D.newest25.m>=0&&D.half1.m>=0&&D.half2.m>=0&&nb>=150)?'  → PASS':'  → FAIL';}
  console.log(line);}
// overlap diagnostics
for(const n of['T3','T5']){const both=rows.filter(r=>r[n]&&r.L),only=rows.filter(r=>r[n]&&!r.L),lonly=rows.filter(r=>!r[n]&&r.L);
  console.log(`  ${n}: same round as LIVE ${both.length} (${n} ${st(both.map(r=>r[n]))} | LIVE ${st(both.map(r=>r.L))}); ${n}-only ${st(only.map(r=>r[n]))}; LIVE-only ${st(lonly.map(r=>r.L))}`);}
