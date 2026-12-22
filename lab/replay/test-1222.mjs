// Dec 22 morning. FORWARD CHECKS of the open leads on fixed rules (nothing fitted today), on rebuilt rounds:
//  (1) 18a itself since key dates, and the holiday / Christmas-week slice (Dec 19 on: thin-market days).
//  (2) THIN-MARKET FAVOURITE ADD-ON (Dec 19 lead): Coinbase 24-h volume vs median of the same clock span over the previous 14 days,
//      log ratio < −0.13 = thin; then buy any 75–90¢ favourite at 4:00 where 18a makes no bet. Forward = rounds from Dec 19 12:00 UTC.
//  (3) Re-runs of test-1218-fwd.mjs leads (run-up, $500, 23–01 UTC, flow3, dip-buy) are printed by that script.
import fs from 'fs';import {R,feeP} from './sim.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),C=J('lab/data/candles.json'),M=6e4,H=36e5,D=24*H,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const st=A=>{const n=A.length;if(!n)return'0 bets';const m=A.reduce((s,x)=>s+x.pnl,0)/n,se=n>1?Math.sqrt(A.reduce((s,x)=>s+(x.pnl-m)**2,0)/(n-1)/n):0;return`${n} bets ${Math.round(A.filter(x=>x.won).length/n*100)}% ${f(m)}±${se.toFixed(1)}`;};
const r18=a=>{const c=a.pu>=.5?1:0,k=c?a.ya:a.na,p=Math.max(a.pu,1-a.pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=a.ya>=a.na?1:0,g=v?a.ya:a.na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
const ts=Object.keys(C).map(Number).sort((a,b)=>a-b),cum=new Map();{let c=0;for(let t=ts[0];t<=ts.at(-1)+M;t+=M){cum.set(t,c);c+=C[t]?.[5]||0;}}
const S=(a,b)=>cum.has(a)&&cum.has(b)?cum.get(b)-cum.get(a):null;
const rel=t=>{const x=S(t-D,t),m=[...Array(14).keys()].map(d=>S(t-D-(d+1)*D,t-(d+1)*D)).filter(v=>v>0).sort((a,b)=>a-b);return x>0&&m.length>=10?Math.log(x/m[m.length>>1]):null;};
const B=[],F=[];let thinN=0,allN=0;const F0=Date.UTC(2026,11,19,12);
for(const o of R){const a=o.at[240];if(!a||!a.f||a.ya==null||a.na==null)continue;const z=r18(a),g=rel(o.t+240e3);
 if(z){const won=z.c===o.up;B.push({t:o.t,won,pnl:(won?100-z.k:-z.k)-feeP(z.k),thin:g!=null&&g<-0.13});continue;}
 const v=a.ya>=a.na?1:0,k=v?a.ya:a.na;if(o.t>=F0){allN++;if(g!=null&&g<-0.13)thinN++;}
 if(k>=75&&k<=90&&g!=null){const won=v===o.up;F.push({t:o.t,won,pnl:(won?100-k:-k)-feeP(k),thin:g<-0.13});}}
const s=(A,t)=>A.filter(x=>x.t>=Date.parse(t));
console.log('rounds',R.length,new Date(R[0].t).toISOString().slice(0,16),'→',new Date(R.at(-1).t).toISOString().slice(0,16));
console.log('(1) 18a all',st(B));for(const d of['2026-11-29T00:00Z','2026-12-11T12:00Z','2026-12-17T23:15Z','2026-12-19T12:00Z','2026-12-21T23:15Z'])console.log('   since',d,st(s(B,d)));
console.log('   18a thin',st(B.filter(x=>x.thin)),'| not thin',st(B.filter(x=>!x.thin)),'| since Dec 19 12:00 thin',st(s(B,'2026-12-19T12:00Z').filter(x=>x.thin)));
console.log(`(2) thin-market favourite add-on. forward no-18a rounds since Dec 19 12:00: ${allN}, thin ${thinN}`);
console.log('   all-time thin',st(F.filter(x=>x.thin)),'| not thin',st(F.filter(x=>!x.thin)));
console.log('   FORWARD thin',st(s(F,'2026-12-19T12:00Z').filter(x=>x.thin)),'| forward not thin',st(s(F,'2026-12-19T12:00Z').filter(x=>!x.thin)));
const byDay={};for(const x of s(F,'2026-12-19T12:00Z').filter(x=>x.thin)){const d=new Date(x.t).toISOString().slice(0,10);(byDay[d]??=[]).push(x);}for(const d in byDay)console.log('    ',d,st(byDay[d]));
