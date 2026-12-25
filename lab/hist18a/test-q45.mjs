// Dec 25 evening. PRE-REGISTERED (written and committed before any result was read).
// ROUND START MINUTE under the live 18a rule: skip 18a bets in rounds that start at :45 (the end-of-hour round), the Nov 1 lead
// (":45 is the weakest round at the 4:00 read") that was never tested as a skip on untouched data. Also the monthly hour-study re-check.
// Bet rule = LIVE (as test-risk.mjs): our side's ask 75–90¢ and read ≥ ask + fee + 3, else the 91–93¢ favourite when the read agrees;
// daily $75 loss cut included (inert on the archive). Fee 0.07·P·(1−P). $25 per bet for $ totals.
// Part A, UNTOUCHED Kalshi /historical/ archive Jun 9–Sep 19 2026 (needs lab/data/hist18a.json + lab/data/candles-hist.json):
//   read = pUp(Coinbase 4:00 close − 22a offset, strike, 660 s, σ of last 60 1-min moves), 4:00 candle-close asks.
// Part B, REBUILT rounds from Nov 22 2026 (after the last monthly check, test-1122.mjs C) to now (needs lab/data/rounds.json).
// Settings: LIVE; skip45 (THE candidate); placebos skip00 / skip15 / skip30 (printed only, not candidates).
// PASS (set now): Part A Δ(skip45 − LIVE) ¢/round paired has mean − 1 SE > 0, skip45 makes 150+ bets in Part A, and Part B Δ ≥ 0.
// Also printed: Kalshi favourite (50–97¢) at 4:00 and 10:00 by start minute — loss rate and ¢/ct (hour study, monthly).
// Usage: node lab/hist18a/test-q45.mjs [A|B|AB]
import fs from 'fs';import {pUp,et} from '../replay/lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4,feeP=a=>0.07*a*(100-a)/100,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const med=a=>{const s=[...a].sort((p,q)=>p-q),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n};const m=d.reduce((s,v)=>s+v,0)/n;return{m,se:n>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n):0,n};};
const LIVE=(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=ya>=na?1:0,g=v?ya:na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
const mk=(z,up)=>{if(!z)return null;const won=z.c===up,pc=(won?100-z.k:-z.k)-feeP(z.k);return{pnl:pc,won,k:z.k,usd:pc*Math.floor(25/(z.k/100))/100};};
const SET={LIVE:null,skip45:45,skip00:0,skip15:15,skip30:30};
function run(rows,skip){const out=[];let day=null,cum=0;for(const r of rows){if(r.day!==day){day=r.day;cum=0;}let x=r.b;if(x&&skip!=null&&r.mi===skip)x=null;if(x&&cum<=-75)x=null;if(x)cum+=x.usd;out.push(x);}return out;}
const st=b0=>{const b=b0.filter(Boolean),N=b.length;if(!N)return{N,txt:'0 bets'};const s=ms(b.map(x=>x.pnl));return{N,txt:`${N} bets ${Math.round(b.filter(x=>x.won).length/N*100)}% ${f(s.m)}±${s.se.toFixed(1)}¢/ct $${f(b.reduce((s,x)=>s+x.usd,0),0)}`};};
const dlt=(a,b)=>{const d=ms(a.map((x,i)=>(x?.pnl||0)-(b[i]?.pnl||0)));return{...d,txt:`${f(d.m,3)}±${d.se.toFixed(3)} ¢/round`};};
function report(name,rows,fav){console.log(`\n== ${name}: ${rows.length} rounds ${new Date(rows[0].t).toISOString().slice(0,10)} → ${new Date(rows.at(-1).t).toISOString().slice(0,10)}`);
  const res={};for(const[n,s]of Object.entries(SET))res[n]=run(rows,s);
  for(const n in SET)console.log(' ',n.padEnd(7),st(res[n]).txt.padEnd(40),n==='LIVE'?'':'Δ '+dlt(res[n],res.LIVE).txt);
  for(const mi of[0,15,30,45])console.log(`  18a bets in :${String(mi).padStart(2,'0')} rounds: ${st(res.LIVE.filter((x,i)=>x&&rows[i].mi===mi)).txt}`);
  for(const s of Object.keys(fav[0]||{}))console.log(`  favourite 50–97¢ at ${s/60}:00 by start minute: `+[0,15,30,45].map(mi=>{const v=fav.filter((x,i)=>rows[i].mi===mi&&x[s]).map(x=>x[s]);const a=ms(v.map(x=>x.pnl));return `:${String(mi).padStart(2,'0')} n${v.length} lost ${(v.filter(x=>!x.won).length/v.length*100).toFixed(1)}% ${f(a.m)}±${a.se.toFixed(1)}`;}).join(' | '));
  return{d:dlt(res.skip45,res.LIVE),N:st(res.skip45).N};}
const favAt=(ya,na,up)=>{const c=ya>=na?1:0,k=c?ya:na;if(k<50||k>97)return null;const won=c===up;return{won,pnl:(won?100-k:-k)-feeP(k)};};
const which=process.argv[2]||'AB';let A=null,B=null;
if(which.includes('A')){const H=J('lab/data/hist18a.json'),C=J('lab/data/candles-hist.json');const typ=t=>{const x=C[t];return x?(x[1]+x[2]+x[3]+x[4])/4:null;};
  const R=[];for(const t of Object.keys(H.mk).map(Number).sort((a,b)=>a-b)){const m=H.mk[t];if(!m||m.r==null||!m.k)continue;const q=(H.cd[t]||[]).find(x=>x[0]===240);if(!q||q[1]==null||q[2]==null)continue;
    const ya=q[2]*100,na=100-q[1]*100;if(ya<=0||na<=0||ya>=100||na>=100)continue;R.push({t,k:m.k,up:m.r,ya,na});}
  const samp=new Map();for(const o of R){const v=typ(o.t-M);if(v!=null&&Math.abs(v-o.k)<150)samp.set(o.t,v-o.k);}const allT=[...samp.keys()].sort((a,b)=>a-b);
  const off=t=>{const out=[];let lo=0,hi=allT.length;while(lo<hi){const m=(lo+hi)>>1;if(allT[m]<t)lo=m+1;else hi=m;}for(let i=lo-1;i>=0&&out.length<32;i--){if(t-allT[i]>32*9e5*3)break;out.push(samp.get(allT[i]));}return out.length>=8?med(out):0;};
  const sig=t=>{const prev=[];for(let i=60;i>=0;i--){const x=C[t+240e3-M-i*M];if(x)prev.push(x[4]);}if(prev.length<40)return null;let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return Math.sqrt(v/(prev.length-1)/60);};
  const rows=[],fav=[];for(const o of R){const cm=C[o.t+240e3-M],sg=sig(o.t);if(!cm||!sg)continue;const e=et(o.t);
    rows.push({t:o.t,mi:e.mi,day:`${e.y}-${e.mo}-${e.d}`,b:mk(LIVE(pUp(cm[4]-off(o.t),o.k,660,sg),o.ya,o.na),o.up)});fav.push({240:favAt(o.ya,o.na,o.up)});}
  A=report('PART A untouched archive',rows,fav);}
if(which.includes('B')){const R=J('lab/data/rounds.json').filter(o=>o.t>=Date.UTC(2026,10,22,5));const rows=[],fav=[];
  for(const o of R){const a=o.at[240];if(!a||a.pu==null||a.ya==null||a.na==null)continue;const e=et(o.t),b10=o.at[600];
    rows.push({t:o.t,mi:e.mi,day:`${e.y}-${e.mo}-${e.d}`,b:mk(LIVE(a.pu,a.ya,a.na),o.up)});fav.push({240:favAt(a.ya,a.na,o.up),600:b10&&b10.ya!=null&&b10.na!=null?favAt(b10.ya,b10.na,o.up):null});}
  B=report('PART B rebuilt from Nov 22',rows,fav);}
if(A&&B){const ok=A.d.m-A.d.se>0&&A.N>=150&&B.d.m>=0;console.log(`\nskip45: A Δ ${A.d.m.toFixed(3)}±${A.d.se.toFixed(3)} (${A.N} bets), B Δ ${B.d.m.toFixed(3)}±${B.d.se.toFixed(3)} → ${ok?'PASS':'FAIL'}`);}
