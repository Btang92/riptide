// Nov 29 morning. Live = 2026-11-18a. Two untested which-rounds ideas at the 4:00 lock:
// A) BET CLUSTERING / recent-bet state: 18a bets often come in runs (BTC far from strike for several rounds in a row). Is the 2nd/3rd
//    bet in a run worse (market already adjusted) or better (trend persistence)? Gates skip an 18a bet when: the previous round also
//    had an 18a bet; ≥2 of the last 4 rounds had one; the previous 18a bet within 60 min LOST; the previous 18a bet within 60 min was
//    on the OTHER side; or (opposite) skip the FIRST bet of a run. Uses only rounds already settled before the 4:00 lock
//    (previous round settles at its 15:00 = this round's 0:00, so it is known).
// B) WEEKEND vs WEEKDAY under 18a (Sat/Sun ET), and day of week, as skip gates.
import {R,feeP,stat} from './sim.mjs';import {et} from './lib.mjs';
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d);
const ms=d=>{if(!d.length)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0,n:d.length};};
const side=(a,c)=>c?a.ya:a.na,n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)];
function at(o,s,m=3,lo=75,hi=90){const a=o.at[s];if(!a||!a.f||a.ya==null||a.na==null||a.pu==null)return null;const c=a.pu>=.5?1:0,ask=side(a,c);
 if(ask<lo||ask>hi)return null;const edge=Math.max(a.pu,1-a.pu)*100-ask-feeP(ask);if(edge<m)return null;const won=o.up===c;return{t:o.t,c,ask,won,kind:'band',pnl:(won?100-ask:-ask)-feeP(ask)};}
function fav(o,s,lo,hi){const a=o.at[s];if(!a||a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<lo||ask>hi)return null;
 if(a.pu!=null&&(a.pu>=.5?1:0)!==c)return null;const won=o.up===c;return{t:o.t,c,ask,won,kind:'add',pnl:(won?100-ask:-ask)-feeP(ask)};}
