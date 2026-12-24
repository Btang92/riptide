// Dec 24 morning. PRE-REGISTERED holdout re-test of the VOL-FORECAST TILT lead (Dec 3–4: both-rule WF +0.178±0.107 ¢/round,
// 1.7 SE, found on Oct 20–Dec 4 rebuilt rounds) on Kalshi's /historical/ archive Jun 9 – Sep 19 2026, which no BTC rule was chosen on.
// X = log( EWMA(half-life 15 min) of squared 1-min log returns ÷ plain mean of the same 60 squared returns ), on the 61 Coinbase
// 1-min closes ending with the 4:00 minute. High X = vol picking up into the lock (more movement ahead than the read's σ60 assumes).
// Rules on top of 18a (LIVE 22a calibration, same as test.mjs): PRIMARY "both" = skip 18a bets in the top third of X, stake 2× in the
// bottom third; SECONDARY "skipHi" = skip top third only. Thirds are cut on 18a bets of Sep 20 – Oct 20 (lab/data/rounds.json,
// src 'kh', server Kalshi history with same-second asks), fixed before the holdout is read. Nothing is fitted on Jun–Sep.
// Pass mark set before looking: PRIMARY paired Δ vs 18a > 0 with Δ ≥ 2 SE (the lead was picked from 18 variants) and 150+ 18a bets.
// Δ between 1 and 2 SE = lead survives, not proven. Below 1 SE = settled negative.
// Usage (repo root): node lab/hist18a/test-volt.mjs   (needs hist18a.json, candles-hist.json, candles.json, rounds.json)
import fs from 'fs';import {pUp} from '../replay/lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4,L=Math.log,feeP=a=>0.07*a*(100-a)/100,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const X=(C,t)=>{const c=[];for(let i=60;i>=0;i--){const x=C[t+240e3-M-i*M];if(x)c.push(x[4]);}if(c.length<40)return null;
 let v=0,ew=0,w=0;const lam=Math.pow(.5,1/15);for(let i=1;i<c.length;i++){const z=L(c[i]/c[i-1]);v+=z*z;}
 for(let i=c.length-1,k=0;i>=1;i--,k++){const z=L(c[i]/c[i-1]),wt=Math.pow(lam,k);ew+=wt*z*z;w+=wt;}v/=c.length-1;ew/=w;return v>0&&ew>0?L(ew/v):null;};
const r18=(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k,part:'band'};const v=ya>=na?1:0,g=v?ya:na;return g>=91&&g<=93&&v===c?{c:v,k:g,part:'add'}:null;};
// ---- thirds from Sep 20 – Oct 20 (server history)
const C0=J('lab/data/candles.json'),R0=J('lab/data/rounds.json').filter(o=>o.src==='kh');const xs=[];
for(const o of R0){const a=o.at[240];if(!a||a.ya==null||a.na==null)continue;if(!r18(a.pu,a.ya,a.na))continue;const x=X(C0,o.t);if(x!=null)xs.push(x);}
xs.sort((a,b)=>a-b);const th=[xs[Math.floor(xs.length/3)],xs[Math.floor(xs.length*2/3)]];
console.log(`cut points from ${xs.length} 18a bets Sep 20–Oct 20: low < ${th[0].toFixed(4)}, high ≥ ${th[1].toFixed(4)}`);
// ---- holdout: reuse test.mjs rows (18a LIVE with calibration), add X
if(!fs.existsSync('lab/data/hist18a-rows.json'))throw new Error('run node lab/hist18a/test.mjs first');
const C=J('lab/data/candles-hist.json'),rows=J('lab/data/hist18a-rows.json');
const g=x=>x==null?1:x<th[0]?0:x<th[1]?1:2;
const out=rows.map(r=>{const x=X(C,r.t),gr=g(x),b=r.cal;return{t:r.t,x,gr,base:b?b.pnl:0,bet:!!b,won:b?b.won:null,
 both:b?(gr===2?0:gr===0?2*b.pnl:b.pnl):0,skipHi:b?(gr===2?0:b.pnl):0};});
const ms=d=>{const n=d.length,m=d.reduce((s,v)=>s+v,0)/n,se=Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/Math.max(1,n-1)/n);return{n,m,se};};
const bets=out.filter(o=>o.bet);console.log(`holdout rounds ${out.length}, 18a bets ${bets.length}, with X ${bets.filter(o=>o.x!=null).length}`);
for(const[k,nm]of[[0,'low third'],[1,'middle'],[2,'high third']]){const b=bets.filter(o=>o.x!=null&&o.gr===k),s=ms(b.map(o=>o.base));
 console.log(`  ${nm.padEnd(11)} ${s.n} bets ${Math.round(b.filter(o=>o.won).length/s.n*100)}% ${f(s.m)}±${s.se.toFixed(1)}¢/ct`);}
for(const k of['both','skipHi']){const d=ms(out.map(o=>o[k]-o.base));console.log(`${k==='both'?'PRIMARY both  ':'SECONDARY skipHi'} Δ vs 18a ${f(d.m,3)}±${d.se.toFixed(3)} ¢/round (${(d.m/d.se).toFixed(2)} SE)`);}
const half=Math.floor(out.length/2);for(const[a,b,nm]of[[0,half,'older half'],[half,out.length,'newer half']]){const d=ms(out.slice(a,b).map(o=>o.both-o.base));console.log(`  both ${nm}: ${f(d.m,3)}±${d.se.toFixed(3)}`);}
