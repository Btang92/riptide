// Dec 30 evening. PRE-REGISTERED (written and committed before any result was read).
// FAVOURITE-BIAS GATE under 18a (NEXT RUN item 1, Dec 30 morning). 18a's band bets are almost all 75–90¢ 4:00 favourites; their
// bias flipped sign between spans (Jun–Sep +1.3±0.7, Mar–Jun −1.9±0.8). If the bias persists over days, a trailing-bias gate
// would sit out the losing stretches. Gate (computed only from rounds settled before the decision, start ≤ t − 15 min):
//   FB_D(t) = mean ¢/ct after fee of buying EVERY 4:00 favourite whose ask is 75–90¢, over settled rounds in the last D days
//             (needs 50+ such favourites, else the gate is open = bet as LIVE).
//   G3 / G7 / G14 = place the LIVE 18a bet only when FB_D > 0 (D = 3, 7, 14 days).
// Rounds, one timeline Mar 1 – Dec 30 2026:
//   A = Mar 1–Jun 8 and B = Jun 9–Sep 19 from Kalshi /historical/ (lab/data/hist18a.json, 4:00 candle-close asks, Coinbase read as test-span2),
//   C = Sep 20–Dec 30 rebuilt rounds (lab/data/rounds.json: RIPTIDE checkpoint 4:00 asks, read from lab/data/candles.json, LIVE32 offset as test-1223).
// Same LIVE() rule (75–90¢, read ≥ ask + fee + 3; else agreeing 91–93¢ favourite), hold to settlement, fee 0.07·P·(1−P).
// PASS (set now), paired ¢ per round vs LIVE: Δ ≥ 0 in each of A, B, C; pooled A+B+C Δ mean − 2 SE > 0 (three candidates);
// both pooled halves Δ ≥ 0; newest 25% of C Δ ≥ 0; keeps 150+ bets and removes 30+. Anything weaker is a lead at most.
// Diagnostics (no decision): monthly 75–90¢ favourite bias; correlation of one week's bias with the next week's.
// Usage: node lab/hist18a/test-favgate.mjs
import fs from 'fs';import {pUp} from '../replay/lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4,DAY=864e5,feeP=a=>0.07*a*(100-a)/100,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const med=a=>{const s=[...a].sort((p,q)=>p-q),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const LIVE=(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=ya>=na?1:0,g=v?ya:na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
const sigOf=(C,t,s)=>{const prev=[];for(let i=60;i>=0;i--){const x=C[t+s*1e3-M-i*M];if(x)prev.push(x[4]);}if(prev.length<40)return null;let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return Math.sqrt(v/(prev.length-1)/60);};
function offFn(list,C){const typ=t=>{const x=C[t];return x?(x[1]+x[2]+x[3]+x[4])/4:null;};const samp=new Map();for(const o of list){const v=typ(o.t-M);if(v!=null&&Math.abs(v-o.k)<150)samp.set(o.t,v-o.k);}
  const allT=[...samp.keys()].sort((a,b)=>a-b);return t=>{const out=[];let lo=0,hi=allT.length;while(lo<hi){const m=(lo+hi)>>1;if(allT[m]<t)lo=m+1;else hi=m;}for(let i=lo-1;i>=0&&out.length<32;i--){if(t-allT[i]>32*9e5*3)break;out.push(samp.get(allT[i]));}return out.length>=8?med(out):0;};}
const rows=[];
{ // A + B
  const H=J('lab/data/hist18a.json'),C=J('lab/data/candles-hist.json'),L=[];
  for(const t of Object.keys(H.mk).map(Number).sort((a,b)=>a-b)){const m=H.mk[t];if(!m||m.r==null||!m.k)continue;const q=(H.cd[t]||[]).find(x=>x[0]===240);
    if(!q||q[1]==null||q[2]==null)continue;const ya=q[2]*100,na=100-q[1]*100;if(ya<=0||na<=0||ya>=100||na>=100)continue;L.push({t,k:m.k,up:m.r,ya,na});}
  const off=offFn(L,C);
  for(const o of L){const cm=C[o.t+240e3-M],sg=sigOf(C,o.t,240);o.span=o.t<Date.parse('2026-06-09')?'A':'B';
    o.pu=cm&&sg?pUp(cm[4]-off(o.t),o.k,660,sg):null;rows.push(o);}
}
{ // C
  const R=J('lab/data/rounds.json'),C=J('lab/data/candles.json'),L=[];
  for(const o of R){const a=o.at[240];if(!o.strike||!a||a.ya==null||a.na==null||o.t<Date.parse('2026-09-20'))continue;L.push({t:o.t,k:o.strike,up:o.up,ya:a.ya,na:a.na});}
  const off=offFn(L,C);
  for(const o of L){const cm=C[o.t+240e3-M],sg=sigOf(C,o.t,240);o.span='C';o.pu=cm&&sg?pUp(cm[4]-off(o.t),o.k,660,sg):null;rows.push(o);}
}
rows.sort((a,b)=>a.t-b.t);
for(const o of rows){const fv=o.ya>=o.na?1:0,fk=fv?o.ya:o.na;o.fav=fk>=75&&fk<=90?(fv===o.up?100-fk:-fk)-feeP(fk):null;
  const z=o.pu==null?null:LIVE(o.pu,o.ya,o.na);o.L=z?{k:z.k,won:z.c===o.up,pnl:(z.c===o.up?100-z.k:-z.k)-feeP(z.k)}:null;}
