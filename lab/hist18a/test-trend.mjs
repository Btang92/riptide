// Dec 28 evening. PRE-REGISTERED (written and committed before any result was read).
// TREND REGIME / MOMENTUM filters under the live 18a rule, aimed at the two autopsy groups that have stayed weak for weeks:
// "TRENDING UP" regime calls (−2.2¢/ct, n≈1,155) and calls against the last-5-min momentum (−4.7¢/ct, n≈177).
// Neither was ever tested as a skip on untouched data (Nov 19 momentum guard was on rebuilt rounds only; Dec 5 side-vs-trend was a watch).
// Regime = the app's regime(): last 30 closed Coinbase 1-min candles before the 4:00 decision, OLS slope × 30 ÷ mean(high−low);
//   strength > 4 → TRENDING UP / DOWN by slope sign, else CONSOLIDATION.
// m5 = ln(4:00 close ÷ close 5 min earlier) ÷ (σ60 · √300) (lib feats m5); "against" = |m5| ≥ 0.3 and sign opposite the bet side (autopsy rule).
// Bet rule = LIVE (as test-q45.mjs): our side's ask 75–90¢ and read ≥ ask + fee + 3, else the 91–93¢ favourite when the read agrees;
// daily $75 loss cut included. Fee 0.07·P·(1−P). $25 per bet for $ totals.
// Part A, UNTOUCHED Kalshi /historical/ archive Jun 9–Sep 19 2026 (lab/data/hist18a.json + candles-hist.json), read as test-q45.mjs.
// Part B, REBUILT rounds from Nov 22 2026 to now (lab/data/rounds.json at[240] + lab/data/candles.json for the regime).
// Candidates: skipTU (skip 18a bets in TRENDING UP), skipAgainstTrend (skip bets whose side opposes a trending regime),
//   skipMomAgainst (skip bets against 5-min momentum). Placebo (printed only): skipTD (skip TRENDING DOWN).
// PASS (set now, per candidate): Part A Δ(candidate − LIVE) ¢/round paired has mean − 1 SE > 0, the candidate keeps 150+ bets in
//   Part A, both Part A halves (by time) Δ ≥ 0, and Part B Δ ≥ 0. Three candidates are tested, so a pass below 2 SE is a lead only.
// Usage: node lab/hist18a/test-trend.mjs [A|B|AB]
import fs from 'fs';import {pUp,et} from '../replay/lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4,feeP=a=>0.07*a*(100-a)/100,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const med=a=>{const s=[...a].sort((p,q)=>p-q),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n};const m=d.reduce((s,v)=>s+v,0)/n;return{m,se:n>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n):0,n};};
const LIVE=(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=ya>=na?1:0,g=v?ya:na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
const mk=(z,up)=>{if(!z)return null;const won=z.c===up,pc=(won?100-z.k:-z.k)-feeP(z.k);return{pnl:pc,won,k:z.k,c:z.c,usd:pc*Math.floor(25/(z.k/100))/100};};
// regime from candles ending at decision time T (ms): C[T-30M..T-M]
function regime(C,T){const c=[];for(let i=30;i>=1;i--){const x=C[T-i*M];if(x)c.push(x);}if(c.length<20)return null;
  const cl=c.map(x=>x[4]),n=cl.length,xm=(n-1)/2,ym=cl.reduce((a,b)=>a+b)/n;let num=0,den=0;cl.forEach((y,i)=>{num+=(i-xm)*(y-ym);den+=(i-xm)**2;});
  const slope=num/den,atr=c.reduce((s,x)=>s+(x[2]-x[1]),0)/n,st=Math.abs(slope*n)/atr;return st>4?(slope>0?'TU':'TD'):'C';}
function m5(C,T,sg){const a=C[T-M],b=C[T-6*M];if(!a||!b||!sg)return null;return Math.log(a[4]/b[4])/(sg*Math.sqrt(300));}
const SET={LIVE:()=>true,skipTU:r=>r.rg!=='TU',skipAgainstTrend:(r,x)=>!((r.rg==='TU'&&x.c===0)||(r.rg==='TD'&&x.c===1)),
  skipMomAgainst:(r,x)=>!(r.m5!=null&&Math.abs(r.m5)>=0.3&&(r.m5>0?1:0)!==x.c),skipTD:r=>r.rg!=='TD'};
const CAND=['skipTU','skipAgainstTrend','skipMomAgainst'];
function run(rows,keep){const out=[];let day=null,cum=0;for(const r of rows){if(r.day!==day){day=r.day;cum=0;}let x=r.b;if(x&&!keep(r,x))x=null;if(x&&cum<=-75)x=null;if(x)cum+=x.usd;out.push(x);}return out;}
const st=b0=>{const b=b0.filter(Boolean),N=b.length;if(!N)return{N,txt:'0 bets'};const s=ms(b.map(x=>x.pnl));return{N,txt:`${N} bets ${Math.round(b.filter(x=>x.won).length/N*100)}% ${f(s.m)}±${s.se.toFixed(1)}¢/ct $${f(b.reduce((s,x)=>s+x.usd,0),0)}`};};
const dlt=(a,b)=>{const d=ms(a.map((x,i)=>(x?.pnl||0)-(b[i]?.pnl||0)));return{...d,txt:`${f(d.m,3)}±${d.se.toFixed(3)} ¢/round`};};
function report(name,rows){console.log(`\n== ${name}: ${rows.length} rounds ${new Date(rows[0].t).toISOString().slice(0,10)} → ${new Date(rows.at(-1).t).toISOString().slice(0,10)}`);
  const res={};for(const[n,k]of Object.entries(SET))res[n]=run(rows,k);const h=rows.length>>1,out={};
  for(const n in SET){const d=dlt(res[n],res.LIVE),d1=dlt(res[n].slice(0,h),res.LIVE.slice(0,h)),d2=dlt(res[n].slice(h),res.LIVE.slice(h));
    console.log(' ',n.padEnd(17),st(res[n]).txt.padEnd(40),n==='LIVE'?'':`Δ ${d.txt}  halves ${f(d1.m,3)} / ${f(d2.m,3)}`);out[n]={d,d1,d2,N:st(res[n]).N};}
  for(const g of['TU','TD','C'])console.log(`  18a bets in regime ${g}: ${st(res.LIVE.filter((x,i)=>x&&rows[i].rg===g)).txt}`);
  console.log(`  18a bets against 5-min momentum: ${st(res.LIVE.filter((x,i)=>x&&!SET.skipMomAgainst(rows[i],x))).txt}`);
  console.log(`  18a bets against a trend: ${st(res.LIVE.filter((x,i)=>x&&!SET.skipAgainstTrend(rows[i],x))).txt}`);
  return out;}
const which=process.argv[2]||'AB';let A=null,B=null;
if(which.includes('A')){const H=J('lab/data/hist18a.json'),C=J('lab/data/candles-hist.json');const typ=t=>{const x=C[t];return x?(x[1]+x[2]+x[3]+x[4])/4:null;};
  const R=[];for(const t of Object.keys(H.mk).map(Number).sort((a,b)=>a-b)){const m=H.mk[t];if(!m||m.r==null||!m.k)continue;const q=(H.cd[t]||[]).find(x=>x[0]===240);if(!q||q[1]==null||q[2]==null)continue;
    const ya=q[2]*100,na=100-q[1]*100;if(ya<=0||na<=0||ya>=100||na>=100)continue;R.push({t,k:m.k,up:m.r,ya,na});}
  const samp=new Map();for(const o of R){const v=typ(o.t-M);if(v!=null&&Math.abs(v-o.k)<150)samp.set(o.t,v-o.k);}const allT=[...samp.keys()].sort((a,b)=>a-b);
  const off=t=>{const out=[];let lo=0,hi=allT.length;while(lo<hi){const m=(lo+hi)>>1;if(allT[m]<t)lo=m+1;else hi=m;}for(let i=lo-1;i>=0&&out.length<32;i--){if(t-allT[i]>32*9e5*3)break;out.push(samp.get(allT[i]));}return out.length>=8?med(out):0;};
  const sig=t=>{const prev=[];for(let i=60;i>=0;i--){const x=C[t+240e3-M-i*M];if(x)prev.push(x[4]);}if(prev.length<40)return null;let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return Math.sqrt(v/(prev.length-1)/60);};
  const rows=[];for(const o of R){const T=o.t+240e3,cm=C[T-M],sg=sig(o.t);if(!cm||!sg)continue;const e=et(o.t);
    rows.push({t:o.t,day:`${e.y}-${e.mo}-${e.d}`,rg:regime(C,T),m5:m5(C,T,sg),b:mk(LIVE(pUp(cm[4]-off(o.t),o.k,660,sg),o.ya,o.na),o.up)});}
  A=report('PART A untouched archive',rows);}
if(which.includes('B')){const C=J('lab/data/candles.json');const R=J('lab/data/rounds.json').filter(o=>o.t>=Date.UTC(2026,10,22,5));const rows=[];
  const sig=T=>{const prev=[];for(let i=60;i>=0;i--){const x=C[T-M-i*M];if(x)prev.push(x[4]);}if(prev.length<40)return null;let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return Math.sqrt(v/(prev.length-1)/60);};
  for(const o of R){const a=o.at[240];if(!a||a.pu==null||a.ya==null||a.na==null)continue;const e=et(o.t),T=o.t+240e3;
    rows.push({t:o.t,day:`${e.y}-${e.mo}-${e.d}`,rg:regime(C,T),m5:m5(C,T,sig(T)),b:mk(LIVE(a.pu,a.ya,a.na),o.up)});}
  B=report('PART B rebuilt from Nov 22',rows);}
if(A&&B)for(const n of CAND){const a=A[n],b=B[n],ok=a.d.m-a.d.se>0&&a.N>=150&&a.d1.m>=0&&a.d2.m>=0&&b.d.m>=0;
  console.log(`${n}: A Δ ${a.d.m.toFixed(3)}±${a.d.se.toFixed(3)} (${a.N} bets, halves ${a.d1.m.toFixed(3)}/${a.d2.m.toFixed(3)}), B Δ ${b.d.m.toFixed(3)}±${b.d.se.toFixed(3)} → ${ok?'PASS':'FAIL'}`);}
