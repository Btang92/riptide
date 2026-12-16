// Dec 15 eve (B). CANDLE SOURCE: since Nov 2 the server uses Kraken candles for volatility whenever Coinbase's feed is behind (~70% of calls).
// Implied live σ (from rawProb, spot, strike, time left) vs Coinbase 60-min σ rebuilt afterwards; 18a at the live tick by source, and the
// same calls with the read recomputed on Coinbase σ (same spot, same ask, same second). Paired ¢/round.
import fs from 'fs';import {pUp} from './lib.mjs';import {ms,fee,f,rule,st,pr} from './test-1215-eve.mjs';
const calls=JSON.parse(fs.readFileSync('lab/data/calls.json')).sort((a,b)=>a.start-b.start),C=JSON.parse(fs.readFileSync('lab/data/candles.json')),M=6e4;
const med=a=>{const s=a.slice().sort((x,y)=>x-y);return s.length?s[s.length>>1]:NaN;},q=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.floor(p*(a.length-1))];
const Phi=x=>{const t=1/(1+.2316419*Math.abs(x)),d=.3989423*Math.exp(-x*x/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-p:p;};
const iPhi=p=>{let lo=-6,hi=6;for(let k=0;k<50;k++){const m=(lo+hi)/2;if(Phi(m)<p)lo=m;else hi=m;}return(lo+hi)/2;};
const X=[];for(const c of calls){if(!c.winner||!c.candles||c.ya==null||c.na==null||!c.spot||!c.strike)continue;const left=900-(c.ts-c.start)/1000,w=Math.floor(c.ts/M)*M-M;const p=[];for(let i=60;i>=0;i--){const x=C[w-i*M];if(x)p.push(x[4]);}if(p.length<50)continue;
 let v=0;for(let i=1;i<p.length;i++)v+=Math.log(p[i]/p[i-1])**2;const sg=Math.sqrt(v/(p.length-1)/60),up=c.winner==='UP'?1:0,raw=c.rawCall==='UP'?c.rawProb:1-c.rawProb,pu2=pUp(c.spot,c.callStrike??c.strike,left,sg);
 const K=c.callStrike??c.strike,z=iPhi(Math.min(.999,Math.max(.001,raw))),sl=Math.abs(z)>.25&&Math.abs(z)<2.8?Math.log(c.spot/K)/(z*Math.sqrt(left)):null;
 const mk=r=>r?{...r,won:r.c===up,pnl:(r.c===up?100-r.k:-r.k)-fee(r.k)}:null,ll=p=>-Math.log(Math.min(.999,Math.max(.001,up?p:1-p)));
 X.push({t:c.start,kr:/Kraken/.test(c.candles),ratio:sl&&sl>0?sl/sg:null,live:mk(rule(raw,c.ya,c.na)),cb:mk(rule(pu2,c.ya,c.na)),dll:ll(raw)-ll(pu2),dp:Math.abs(raw-pu2)});}
for(const[nm,g]of[['all',()=>1],['Kraken',x=>x.kr],['Coinbase',x=>!x.kr],['all since Nov 15',x=>x.t>=Date.UTC(2026,10,15)],['Kraken since Nov 15',x=>x.kr&&x.t>=Date.UTC(2026,10,15)],['Kraken since Dec 1',x=>x.kr&&x.t>=Date.UTC(2026,11,1)]]){const A=X.filter(g),r=A.map(x=>x.ratio).filter(v=>v!=null),d=ms(A.map(x=>x.dll));
 console.log(`${nm}: ${A.length} calls; live σ / Coinbase σ median ${med(r).toFixed(3)} (10–90% ${q(r,.1).toFixed(2)}–${q(r,.9).toFixed(2)}); mean |Δread| ${(ms(A.map(x=>x.dp)).m*100).toFixed(1)} pts; log-loss live − recomputed ${f(d.m,4)}±${d.se.toFixed(4)}`);
 console.log(`   live read 18a ${st(A.map(x=>x.live))} | Coinbase-σ read ${st(A.map(x=>x.cb))} | Δ ${pr(A,x=>x.cb,x=>x.live)} | only live ${st(A.map(x=>x.live&&!x.cb?x.live:null))} | only Coinbase-σ ${st(A.map(x=>x.cb&&!x.live?x.cb:null))}`);}
