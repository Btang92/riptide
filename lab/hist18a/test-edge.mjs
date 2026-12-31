// Dec 31 morning. PRE-REGISTERED (written and committed before any result was read).
// EDGE SIZE under 18a (NEXT RUN item 3, Dec 30 eve: "why does the read beat the favourite in B and C but not A? compare
// read-minus-ask edge buckets per span before inventing new filters"). 18a bets the 75–90¢ side when read ≥ ask + fee + 3.
// Question: does a bigger read edge (e = read − ask − fee, in ¢) mean a better bet, in every span? If yes, a higher margin
// should pay; if the biggest edges lose (the read disagreeing hard with Kalshi = the read is wrong), an edge CAP should pay.
// Candidates (the 91–93¢ agreeing-favourite add-on is kept unchanged in all of them):
//   M0  = margin 0 (read ≥ ask + fee);   M6 = margin 6;   M10 = margin 10;
//   CAP = live margin 3 but skip band bets with e > 15.
//   WF  = walk-forward: pick the margin in {0,3,6,10} with the most total ¢ on the oldest 75% of the Mar–Dec timeline,
//         score it on the newest 25% (paired vs LIVE).
// Rounds and read exactly as test-favgate.mjs: A = Mar 1–Jun 8, B = Jun 9–Sep 19 (Kalshi /historical/ 4:00 candle-close asks,
// Coinbase read, 32-gap offset, σ of last 60 one-minute moves, 660 s left); C = Sep 20–Dec 30 rebuilt rounds.json.
// Hold to settlement; fee 0.07·P·(1−P) per contract.
// PASS (set now), paired ¢ per round vs LIVE: Δ ≥ 0 in each of A, B, C; pooled Δ mean − 2 SE > 0 (four candidates);
// both pooled halves Δ ≥ 0; newest 25% of C Δ ≥ 0; 150+ bets kept; 30+ bets changed. WF: newest-25% Δ − 1 SE > 0 with 150+ test bets.
// Diagnostics (no decision): band bets by edge bucket per span; band favourites the read agrees with but e < 3 (what M0 adds).
// Usage: node lab/hist18a/test-edge.mjs   (needs lab/data/hist18a.json, candles-hist.json, rounds.json, candles.json)
import fs from 'fs';import {pUp} from '../replay/lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4,feeP=a=>0.07*a*(100-a)/100,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const med=a=>{const s=[...a].sort((p,q)=>p-q),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const RULE=(m,cap)=>(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100,e=p-k-feeP(k);if(k>=75&&k<=90&&e>=m&&!(cap!=null&&e>cap))return{c,k,e,band:1};
  const v=ya>=na?1:0,g=v?ya:na;return g>=91&&g<=93&&v===c?{c:v,k:g,e:p-g-feeP(g),band:0}:null;};
const V={L:RULE(3),M0:RULE(0),M6:RULE(6),M10:RULE(10),CAP:RULE(3,15)};
const sigOf=(C,t,s)=>{const prev=[];for(let i=60;i>=0;i--){const x=C[t+s*1e3-M-i*M];if(x)prev.push(x[4]);}if(prev.length<40)return null;let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return Math.sqrt(v/(prev.length-1)/60);};
function offFn(list,C){const typ=t=>{const x=C[t];return x?(x[1]+x[2]+x[3]+x[4])/4:null;};const samp=new Map();for(const o of list){const v=typ(o.t-M);if(v!=null&&Math.abs(v-o.k)<150)samp.set(o.t,v-o.k);}
  const allT=[...samp.keys()].sort((a,b)=>a-b);return t=>{const out=[];let lo=0,hi=allT.length;while(lo<hi){const m=(lo+hi)>>1;if(allT[m]<t)lo=m+1;else hi=m;}for(let i=lo-1;i>=0&&out.length<32;i--){if(t-allT[i]>32*9e5*3)break;out.push(samp.get(allT[i]));}return out.length>=8?med(out):0;};}
const rows=[];
{ const H=J('lab/data/hist18a.json'),C=J('lab/data/candles-hist.json'),L=[];
  for(const t of Object.keys(H.mk).map(Number).sort((a,b)=>a-b)){const m=H.mk[t];if(!m||m.r==null||!m.k)continue;const q=(H.cd[t]||[]).find(x=>x[0]===240);
    if(!q||q[1]==null||q[2]==null)continue;const ya=q[2]*100,na=100-q[1]*100;if(ya<=0||na<=0||ya>=100||na>=100)continue;L.push({t,k:m.k,up:m.r,ya,na});}
  const off=offFn(L,C);
  for(const o of L){const cm=C[o.t+240e3-M],sg=sigOf(C,o.t,240);o.span=o.t<Date.parse('2026-06-09')?'A':'B';o.pu=cm&&sg?pUp(cm[4]-off(o.t),o.k,660,sg):null;rows.push(o);} }
{ const R=J('lab/data/rounds.json'),C=J('lab/data/candles.json'),L=[];
  for(const o of R){const a=o.at[240];if(!o.strike||!a||a.ya==null||a.na==null||o.t<Date.parse('2026-09-20'))continue;L.push({t:o.t,k:o.strike,up:o.up,ya:a.ya,na:a.na});}
  const off=offFn(L,C);
  for(const o of L){const cm=C[o.t+240e3-M],sg=sigOf(C,o.t,240);o.span='C';o.pu=cm&&sg?pUp(cm[4]-off(o.t),o.k,660,sg):null;rows.push(o);} }
