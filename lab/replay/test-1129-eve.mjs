// Nov 29 evening. Live = 2026-11-18a. Two untested which-rounds ideas at the 4:00 lock (from the NEXT list):
// A) STRIKE GAP: this round's Kalshi strike vs the previous round's strike, in σ (σ = 60-min 1-min-return stdev × √15 × spot),
//    signed toward our side (positive = BTC rose into this round on an UP bet, i.e. last round's move agrees with our side).
//    Also: does the previous strike lie between spot and the current strike ("old level in the way")?
// B) MARKET-WIDE FAVOURITE DRAWDOWN: over the last 8 settled rounds (round i−1 settles at this round's 0:00, so it is known at 4:00),
//    how did the 4:00 Kalshi favourites priced 75–93¢ do? Gate: skip the 18a bet if ≥1 / ≥2 of them lost, or their summed ¢ < 0,
//    or (opposite) skip when all won. Also a 4-round window.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d);
const ms=d=>{if(!d.length)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0,n:d.length};};
const side=(a,c)=>c?a.ya:a.na,n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)];
function at(o,s,m=3,lo=75,hi=90){const a=o.at[s];if(!a||!a.f||a.ya==null||a.na==null||a.pu==null)return null;const c=a.pu>=.5?1:0,ask=side(a,c);
 if(ask<lo||ask>hi)return null;const edge=Math.max(a.pu,1-a.pu)*100-ask-feeP(ask);if(edge<m)return null;const won=o.up===c;return{t:o.t,c,ask,won,pnl:(won?100-ask:-ask)-feeP(ask)};}
function fav(o,s,lo,hi,needRead=true){const a=o.at[s];if(!a||a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<lo||ask>hi)return null;
 if(needRead&&a.pu!=null&&(a.pu>=.5?1:0)!==c)return null;const won=o.up===c;return{t:o.t,c,ask,won,pnl:(won?100-ask:-ask)-feeP(ask)};}
const E18=R.map(o=>at(o,240)||fav(o,240,91,93));
const FAV=R.map(o=>fav(o,240,75,93));
const MKT=R.map(o=>fav(o,240,75,93,false)); // market-wide favourite, no read needed
const byT=new Map(R.map((o,i)=>[o.t,i]));const Q=15*60000;
const close=t=>{const c=C[String(t)];return c?c[4]:null;};
// σ (in $ over 15 min) from the 60 one-minute returns before 4:00
const SIG=R.map(o=>{const e=o.t+4*60000;const r=[];let p=close(e-61*60000);for(let k=60;k>=1;k--){const q=close(e-k*60000);if(p&&q)r.push(Math.log(q/p));p=q||p;}
 if(r.length<40)return null;const m=r.reduce((s,v)=>s+v,0)/r.length,sd=Math.sqrt(r.reduce((s,v)=>s+(v-m)**2,0)/(r.length-1));const sp=close(e-60000);return sp?{sd:sd*Math.sqrt(15)*sp,sp}:null;});
const GAP=R.map((o,i)=>{const j=byT.get(o.t-Q);if(j==null||!SIG[i]||!o.strike||!R[j].strike)return null;const e=E18[i]||FAV[i];if(!e)return null;
 const g=(o.strike-R[j].strike)/SIG[i].sd,sg=e.c?g:-g,sp=SIG[i].sp,ps=R[j].strike,ks=o.strike;
 const between=(ps-sp)*(ps-ks)<0; // previous strike lies strictly between spot and current strike
 return{sg,between};});
