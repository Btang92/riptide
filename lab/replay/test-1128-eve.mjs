// Nov 28 evening. Live = 2026-11-18a. Idea: FUNDING / UTC DAILY-CLOSE timing. Binance/Bybit/OKX perp funding settles at 00/08/16 UTC and
// 00 UTC is also the daily candle close; in November (EST) 00 UTC = 19:00 ET, inside the autopsy's weakest block (16–20 ET, 37 runs) and
// the 18–20 ET lead. If the weakness is caused by the funding/daily-close event, it should (a) follow UTC across the Nov 2 DST change
// and (b) show up at 08 and 16 UTC too (independent check, not used to pick). Rules skip 18a bets in rounds near F ∈ funding times:
// the round settling AT F (start F−15), the round starting at F, both, ±30 min, ±60 min; for 00 UTC only and for all three.
import {R,feeP,stat} from './sim.mjs';import {et} from './lib.mjs';
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d);
const ms=d=>{if(!d.length)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0,n:d.length};};
const side=(a,c)=>c?a.ya:a.na,n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)];
function at(o,s,m=3,lo=75,hi=90){const a=o.at[s];if(!a||!a.f||a.ya==null||a.na==null||a.pu==null)return null;const c=a.pu>=.5?1:0,ask=side(a,c);
 if(ask<lo||ask>hi)return null;const edge=Math.max(a.pu,1-a.pu)*100-ask-feeP(ask);if(edge<m)return null;const won=o.up===c;return{t:o.t,c,ask,won,kind:'band',pnl:(won?100-ask:-ask)-feeP(ask)};}
function fav(o,s,lo,hi){const a=o.at[s];if(!a||a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<lo||ask>hi)return null;
 if(a.pu!=null&&(a.pu>=.5?1:0)!==c)return null;const won=o.up===c;return{t:o.t,c,ask,won,kind:'add',pnl:(won?100-ask:-ask)-feeP(ask)};}
