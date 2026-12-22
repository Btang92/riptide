// Dec 22 (Brandon's question): after the 4:00 call, WAIT for a cheaper ask on our side until BTC's 1-minute momentum turns back toward our side.
// For every 18a bet at 4:00 (side c, ask k4): check 5:00…8:00 minute closes; buy at the first minute where our ask ≤ k4 − d AND the last 1-min BTC move points our way.
// If it never happens: (skip) no bet, or (late) buy at 8:00 anyway. Compare with buying at 4:00, per 18a round and per contract. Same-second minute quotes; holdout = server rounds Sep 20–Oct 19.
// Usage: node lab/replay/test-1222-wait.mjs
import fs from 'fs';import {R,feeP} from './sim.mjs';import {pUp} from './lib.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json')),M=6e4;
const r18=a=>{const c=a.pu>=.5?1:0,k=c?a.ya:a.na,p=Math.max(a.pu,1-a.pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=a.ya>=a.na?1:0,g=v?a.ya:a.na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
const ok=a=>a&&a.ya>0&&a.na>0&&a.ya<100&&a.na<100;
const read=(t,strike)=>{const c=C[t+180e3];if(!c)return null;let v=0,k=0;for(let i=0;i<60;i++){const a=C[t+180e3-i*M],b=C[t+180e3-(i+1)*M];if(a&&b){v+=Math.log(a[4]/b[4])**2;k++;}}return k<40?null:pUp(c[4],strike,660,Math.sqrt(v/k/60));};
const mk=(L)=>L.map(o=>{const b=r18(o.q[240]);if(!b)return null;const path=[300,360,420,480].map(s=>{const a=o.q[s];if(!ok(a))return null;const x=C[o.t+s*1e3-M],y=C[o.t+s*1e3-2*M];return{s,k:b.c?a.ya:a.na,mom:x&&y?Math.sign(x[4]-y[4])*(b.c?1:-1):0};});return{...b,up:o.up,path};}).filter(Boolean);
const DISC=mk(R.filter(o=>ok(o.at[240])).map(o=>({t:o.t,up:o.up,q:o.at})));
const HOLD=mk(JSON.parse(fs.readFileSync('lab/data/khist-server.json')).filter(r=>r.start<R[0].t&&ok(r.cps?.[240])&&r.up!=null).map(r=>{const pu=read(r.start,r.strike);if(pu==null)return null;const q={};for(const s of[240,300,360,420,480])if(r.cps[s])q[s]={...r.cps[s]};q[240].pu=pu;return{t:r.start,up:r.up,q};}).filter(Boolean));
const pnl=(k,won)=>(won?100-k:-k)-feeP(k),ms=d=>{const n=d.length,m=d.reduce((a,b)=>a+b,0)/n;return{m,se:Math.sqrt(d.reduce((a,b)=>a+(b-m)**2,0)/Math.max(1,n-1)/n),n};},f=v=>`${v.m>=0?'+':''}${v.m.toFixed(2)}±${v.se.toFixed(2)}`;
for(const[nm,L]of[['Oct 20–Dec 21',DISC],['UNTOUCHED Sep 20–Oct 19',HOLD]]){const base=L.map(b=>pnl(b.k,b.c===b.up));console.log(`\n${nm}: ${L.length} 18a bets at 4:00, ${f(ms(base))}¢/contract, won ${(L.filter(b=>b.c===b.up).length/L.length*100).toFixed(1)}%`);
 for(const d of[0,2,5,8])for(const mode of['skip','late']){const per=[],got=[];let n=0,wn=0,ksum=0;L.forEach((b,i)=>{const e=b.path.find(p=>p&&p.k<=b.k-d&&p.mom>0);let k=null;if(e)k=e.k;else if(mode==='late'){const l=b.path[3];if(l)k=l.k;}
   if(k!=null&&k>0&&k<100){const v=pnl(k,b.c===b.up);per.push(v-base[i]);got.push(v);n++;ksum+=k;if(b.c===b.up)wn++;}else per.push(0-base[i]);});
  console.log(`  wait for ask ≤ 4:00 ask −${d}¢ + momentum our way, else ${mode==='skip'?'no bet  ':'buy 8:00'}: ${n} bets at ${(ksum/n).toFixed(1)}¢ won ${(wn/n*100).toFixed(1)}% → ${f(ms(got))}¢/ct | vs buying at 4:00: ${f(ms(per))}¢ per 18a round`);}}