rows.sort((a,b)=>a.t-b.t);const R=rows.filter(o=>o.pu!=null);
for(const o of R)for(const n in V){const z=V[n](o.pu,o.ya,o.na);o[n]=z?{...z,won:z.c===o.up,pnl:(z.c===o.up?100-z.k:-z.k)-feeP(z.k)}:null;}
const st=a=>{const b=a.filter(Boolean),N=b.length;if(!N)return"0 bets";const m=b.reduce((s,x)=>s+x.pnl,0)/N,se=Math.sqrt(b.reduce((s,x)=>s+(x.pnl-m)**2,0)/Math.max(1,N-1)/N);return`${N} bets ${Math.round(b.filter(x=>x.won).length/N*100)}% @${(b.reduce((s,x)=>s+x.k,0)/N).toFixed(1)}¢ ${f(m)}±${se.toFixed(1)}¢/ct`;};
const dlt=(rs,n)=>{const d=rs.map(r=>(r[n]?.pnl||0)-(r.L?.pnl||0)),N=d.length,m=d.reduce((x,y)=>x+y,0)/N,se=Math.sqrt(d.reduce((x,y)=>x+(y-m)**2,0)/(N-1)/N);return{m,se};};
const sp=s=>R.filter(r=>r.span===s),C=sp('C'),h=R.length>>1;
const parts={A:sp('A'),B:sp('B'),C,pooled:R,half1:R.slice(0,h),half2:R.slice(h),newestC:C.slice(Math.floor(C.length*.75))};
console.log(`rounds with read ${R.length} (A ${parts.A.length}, B ${parts.B.length}, C ${C.length}); ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R.at(-1).t).toISOString().slice(0,10)}`);
for(const s of['A','B','C'])console.log(`LIVE ${s}: ${st(parts[s].map(r=>r.L))}`);console.log(`LIVE pooled: ${st(R.map(r=>r.L))}`);
for(const g of['M0','M6','M10','CAP']){const D={};let line=g.padEnd(4)+st(R.map(r=>r[g])).padEnd(36);
  const ch=R.filter(r=>(!!r[g])!==(!!r.L));line+=` changed ${ch.length} (added ${st(ch.filter(r=>r[g]).map(r=>r[g]))}; removed ${st(ch.filter(r=>r.L).map(r=>r.L))}) |`;
  for(const p in parts){D[p]=dlt(parts[p],g);line+=` ${p} ${f(D[p].m,3)}±${D[p].se.toFixed(3)}`;}
  const kept=R.filter(r=>r[g]).length;
  const ok=D.A.m>=0&&D.B.m>=0&&D.C.m>=0&&D.pooled.m-2*D.pooled.se>0&&D.half1.m>=0&&D.half2.m>=0&&D.newestC.m>=0&&kept>=150&&ch.length>=30;
  console.log(line+(ok?'  → PASS':'  → FAIL'));}
{ const cut=Math.floor(R.length*.75),tr=R.slice(0,cut),te=R.slice(cut),tot=(rs,n)=>rs.reduce((s,r)=>s+(r[n]?.pnl||0),0);
  const pick=['M0','L','M6','M10'].sort((a,b)=>tot(tr,b)-tot(tr,a))[0],d=dlt(te,pick),nb=te.filter(r=>r[pick]).length;
  console.log(`WF: train ${new Date(tr[0].t).toISOString().slice(0,10)}→${new Date(tr.at(-1).t).toISOString().slice(0,10)} totals ${['M0','L','M6','M10'].map(n=>n+' '+(tot(tr,n)/tr.length).toFixed(3)).join(' ')} ¢/round → pick ${pick}; test ${te.length} rounds ${st(te.map(r=>r[pick]))} vs LIVE ${st(te.map(r=>r.L))}, Δ ${f(d.m,3)}±${d.se.toFixed(3)} → ${pick!=='L'&&d.m-d.se>0&&nb>=150?'PASS':'FAIL'}`);}
console.log('Diagnostics (do not act): band bets (margin 0) by edge e = read − ask − fee');
const BK=[[0,3],[3,5],[5,8],[8,12],[12,20],[20,99]];
for(const s of['A','B','C']){let line=`  ${s}:`;for(const[a,b]of BK)line+=` [${a},${b}) ${st(sp(s).filter(r=>r.M0&&r.M0.band&&r.M0.e>=a&&r.M0.e<b).map(r=>r.M0))} |`;console.log(line);}
{let line='  pooled:';for(const[a,b]of BK)line+=` [${a},${b}) ${st(R.filter(r=>r.M0&&r.M0.band&&r.M0.e>=a&&r.M0.e<b).map(r=>r.M0))} |`;console.log(line);}
for(const s of['A','B','C']){const fav=sp(s).filter(r=>{const k=Math.max(r.ya,r.na);return k>=75&&k<=90;}).map(r=>{const v=r.ya>=r.na?1:0,k=v?r.ya:r.na;return{k,won:v===r.up,pnl:(v===r.up?100-k:-k)-feeP(k),agree:(r.pu>=.5?1:0)===v};});
  console.log(`  ${s}: every 75–90¢ fav ${st(fav)} | read agrees ${st(fav.filter(x=>x.agree))} | read disagrees ${st(fav.filter(x=>!x.agree))}`);}