const E18=R.map(o=>at(o,240)||fav(o,240,91,93));
const FAV=R.map(o=>fav(o,240,75,93));            // all 75–93 favourites at 4:00 (bigger sample, model-free)
const DST=Date.parse('2026-11-01T06:00:00Z');
// minutes from round START to the nearest funding time F (signed: start − F), per UTC hour set
const off=(t,hrs)=>{const d=new Date(t);let best=1e9;for(const dd of [-1,0,1])for(const h of hrs){const F=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+dd,h);const x=(t-F)/60000;if(Math.abs(x)<Math.abs(best))best=x;}return best;};
const O0=R.map(o=>off(o.t,[0])),O3=R.map(o=>off(o.t,[0,8,16])),O8=R.map(o=>off(o.t,[8,16]));
const H=R.map(o=>et(o.t+240000).h);
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${J(stat(E18.filter(Boolean)))}`);
// descriptive: by offset of round start vs F (−60..+45)
for(const [nm,O] of [['00 UTC',O0],['08+16 UTC',O8]]){console.log(`\nby round start − F (${nm}):`);
 for(const x of [-60,-45,-30,-15,0,15,30,45]){const i=R.map((o,k)=>k).filter(k=>O[k]===x);
  console.log(`   ${String(x).padStart(4)}  18a ${J(stat(i.map(k=>E18[k]).filter(Boolean)))}  | fav75–93 ${J(stat(i.map(k=>FAV[k]).filter(Boolean)))}`);}}
// DST split: does the 18–20 ET weakness follow ET or UTC?
console.log('\nDST check (18a / fav75–93):');
for(const [nm,sel] of [['18–20 ET before Nov 1 (=22–00 UTC)',k=>R[k].t<DST&&H[k]>=18&&H[k]<20],['18–20 ET after Nov 1 (=23–01 UTC)',k=>R[k].t>=DST&&H[k]>=18&&H[k]<20],
  ['23–01 UTC before Nov 1 (=19–21 ET)',k=>R[k].t<DST&&(O0[k]>=-60&&O0[k]<60)],['23–01 UTC after Nov 1',k=>R[k].t>=DST&&(O0[k]>=-60&&O0[k]<60)],
  ['16–20 ET before',k=>R[k].t<DST&&H[k]>=16&&H[k]<20],['16–20 ET after',k=>R[k].t>=DST&&H[k]>=16&&H[k]<20]]){
 const i=R.map((o,k)=>k).filter(sel);console.log(`   ${nm.padEnd(38)} 18a ${J(stat(i.map(k=>E18[k]).filter(Boolean)))} | fav ${J(stat(i.map(k=>FAV[k]).filter(Boolean)))}`);}
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
const WIN={'settle@F':x=>x===-15,'start@F':x=>x===0,'both':x=>x===-15||x===0,'±30':x=>x>=-30&&x<=15,'±60':x=>x>=-60&&x<=45};
const RUL=['none'];for(const s of ['00','all3'])for(const w of Object.keys(WIN))RUL.push(`${s} ${w}`);
const vr=r=>{if(r==='none')return E18;const[s,w]=r.split(' ');const O=s==='00'?O0:O3;return E18.map((e,i)=>e&&WIN[w](O[i])?null:e);};
console.log('\nskip gates vs 18a: Δ ¢/round whole | quarters; removed bets');
for(const r of RUL.slice(1)){const A=vr(r),d=ms(DD(A,E18,0,n));const q=[0,1,2,3].map(i=>{const[a,b]=Qs(i);return f(ms(DD(A,E18,a,b)).m,2);}).join('/');
 console.log(`   ${r.padEnd(14)} ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) | ${q}; removed ${J(stat(E18.filter((e,i)=>e&&!A[i])))}`);}
// independent check: windows at 08/16 UTC only
console.log('\nout-of-sample check, 08+16 UTC only:');
for(const w of Object.keys(WIN)){const A=E18.map((e,i)=>e&&WIN[w](O8[i])?null:e),d=ms(DD(A,E18,0,n));console.log(`   ${w.padEnd(9)} ${f(d.m)}±${d.se.toFixed(3)}; removed ${J(stat(E18.filter((e,i)=>e&&!A[i])))}`);}
const pooled=[],picks=[];let tb=0;for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,a)).m;if(v>bv){bv=v;best=r;}}
 picks.push(`Q${qq+1} ${best}`);const A=vr(best);pooled.push(...DD(A,E18,a,b));tb+=A.slice(a,b).filter(Boolean).length;}
const p=ms(pooled);console.log(`\nWF: ${picks.join(', ')} → ${f(p.m)}±${p.se.toFixed(3)} (${(p.m/(p.se||1)).toFixed(1)} SE; ${tb} test bets)`);
// forward check of morning lead: 18–20 ET floor 85
const fl=E18.map((e,i)=>e&&H[i]>=18&&H[i]<20&&e.kind==='band'&&e.ask<85?null:e);const sk=E18.map((e,i)=>e&&H[i]>=18&&H[i]<20?null:e);
const since=R.findIndex(o=>o.t>=Date.parse('2026-11-20T00:00:00Z')),am=R.findIndex(o=>o.t>=Date.parse('2026-11-28T11:15:00Z'));
for(const [nm,A] of [['18–20 floor 85',fl],['skip 18–20',sk]]){const d=ms(DD(A,E18,0,n)),g=ms(DD(A,E18,since,n));
 console.log(`${nm}: whole ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/d.se).toFixed(1)} SE); since Nov 20 ${f(g.m)}±${g.se.toFixed(3)}, removed ${J(stat(E18.slice(since).filter((e,i)=>e&&!A[since+i])))}; since this morning removed ${J(stat(E18.slice(am).filter((e,i)=>e&&!A[am+i])))}`);}
console.log('18a since this morning (11:15 UTC):',J(stat(E18.slice(am).filter(Boolean))),'since Nov 20:',J(stat(E18.slice(since).filter(Boolean))));