// market-wide state from previous k settled rounds
const ST=R.map((o,i)=>{const w=k=>{let l=0,s=0,c=0;for(let q=1;q<=k;q++){const j=byT.get(o.t-q*Q);if(j==null)continue;const m=MKT[j];if(!m)continue;c++;s+=m.pnl;if(!m.won)l++;}return{l,s,c};};return{w8:w(8),w4:w(4)};});
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
const ix=sel=>R.map((o,k)=>k).filter(sel);
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${J(stat(E18.filter(Boolean)))}; fav75–93 ${J(stat(FAV.filter(Boolean)))}`);
// causal terciles of signed gap, set on older 75%
const cut=Math.floor(n*.75);const gv=GAP.slice(0,cut).filter(Boolean).map(g=>g.sg).sort((a,b)=>a-b);const t1=gv[Math.floor(gv.length/3)],t2=gv[Math.floor(gv.length*2/3)];
console.log(`\nA) signed strike gap (σ) terciles on older 75%: ${t1.toFixed(2)} / ${t2.toFixed(2)}; with gap ${GAP.filter(Boolean).length}`);
for(const [nm,sel] of [['gap low (against us)',k=>GAP[k]&&GAP[k].sg<t1],['gap mid',k=>GAP[k]&&GAP[k].sg>=t1&&GAP[k].sg<t2],['gap high (with us)',k=>GAP[k]&&GAP[k].sg>=t2],
 ['gap < −0.5σ',k=>GAP[k]&&GAP[k].sg<-.5],['gap > +1σ',k=>GAP[k]&&GAP[k].sg>1],['prev strike in the way',k=>GAP[k]&&GAP[k].between],['prev strike not in way',k=>GAP[k]&&!GAP[k].between]])
 console.log(`   ${nm.padEnd(24)} 18a ${J(stat(ix(sel).map(k=>E18[k]).filter(Boolean)))} | fav ${J(stat(ix(sel).map(k=>FAV[k]).filter(Boolean)))}`);
console.log('\nB) by market-wide 75–93 favourite results in the last 8 rounds:');
for(const [nm,sel] of [['0 lost (w8)',k=>ST[k].w8.c&&ST[k].w8.l===0],['1 lost',k=>ST[k].w8.l===1],['2+ lost',k=>ST[k].w8.l>=2],['sum<0',k=>ST[k].w8.c&&ST[k].w8.s<0],['sum≥0',k=>ST[k].w8.c&&ST[k].w8.s>=0],
 ['no favs in w8',k=>!ST[k].w8.c],['w4 1+ lost',k=>ST[k].w4.l>=1],['w4 0 lost',k=>ST[k].w4.c&&ST[k].w4.l===0]])
 console.log(`   ${nm.padEnd(24)} 18a ${J(stat(ix(sel).map(k=>E18[k]).filter(Boolean)))} | fav ${J(stat(ix(sel).map(k=>FAV[k]).filter(Boolean)))}`);
const G={'skip gap low':k=>GAP[k]&&GAP[k].sg<t1,'skip gap high':k=>GAP[k]&&GAP[k].sg>=t2,'skip gap<−0.5σ':k=>GAP[k]&&GAP[k].sg<-.5,'skip gap>+1σ':k=>GAP[k]&&GAP[k].sg>1,
 'skip prev strike in way':k=>GAP[k]&&GAP[k].between,
 'skip w8 1+ lost':k=>ST[k].w8.l>=1,'skip w8 2+ lost':k=>ST[k].w8.l>=2,'skip w8 sum<0':k=>ST[k].w8.c&&ST[k].w8.s<0,'skip w8 0 lost':k=>ST[k].w8.c&&ST[k].w8.l===0,'skip w4 1+ lost':k=>ST[k].w4.l>=1};
const vr=r=>r==='none'?E18:E18.map((e,i)=>e&&G[r](i)?null:e);
console.log('\nskip gates vs 18a: Δ ¢/round whole | quarters | newest 25%; removed bets');
for(const r of Object.keys(G)){const A=vr(r),d=ms(DD(A,E18,0,n));const q=[0,1,2,3].map(i=>{const[a,b]=Qs(i);return f(ms(DD(A,E18,a,b)).m,2);}).join('/');const[a3,b3]=Qs(3),l=ms(DD(A,E18,a3,b3));
 console.log(`   ${r.padEnd(24)} ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) | ${q} | ${f(l.m)}±${l.se.toFixed(3)}; removed ${J(stat(E18.filter((e,i)=>e&&!A[i])))}`);}
const RUL=['none',...Object.keys(G)];const pooled=[],picks=[];let tb=0;for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,a)).m;if(v>bv){bv=v;best=r;}}
 picks.push(`Q${qq+1} ${best}`);const A=vr(best);pooled.push(...DD(A,E18,a,b));tb+=A.slice(a,b).filter(Boolean).length;}
const p=ms(pooled);console.log(`\nWF (fit older, score next quarter): ${picks.join(', ')} → ${f(p.m)}±${p.se.toFixed(3)} (${(p.m/(p.se||1)).toFixed(1)} SE; ${tb} test bets)`);
let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,cut)).m;if(v>bv){bv=v;best=r;}}
const t=ms(DD(vr(best),E18,cut,n));console.log(`75/25: picked on older 75% "${best}" (${f(bv)}) → newest 25% ${f(t.m)}±${t.se.toFixed(3)}; test bets ${vr(best).slice(cut).filter(Boolean).length}`);
// forward re-checks of standing leads
const utc=k=>new Date(R[k].t).getUTCHours(),endU=k=>new Date(R[k].t+Q).getUTCHours();
const L={'skip 23–01 UTC (start 23 or 00)':k=>{const h=utc(k);return h===23||h===0;}};
for(const [nm,g] of Object.entries(L)){const A=E18.map((e,i)=>e&&g(i)?null:e),d=ms(DD(A,E18,0,n));console.log(`forward lead ${nm}: ${f(d.m)}±${d.se.toFixed(3)}; removed ${J(stat(E18.filter((e,i)=>e&&!A[i])))}`);}
