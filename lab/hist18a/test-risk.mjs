// Dec 25 morning. PRE-REGISTERED (written and committed before any result was read).
// RISK LIMITS on the live 18a bet rule, on the UNTOUCHED Kalshi /historical/ archive Jun 9 – Sep 19 2026.
// The daily $75 loss cut went live Dec 24 without a held-out test; this checks its level and one streak-pause family.
// Bet rule = LIVE (same as test-1224-eve.mjs): our side's ask 75–90¢ and read ≥ ask + fee + 3, else the 91–93¢ favourite when the
// read agrees. Read = pUp(Coinbase 4:00 close − 22a offset, strike, 660 s, σ of last 60 1-min moves). Fee 0.07·P·(1−P).
// $25 per bet, contracts = floor(25/ask$). Every bet settles before the next round's 4:00 decision.
// Settings (11): daily loss cut (ET day, stop new bets once settled P&L ≤ −X) X = none / 50 / 75 (LIVE) / 100 / 150;
//   streak pause: after N straight losing bets, skip the next K rounds (K rounds of 15 min), N∈{2,3} × K∈{4,8,16}, each with the $75 cut.
// Walk-forward: choose the setting with the best total $ on the OLDER 75% of archive rounds, score it on the NEWEST 25%.
// PASS (set now): the WF pick is not LIVE, its newest-25% Δ vs LIVE (¢/round, paired) has mean − 1 SE > 0, it makes 150+ bets
// on the full archive, and its full-archive Δ ≥ 0. Also reported for every setting: bets, ¢/ct, $ total, max drawdown $.
// Usage: node lab/hist18a/test-risk.mjs   (needs lab/data/hist18a.json + lab/data/candles-hist.json)
import fs from 'fs';import {pUp,et} from '../replay/lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4,feeP=a=>0.07*a*(100-a)/100,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const med=a=>{const s=[...a].sort((p,q)=>p-q),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const H=J('lab/data/hist18a.json'),C=J('lab/data/candles-hist.json');
const typ=t=>{const x=C[t];return x?(x[1]+x[2]+x[3]+x[4])/4:null;};
const R=[];for(const t of Object.keys(H.mk).map(Number).sort((a,b)=>a-b)){const m=H.mk[t];if(!m||m.r==null||!m.k)continue;const q=(H.cd[t]||[]).find(x=>x[0]===240);if(!q||q[1]==null||q[2]==null)continue;
  const ya=q[2]*100,na=100-q[1]*100;if(ya<=0||na<=0||ya>=100||na>=100)continue;R.push({t,k:m.k,up:m.r,ya,na});}
