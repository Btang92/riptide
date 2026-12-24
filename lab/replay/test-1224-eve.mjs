// Dec 24 eve. PRE-REGISTERED (written and committed before any result was read).
// Brandon's three filters on the live 18a bet rule (chat, Dec 24), each ALONE, nothing tuned:
//   LIVE : our side's ask 75–90¢ and read ≥ ask + fee + 3 ("band"), else the 91–93¢ favourite when the read agrees ("add-on").
//   A    : LIVE, but the band starts at 80¢ (ask 80–90¢). Add-on unchanged.
//   B    : LIVE, but skip UP bets whose ask is under 85¢. Add-on unchanged (its asks are ≥91¢ anyway).
//   C    : LIVE, but bet only when read − ask (edge before fee, in ¢) is 5–10 — applied to every bet, band and add-on.
// Fee 0.07·P·(1−P) per contract. Decision at the 4:00 checkpoint (rebuilt read from Coinbase 1-min, 660 s left, 22a offset =
// median of the last 32 per-round gaps). Daily loss cut (live since Dec 24): $25 per bet, contracts = floor(25/ask$);
// once settled P&L that ET day is ≤ −$75, no more bets that day. Applied to every rule using its own P&L.
// Samples: (1) the lab's rebuilt rounds (khist Sep 20–Oct 20 + server checkpoints Oct 20→now) — older half / newer half /
// newest 25% reported; this overlaps the server calls the filters were picked from, so it is NOT clean evidence.
// (2) Kalshi /historical/ Jun 9–Sep 19 (lab/data/hist18a.json, 4:00 candle-close asks) — untouched; this decides.
// PASS (set now): on the untouched archive the filter's Δ vs LIVE in ¢/round has mean − 1 SE > 0, the filter makes 150+ bets,
// AND its Δ on the rebuilt newer half is ≥ 0. Otherwise no proposal. Also reported: ¢/contract, bets, win %, max drawdown ($).
// DATA FIX (made before results were read): the rebuilt sample uses same-second Kalshi minute quotes only (khist-server Sep 20–Oct 20 +
// lab/kxrebuild Oct 29–Dec 24 → lab/data/rounds-1224.json, src kh), not server checkpoints (their asks are ~20 s stale; see notebook data limits).
// Usage: node lab/replay/test-1224-eve.mjs
import fs from 'fs';import {pUp,et} from './lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4,feeP=a=>0.07*a*(100-a)/100,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const med=a=>{const s=[...a].sort((p,q)=>p-q),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
function mkOff(list,C){// list: [{t,k}] ; offset sample = Coinbase typical price of the minute before the open − strike
  const typ=t=>{const x=C[t];return x?(x[1]+x[2]+x[3]+x[4])/4:null;};const samp=new Map();
  for(const o of list){const v=typ(o.t-M);if(v!=null&&Math.abs(v-o.k)<150)samp.set(o.t,v-o.k);}const allT=[...samp.keys()].sort((a,b)=>a-b);
  return t=>{const out=[];let lo=0,hi=allT.length;while(lo<hi){const m=(lo+hi)>>1;if(allT[m]<t)lo=m+1;else hi=m;}
    for(let i=lo-1;i>=0&&out.length<32;i--){if(t-allT[i]>32*9e5*3)break;out.push(samp.get(allT[i]));}return out.length>=8?med(out):0;};}
const sigOf=(C,t)=>{const prev=[];for(let i=60;i>=0;i--){const x=C[t+240e3-M-i*M];if(x)prev.push(x[4]);}if(prev.length<40)return null;let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return Math.sqrt(v/(prev.length-1)/60);};
const RULES={
 LIVE:(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k,p,part:'band'};const v=ya>=na?1:0,g=v?ya:na;return g>=91&&g<=93&&v===c?{c:v,k:g,p,part:'add'}:null;},
};
RULES.A=(pu,ya,na)=>{const z=RULES.LIVE(pu,ya,na);return z&&z.part==='band'&&z.k<80?null:z;};
RULES.B=(pu,ya,na)=>{const z=RULES.LIVE(pu,ya,na);return z&&z.c===1&&z.k<85?null:z;};
RULES.C=(pu,ya,na)=>{const z=RULES.LIVE(pu,ya,na);return z&&(z.p-z.k<5||z.p-z.k>10)?null:z;};
function build(rounds,C){// rounds: [{t,k,up,ya,na}] sorted
  const off=mkOff(rounds,C),rows=[];
  for(const o of rounds){const cm=C[o.t+240e3-M],sg=sigOf(C,o.t);if(!cm||!sg)continue;const pu=pUp(cm[4]-off(o.t),o.k,660,sg),r={t:o.t,day:(()=>{const e=et(o.t);return`${e.y}-${e.mo}-${e.d}`;})(),b:{}};
    for(const[n,fn]of Object.entries(RULES)){const z=fn(pu,o.ya,o.na);if(!z){r.b[n]=null;continue;}const won=z.c===o.up,pc=(won?100-z.k:-z.k)-feeP(z.k),q=Math.floor(25/(z.k/100));r.b[n]={pnl:pc,won,k:z.k,q,usd:pc*q/100};}
    rows.push(r);}
  // daily loss cut per rule
  for(const n of Object.keys(RULES)){let day=null,cum=0;for(const r of rows){if(r.day!==day){day=r.day;cum=0;}const z=r.b[n];if(!z)continue;if(cum<=-75){r.b[n]=null;continue;}cum+=z.usd;}}
  return rows;}