const E18=R.map(o=>at(o,240)||fav(o,240,91,93));
const FAV=R.map(o=>fav(o,240,75,93));
const byT=new Map(R.map((o,i)=>[o.t,i]));const Q=15*60000;
const prevE=(i,k)=>{const j=byT.get(R[i].t-k*Q);return j==null?null:E18[j];};
// state for round i (only settled info): previous-round bet, count in last 4, last 18a bet within 60 min (result, side)
const S=R.map((o,i)=>{const p1=prevE(i,1);let c4=0;for(let k=1;k<=4;k++)if(prevE(i,k))c4++;let last=null;for(let k=1;k<=4&&!last;k++){const e=prevE(i,k);if(e)last=e;}
 const nx=byT.get(o.t+Q);return{p1:!!p1,c4,last,next:nx!=null&&!!E18[nx]};});
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
const ix=sel=>R.map((o,k)=>k).filter(sel);
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${J(stat(E18.filter(Boolean)))}`);
console.log('\nA) 18a bets by recent-bet state:');
for(const [nm,sel] of [['prev round had 18a bet',k=>S[k].p1],['prev round no bet',k=>!S[k].p1],['0 of last 4',k=>S[k].c4===0],['1 of last 4',k=>S[k].c4===1],['2+ of last 4',k=>S[k].c4>=2],
 ['last bet ≤60m WON',k=>S[k].last&&S[k].last.won],['last bet ≤60m LOST',k=>S[k].last&&!S[k].last.won],['last bet same side',k=>S[k].last&&S[k].last.c===E18[k]?.c],['last bet other side',k=>S[k].last&&S[k].last.c!==E18[k]?.c]])
 console.log(`   ${nm.padEnd(24)} 18a ${J(stat(ix(sel).map(k=>E18[k]).filter(Boolean)))}`);
console.log('   same split for all 75–93 favourites (state still = 18a bets):');
for(const [nm,sel] of [['prev round had 18a bet',k=>S[k].p1],['prev round no bet',k=>!S[k].p1],['last bet ≤60m LOST',k=>S[k].last&&!S[k].last.won]])
 console.log(`   ${nm.padEnd(24)} fav ${J(stat(ix(sel).map(k=>FAV[k]).filter(Boolean)))}`);
const ET=R.map(o=>{const d=new Date(o.t-5*3600e3+(o.t<Date.parse('2026-11-01T06:00:00Z')?3600e3:0));return d.getUTCDay();});
console.log('\nB) 18a by ET weekday (0=Sun):');for(let d=0;d<7;d++)console.log(`   ${d} 18a ${J(stat(ix(k=>ET[k]===d).map(k=>E18[k]).filter(Boolean)))} | fav ${J(stat(ix(k=>ET[k]===d).map(k=>FAV[k]).filter(Boolean)))}`);
console.log(`   weekend 18a ${J(stat(ix(k=>ET[k]===0||ET[k]===6).map(k=>E18[k]).filter(Boolean)))} weekday ${J(stat(ix(k=>ET[k]>0&&ET[k]<6).map(k=>E18[k]).filter(Boolean)))}`);
const G={'skip if prev round bet':k=>S[k].p1,'skip if 2+ of last 4':k=>S[k].c4>=2,'skip if last ≤60m lost':k=>S[k].last&&!S[k].last.won,'skip if last other side':k=>S[k].last&&S[k].last.c!==E18[k].c,
 'skip first of run':k=>!S[k].p1,'skip weekend':k=>ET[k]===0||ET[k]===6,'skip weekday':k=>ET[k]>0&&ET[k]<6,'skip Sat':k=>ET[k]===6,'skip Sun':k=>ET[k]===0};
const vr=r=>r==='none'?E18:E18.map((e,i)=>e&&G[r](i)?null:e);
console.log('\nskip gates vs 18a: Δ ¢/round whole | quarters | newest 25%; removed bets');
for(const r of Object.keys(G)){const A=vr(r),d=ms(DD(A,E18,0,n));const q=[0,1,2,3].map(i=>{const[a,b]=Qs(i);return f(ms(DD(A,E18,a,b)).m,2);}).join('/');const[a3,b3]=Qs(3),l=ms(DD(A,E18,a3,b3));
 console.log(`   ${r.padEnd(24)} ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) | ${q} | ${f(l.m)}±${l.se.toFixed(3)}; removed ${J(stat(E18.filter((e,i)=>e&&!A[i])))}`);}
const RUL=['none',...Object.keys(G)];const pooled=[],picks=[];let tb=0;for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,a)).m;if(v>bv){bv=v;best=r;}}
 picks.push(`Q${qq+1} ${best}`);const A=vr(best);pooled.push(...DD(A,E18,a,b));tb+=A.slice(a,b).filter(Boolean).length;}
const p=ms(pooled);console.log(`\nWF (fit older, score next quarter): ${picks.join(', ')} → ${f(p.m)}±${p.se.toFixed(3)} (${(p.m/(p.se||1)).toFixed(1)} SE; ${tb} test bets)`);
// fixed train/test 75/25 for the single best-looking gate
const cut=Math.floor(n*.75);let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,cut)).m;if(v>bv){bv=v;best=r;}}
const t=ms(DD(vr(best),E18,cut,n));console.log(`75/25: picked on older 75% "${best}" (${f(bv)}) → newest 25% ${f(t.m)}±${t.se.toFixed(3)}; test bets ${vr(best).slice(cut).filter(Boolean).length}`);
// C) follow-up add-on (chosen after seeing A, so a lead at best): in the round right after an 18a bet (or 2+ of last 4), also bet the
//    4:00 Kalshi favourite 75–93¢ when RIPTIDE's read agrees, even if the edge gate fails.
console.log('\nC) add-on after a bet:');
for(const [nm,cond] of [['prev round bet',k=>S[k].p1],['prev bet same side',k=>S[k].p1&&prevE(k,1).c===(FAV[k]?.c)],['2+ of last 4',k=>S[k].c4>=2]]){
 const A=E18.map((e,i)=>e||(cond(i)&&FAV[i])||null),d=ms(DD(A,E18,0,n)),h=Math.floor(n/2),d1=ms(DD(A,E18,0,h)),d2=ms(DD(A,E18,h,n)),[a3,b3]=Qs(3),l=ms(DD(A,E18,a3,b3));
 console.log(`   ${nm.padEnd(20)} Δ ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) halves ${f(d1.m)}/${f(d2.m)} newest25 ${f(l.m)}±${l.se.toFixed(3)}; added ${J(stat(A.filter((e,i)=>e&&!E18[i])))}`);}