const samp=new Map();for(const o of R){const v=typ(o.t-M);if(v!=null&&Math.abs(v-o.k)<150)samp.set(o.t,v-o.k);}const allT=[...samp.keys()].sort((a,b)=>a-b);
const off=t=>{const out=[];let lo=0,hi=allT.length;while(lo<hi){const m=(lo+hi)>>1;if(allT[m]<t)lo=m+1;else hi=m;}for(let i=lo-1;i>=0&&out.length<32;i--){if(t-allT[i]>32*9e5*3)break;out.push(samp.get(allT[i]));}return out.length>=8?med(out):0;};
const sig=t=>{const prev=[];for(let i=60;i>=0;i--){const x=C[t+240e3-M-i*M];if(x)prev.push(x[4]);}if(prev.length<40)return null;let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return Math.sqrt(v/(prev.length-1)/60);};
const LIVE=(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=ya>=na?1:0,g=v?ya:na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
const rows=[];for(const o of R){const cm=C[o.t+240e3-M],sg=sig(o.t);if(!cm||!sg)continue;const z=LIVE(pUp(cm[4]-off(o.t),o.k,660,sg),o.ya,o.na),e=et(o.t);
  let b=null;if(z){const won=z.c===o.up,pc=(won?100-z.k:-z.k)-feeP(z.k),q=Math.floor(25/(z.k/100));b={pnl:pc,won,k:z.k,usd:pc*q/100};}rows.push({t:o.t,day:`${e.y}-${e.mo}-${e.d}`,b});}
const SET={none:{cut:null},cut50:{cut:50},LIVE:{cut:75},cut100:{cut:100},cut150:{cut:150}};
for(const N of[2,3])for(const K of[4,8,16])SET[`streak${N}x${K}`]={cut:75,N,K};
function run(A,s){// returns per-round taken bet or null
  const out=[];let day=null,cum=0,streak=0,pauseTo=-1;
  A.forEach((r,i)=>{if(r.day!==day){day=r.day;cum=0;}let x=r.b;
    if(x&&s.cut!=null&&cum<=-s.cut)x=null;if(x&&s.N&&i<=pauseTo)x=null;
    if(x){cum+=x.usd;if(x.won)streak=0;else if(++streak>=s.N&&s.N){pauseTo=i+s.K;streak=0;}}out.push(x);});return out;}
const st=b0=>{const b=b0.filter(Boolean),N=b.length;if(!N)return{N,usd:0,txt:'0 bets'};const m=b.reduce((s,x)=>s+x.pnl,0)/N,se=Math.sqrt(b.reduce((s,x)=>s+(x.pnl-m)**2,0)/Math.max(1,N-1)/N);
  let eq=0,pk=0,dd=0;for(const x of b){eq+=x.usd;pk=Math.max(pk,eq);dd=Math.min(dd,eq-pk);}const usd=b.reduce((s,x)=>s+x.usd,0);
  return{N,usd,txt:`${N} bets ${Math.round(b.filter(x=>x.won).length/N*100)}% ${f(m)}±${se.toFixed(1)}¢/ct $${f(usd,0)} maxDD $${dd.toFixed(0)}`};};
const dlt=(a,b)=>{const d=a.map((x,i)=>(x?.pnl||0)-(b[i]?.pnl||0)),N=d.length,m=d.reduce((x,y)=>x+y,0)/N,se=Math.sqrt(d.reduce((x,y)=>x+(y-m)**2,0)/(N-1)/N);return{m,se,txt:`${f(m,3)}±${se.toFixed(3)} ¢/round`};};
const q=Math.floor(rows.length*.75),old=rows.slice(0,q),neu=rows.slice(q);
console.log(`archive rounds ${rows.length} ${new Date(rows[0].t).toISOString().slice(0,10)} → ${new Date(rows.at(-1).t).toISOString().slice(0,10)}; test from ${new Date(neu[0].t).toISOString().slice(0,10)}`);
const res={};for(const[n,s]of Object.entries(SET)){const all=run(rows,s),o=run(old,s),w=run(neu,s);res[n]={all,o,w};}
for(const n in SET){const r=res[n];console.log(n.padEnd(11),'all',st(r.all).txt.padEnd(52),'Δ',n==='LIVE'?'—':dlt(r.all,res.LIVE.all).txt,'| old $',f(st(r.o).usd,0),'| new',st(r.w).txt,'Δ',n==='LIVE'?'—':dlt(r.w,res.LIVE.w).txt);}
const pick=Object.keys(SET).reduce((a,b)=>st(res[b].o).usd>st(res[a].o).usd?b:a,'LIVE');
const dw=dlt(res[pick].w,res.LIVE.w),da=dlt(res[pick].all,res.LIVE.all),ok=pick!=='LIVE'&&dw.m-dw.se>0&&st(res[pick].all).N>=150&&da.m>=0;
console.log(`\nWF pick on older 75%: ${pick}; newest 25% Δ vs LIVE ${dw.txt}; full Δ ${da.txt} → ${ok?'PASS':'FAIL'}`);
const cutDays=new Set();{let day=null,cum=0;for(const r of rows){if(r.day!==day){day=r.day;cum=0;}if(r.b){if(cum<=-75){cutDays.add(r.day);continue;}cum+=r.b.usd;}}}
console.log('days on which the $75 cut stopped at least one bet:',cutDays.size,'of',new Set(rows.map(r=>r.day)).size);