const st=(A,n)=>{const b=A.map(r=>r.b[n]).filter(Boolean),N=b.length;if(!N)return{txt:'0 bets',N:0};const m=b.reduce((s,x)=>s+x.pnl,0)/N,se=Math.sqrt(b.reduce((s,x)=>s+(x.pnl-m)**2,0)/Math.max(1,N-1)/N);
  let eq=0,pk=0,dd=0;for(const x of b){eq+=x.usd;pk=Math.max(pk,eq);dd=Math.min(dd,eq-pk);}
  return{N,m,se,txt:`${N} bets ${Math.round(b.filter(x=>x.won).length/N*100)}% @${(b.reduce((s,x)=>s+x.k,0)/N).toFixed(1)}¢ ${f(m)}±${se.toFixed(1)}¢/ct  $${f(b.reduce((s,x)=>s+x.usd,0),0)} maxDD $${dd.toFixed(0)}`};};
const pr=(A,n)=>{const d=A.map(r=>(r.b[n]?.pnl||0)-(r.b.LIVE?.pnl||0)),N=d.length,m=d.reduce((x,y)=>x+y,0)/N,se=Math.sqrt(d.reduce((x,y)=>x+(y-m)**2,0)/(N-1)/N);return{m,se,txt:`${f(m,3)}±${se.toFixed(3)} ¢/round`};};
function report(name,rows){console.log(`\n=== ${name}: ${rows.length} rounds ${new Date(rows[0].t).toISOString().slice(0,10)} → ${new Date(rows.at(-1).t).toISOString().slice(0,10)}`);
  const h=rows.length>>1,q=Math.floor(rows.length*.75),parts={all:rows,older:rows.slice(0,h),newer:rows.slice(h),newest25:rows.slice(q)};const out={};
  for(const n of Object.keys(RULES)){out[n]={};console.log(` ${n}`);for(const[p,A]of Object.entries(parts)){const s=st(A,n),d=pr(A,n);out[n][p]={...s,d};console.log(`   ${p.padEnd(8)} ${s.txt.padEnd(62)} Δ vs LIVE ${n==='LIVE'?'—':d.txt}`);}}
  return out;}
// (1) rebuilt rounds
const C=J('lab/data/candles.json'),R=J(process.env.ROUNDS||'lab/data/rounds-1224.json').filter(o=>(o.src||'kh')==='kh'&&o.strike&&o.at[240]&&o.at[240].ya!=null&&o.at[240].na!=null).map(o=>({t:o.t,k:o.strike,up:o.up,ya:o.at[240].ya,na:o.at[240].na})).sort((a,b)=>a.t-b.t);
const rec=report('REBUILT (overlaps the discovery sample)',build(R,C));
// (2) untouched archive
const H=J('lab/data/hist18a.json'),CH=J('lab/data/candles-hist.json'),HR=[];
for(const t of Object.keys(H.mk).map(Number).sort((a,b)=>a-b)){const m=H.mk[t];if(!m||m.r==null||!m.k)continue;const q=(H.cd[t]||[]).find(x=>x[0]===240);if(!q||q[1]==null||q[2]==null)continue;
  const ya=q[2]*100,na=100-q[1]*100;if(ya<=0||na<=0||ya>=100||na>=100)continue;HR.push({t,k:m.k,up:m.r,ya,na});}
const arc=report('UNTOUCHED ARCHIVE Jun 9–Sep 19 (decides)',build(HR,CH));
console.log('\nVERDICT (pre-registered: archive Δ mean−1SE>0, 150+ bets, rebuilt newer-half Δ ≥ 0)');
for(const n of ['A','B','C']){const a=arc[n].all,ok=a.d.m-a.d.se>0&&a.N>=150&&rec[n].newer.d.m>=0;console.log(` ${n}: archive Δ ${a.d.txt}, ${a.N} bets; rebuilt newer Δ ${rec[n].newer.d.txt} → ${ok?'PASS':'FAIL'}`);}
