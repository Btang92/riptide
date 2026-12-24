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
// ---- (B) PRE-REGISTERED, same pass mark: σ-WINDOW CONSENSUS 2× (Dec 2 lead; forward went against it). Exactly test-1202-eve.mjs:
// σw = sd of the last w 1-min log returns ending with the 4:00 minute (w = 15/30/60/120/240); rescaled read Φ(Φ⁻¹(read)·σ60/σw);
// a 18a BAND bet is "consensus" if the 75–90¢ m=3 rule still clears on the same side for every w in 15/30/120/240. Stake 2× there.
const H=J('lab/data/hist18a.json');
const Phi=x=>{const t=1/(1+.2316419*Math.abs(x)),d=.3989423*Math.exp(-x*x/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-p:p;};
const iPhi=p=>{p=Math.min(.9999,Math.max(.0001,p));let lo=-6,hi=6;for(let k=0;k<60;k++){const m=(lo+hi)/2;if(Phi(m)<p)lo=m;else hi=m;}return(lo+hi)/2;};
const lr1=t=>{const c=C[t],p=C[t-M];return c&&p&&c[4]&&p[4]?L(c[4]/p[4]):null;};
const sw=(t,w)=>{const e=t+3*M,v=[];for(let k=0;k<w;k++){const r=lr1(e-k*M);if(r!=null)v.push(r);}if(v.length<w*.7)return null;const m=v.reduce((s,x)=>s+x,0)/v.length;return Math.sqrt(v.reduce((s,x)=>s+(x-m)**2,0)/(v.length-1));};
const band=(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na;return k>=75&&k<=90&&Math.max(pu,1-pu)*100-k-feeP(k)>=3?c:null;};
const cons=rows.map(r=>{if(!r.cal||r.cal.part!=='band')return false;const q=(H.cd[r.t]||[]).find(x=>x[0]===240),ya=q[2]*100,na=100-q[1]*100;
 const s60=sw(r.t,60);if(!s60)return false;for(const w of[15,30,120,240]){const s=sw(r.t,w);if(!s)continue;if(band(Phi(iPhi(r.pc)*s60/s),ya,na)!==(r.pc>=.5?1:0))return false;}return true;}); // fixed Dec 24: rows carry no side; band bets take the read side
{const cb=rows.filter((r,i)=>cons[i]).map(r=>r.cal),nb=rows.filter((r,i)=>r.cal&&r.cal.part==='band'&&!cons[i]).map(r=>r.cal);
 const s1=ms(cb.map(x=>x.pnl)),s2=ms(nb.map(x=>x.pnl));console.log(`\n(B) consensus band bets ${s1.n} ${f(s1.m)}±${s1.se.toFixed(1)}¢/ct | other band bets ${s2.n} ${f(s2.m)}±${s2.se.toFixed(1)}`);
 const d=ms(rows.map((r,i)=>cons[i]?r.cal.pnl:0));console.log(`(B) 2× on consensus Δ vs 18a ${f(d.m,3)}±${d.se.toFixed(3)} ¢/round (${(d.m/d.se).toFixed(2)} SE)`);}