// trailing favourite bias (prefix sums over favourites, by settle time)
const FT=[],FS=[0];for(const o of rows)if(o.fav!=null){FT.push(o.t+9e5);FS.push(FS.at(-1)+o.fav);}
const lb=x=>{let lo=0,hi=FT.length;while(lo<hi){const m=(lo+hi)>>1;if(FT[m]<=x)lo=m+1;else hi=m;}return lo;}; // count with settle ≤ x
const FB=(t,D)=>{const j=lb(t),i=lb(t-D*DAY);const n=j-i;return n>=50?(FS[j]-FS[i])/n:null;};
const G={G3:3,G7:7,G14:14};
for(const o of rows)for(const g in G){const b=FB(o.t,G[g]);o[g]=o.L&&(b==null||b>0)?o.L:null;o[g+'b']=b;}
const R=rows.filter(o=>o.pu!=null);
const st=a=>{const b=a.filter(Boolean),N=b.length;if(!N)return"0 bets";const m=b.reduce((s,x)=>s+x.pnl,0)/N,se=Math.sqrt(b.reduce((s,x)=>s+(x.pnl-m)**2,0)/Math.max(1,N-1)/N);return`${N} bets ${Math.round(b.filter(x=>x.won).length/N*100)}% @${(b.reduce((s,x)=>s+x.k,0)/N).toFixed(1)}¢ ${f(m)}±${se.toFixed(1)}¢/ct`;};
const dlt=(rs,n)=>{const d=rs.map(r=>(r[n]?.pnl||0)-(r.L?.pnl||0)),N=d.length,m=d.reduce((x,y)=>x+y,0)/N,se=Math.sqrt(d.reduce((x,y)=>x+(y-m)**2,0)/(N-1)/N);return{m,se};};
const sp=s=>R.filter(r=>r.span===s),C=sp('C'),h=R.length>>1;
const parts={A:sp('A'),B:sp('B'),C,pooled:R,half1:R.slice(0,h),half2:R.slice(h),newestC:C.slice(Math.floor(C.length*.75))};
console.log(`rounds with read ${R.length} (A ${parts.A.length}, B ${parts.B.length}, C ${C.length}); ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R.at(-1).t).toISOString().slice(0,10)}`);
for(const s of['A','B','C'])console.log(`LIVE ${s}: ${st(parts[s].map(r=>r.L))} | every 75–90¢ fav ${st(parts[s].filter(r=>r.fav!=null).map(r=>({pnl:r.fav,won:r.fav>0,k:0})))}`);
console.log(`LIVE pooled: ${st(R.map(r=>r.L))}`);
for(const g in G){const D={};let line=g.padEnd(5)+st(R.map(r=>r[g])).padEnd(36)+` removed ${st(R.filter(r=>r.L&&!r[g]).map(r=>r.L))} |`;
  for(const p in parts){D[p]=dlt(parts[p],g);line+=` ${p} ${f(D[p].m,3)}±${D[p].se.toFixed(3)}`;}
  const kept=R.filter(r=>r[g]).length,rem=R.filter(r=>r.L&&!r[g]).length;
  const ok=D.A.m>=0&&D.B.m>=0&&D.C.m>=0&&D.pooled.m-2*D.pooled.se>0&&D.half1.m>=0&&D.half2.m>=0&&D.newestC.m>=0&&kept>=150&&rem>=30;
  console.log(line+(ok?'  → PASS':'  → FAIL'));}
console.log('Diagnostics (do not act):');
const mo={};for(const o of rows)if(o.fav!=null){const k=new Date(o.t).toISOString().slice(0,7);(mo[k]=mo[k]||[]).push(o.fav);}
for(const k in mo){const a=mo[k],m=a.reduce((x,y)=>x+y,0)/a.length,se=Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/(a.length-1)/a.length);console.log(`  75–90¢ fav ${k}: ${a.length} ${f(m)}±${se.toFixed(1)}`);}
const wk={};for(const o of rows)if(o.fav!=null){const k=Math.floor(o.t/(7*DAY));(wk[k]=wk[k]||[]).push(o.fav);}
const W=Object.keys(wk).map(Number).sort((a,b)=>a-b).filter(k=>wk[k].length>=50).map(k=>({k,m:wk[k].reduce((x,y)=>x+y,0)/wk[k].length}));
const pr=[];for(let i=1;i<W.length;i++)if(W[i].k===W[i-1].k+1)pr.push([W[i-1].m,W[i].m]);
const cor=a=>{const n=a.length,mx=a.reduce((s,x)=>s+x[0],0)/n,my=a.reduce((s,x)=>s+x[1],0)/n;let sxy=0,sx=0,sy=0;for(const[x,y]of a){sxy+=(x-mx)*(y-my);sx+=(x-mx)**2;sy+=(y-my)**2;}return sxy/Math.sqrt(sx*sy);};
console.log(`  week→next-week bias correlation ${cor(pr).toFixed(3)} over ${pr.length} pairs (±${(1/Math.sqrt(pr.length)).toFixed(3)})`);
for(const g of['G7'])for(const[l,fn]of[['FB7>0',b=>b>0],['FB7≤0',b=>b<=0]])console.log(`  LIVE bets when ${l}: ${st(R.filter(r=>r[g+'b']!=null&&fn(r[g+'b'])).map(r=>r.L))}`);
