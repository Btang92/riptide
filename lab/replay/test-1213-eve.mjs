// Dec 13 evening. Live = 2026-12-11b (BTC side = 2026-11-18a: 4:00 lock, 75–90¢ band with read ≥ ask+fee+3, + 91–93¢ read-agreeing
// favourite add-on, all hours). BTC rounds rebuilt from Kalshi's public API (lab/kxrebuild/dlpar2 + tokhist + tofull) + Coinbase candles.
// (A) PER-SLOT LOCK TIME (price paid / which rounds): the hour study found the jumpiest minutes are :00–:02 and :30–:31, i.e. the first
//     minutes of the :00 and :30 rounds, and the :45 round's end is calmest. The lock time has only been tested as one time for all rounds.
//     Here each round slot (:00/:15/:30/:45 start) may use its own lock (3:00 / 4:00 / 5:00), same 18a rule at that checkpoint.
//     A1 fixed hypothesis (set before looking): :00 and :30 rounds lock at 5:00, :15/:45 at 4:00.
//     A2 expanding walk-forward: per slot pick the lock with the best ¢/round on older rounds only, score Q2–Q4.
// (B) 18a LOSS CLUSTERING (which rounds): do 18a losses come in clusters? Pause H hours after an 18a loss (H = 0.5/1/2/4/8),
//     rolling hit rate of last 10 18a bets as a gate, and 2× after a clean run. Random-skip null for the pauses. Walk-forward picks H.
//     (Nov 15 tested streak pauses only under the old 12–24 rule on fewer rounds.)
// (C) Forward of open leads (imb3<0 skip from Dec 11 12:00 UTC, $500 level from Dec 10 12:00 UTC, small run-up from Dec 8 12:00 UTC).
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const M=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),side=(a,c)=>c?a.ya:a.na,n=R.length;
const ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/n;return{m,se:n>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n):0,n};};
const st=A=>J(stat(A.filter(Boolean)));
const Qb=q=>[Math.floor(n*q/4),Math.floor(n*(q+1)/4)],[a1]=Qb(1),q3=Qb(3)[0],half=n>>1;
const LIVE={lo:75,hi:90,m:3,alo:91,ahi:93};
function betP(a,pu,C){if(!a||a.ya==null||a.na==null)return null;
 {const c=pu>=.5?1:0,ask=side(a,c);if(ask>=C.lo&&ask<=C.hi&&Math.max(pu,1-pu)*100-ask-feeP(ask)>=C.m)return{c,ask,part:'band'};}
 if(C.alo){const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask>=C.alo&&ask<=C.ahi&&(pu>=.5?1:0)===c&&!(ask>=C.lo&&ask<=C.hi))return{c,ask,part:'add'};}
 return null;}
const mk=(o,b,s)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,part:b.part,s,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const atS=(o,s)=>{const a=o.at[s];if(!a||!a.f)return null;return mk(o,betP(a,a.pu,LIVE),s);};
const E=R.map(o=>atS(o,240));
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,16)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}`);
console.log(`18a all ${st(E)} | Q2–Q4 ${st(E.slice(a1))} | newest 25% ${st(E.slice(q3))}`);
for(let q=0;q<4;q++){const[a,b]=Qb(q);console.log(`   Q${q+1} ${new Date(R[a].t).toISOString().slice(5,10)}: ${st(E.slice(a,b))}`);}
console.log(`   parts: band ${st(E.filter(e=>e&&e.part==='band'))} | add-on ${st(E.filter(e=>e&&e.part==='add'))}`);
const pr=(X,a=0,b=n)=>{const d=[];for(let i=a;i<b;i++)d.push((X[i]?.pnl||0)-(E[i]?.pnl||0));const r=ms(d);return`${f(r.m)}±${r.se.toFixed(3)}`;};
const rep=(nm,X)=>console.log(`   ${nm.padEnd(34)} ${st(X)} | paired ¢/round whole ${pr(X)} | halves ${pr(X,0,half)} / ${pr(X,half)} | Q2–Q4 ${pr(X,a1)} | newest 25% ${pr(X,q3)}`);
// ---------- (A) per-slot lock ----------
const slot=o=>new Date(o.t).getUTCMinutes()/15|0;const LK=[180,240,300];
const BY={};for(const s of LK)BY[s]=R.map(o=>atS(o,s));
console.log('\n(A) PER-SLOT LOCK TIME');
for(const s of LK)rep(`all rounds lock ${s/60}:00`,BY[s]);
console.log('   by slot (¢/round vs 4:00 lock, whole | halves):');
for(let k=0;k<4;k++){const idx=R.map((o,i)=>slot(o)===k?i:-1).filter(i=>i>=0);
 const line=LK.map(s=>{const d=idx.map(i=>(BY[s][i]?.pnl||0)-(E[i]?.pnl||0)),h1=idx.filter(i=>i<half).map(i=>(BY[s][i]?.pnl||0)-(E[i]?.pnl||0)),h2=idx.filter(i=>i>=half).map(i=>(BY[s][i]?.pnl||0)-(E[i]?.pnl||0));const r=ms(d);
  return`${s/60}:00 ${st(idx.map(i=>BY[s][i]))} Δ${f(r.m)}±${r.se.toFixed(3)} (${f(ms(h1).m,2)}/${f(ms(h2).m,2)})`;}).join('  ');
 console.log(`   :${String(k*15).padStart(2,'0')} ${line}`);}
const A1=R.map((o,i)=>{const k=slot(o);return(k===0||k===2)?BY[300][i]:E[i];});rep('A1 fixed :00/:30 lock 5:00',A1);
{const A2=E.slice();const picks=[];for(let q=1;q<4;q++){const[a,b]=Qb(q);const pk=[];for(let k=0;k<4;k++){let best=240,bv=-1e9;for(const s of LK){let t=0;for(let i=0;i<a;i++)if(slot(R[i])===k)t+=BY[s][i]?.pnl||0;if(t>bv+1e-9){bv=t;best=s;}}pk.push(best/60);for(let i=a;i<b;i++)if(slot(R[i])===k)A2[i]=BY[best][i];}picks.push(pk.join('/'));}
 rep('A2 walk-forward per slot',A2);console.log(`      picks (Q2/Q3/Q4, slots :00/:15/:30/:45): ${picks.join(' | ')}`);}
// ---------- (B) loss clustering ----------
console.log('\n(B) 18a LOSS CLUSTERING');
const BI=E.map((e,i)=>e?i:-1).filter(i=>i>=0);// bet indices in time order
{let lastLoss=-1e15;const rows=[];const hist=[];
 for(const i of BI){const e=E[i];const h=(e.t-lastLoss)/3.6e6;const last10=hist.slice(-10);rows.push({i,h,w10:last10.length===10?last10.filter(Boolean).length:null,prevWon:hist.length?hist.at(-1):null});hist.push(e.won);if(!e.won)lastLoss=e.t+900000;}
 const g=(sel)=>{const b=rows.filter(sel).map(r=>E[r.i]);return J(stat(b));};
 console.log(`   after a loss settled within: ≤1h ${g(r=>r.h<=1)} | 1–4h ${g(r=>r.h>1&&r.h<=4)} | 4–24h ${g(r=>r.h>4&&r.h<=24)} | >24h ${g(r=>r.h>24)}`);
 console.log(`   previous 18a bet lost ${g(r=>r.prevWon===false)} vs won ${g(r=>r.prevWon===true)}`);
 console.log(`   last-10 wins ≤7 ${g(r=>r.w10!=null&&r.w10<=7)} | 8 ${g(r=>r.w10===8)} | 9 ${g(r=>r.w10===9)} | 10 ${g(r=>r.w10===10)}`);
 // halves of the ≤4h split
 const hh=(a,b)=>`${J(stat(rows.filter(r=>r.i>=a&&r.i<b&&r.h<=4).map(r=>E[r.i])))} vs ${J(stat(rows.filter(r=>r.i>=a&&r.i<b&&r.h>4).map(r=>E[r.i])))}`;
 console.log(`   ≤4h vs >4h by half: H1 ${hh(0,half)} | H2 ${hh(half,n)}`);
 // pause rules: skip 18a bets within H h of the last loss's settlement (paused bets don't update the loss clock: losses are still observed as paper results)
 const pause=H=>{const X=E.slice();for(const r of rows)if(r.h<=H)X[r.i]=null;return X;};
 const Hs=[0.5,1,2,4,8];for(const H of Hs){const X=pause(H);rep(`pause ${H}h after a loss (skip ${rows.filter(r=>r.h<=H).length})`,X);}
 const gate=X=>{const Y=E.slice();for(const r of rows)if(r.w10!=null&&r.w10<=X)Y[r.i]=null;return Y;};
 for(const X of[7,8])rep(`skip when last-10 wins ≤${X}`,gate(X));
 const dbl=E.map((e,k)=>e);for(const r of rows)if(r.w10===10)dbl[r.i]={...E[r.i],pnl:E[r.i].pnl*2};rep('2× when last 10 all won',dbl);
 // random-skip null for the 4h pause (same count of skipped bets)
 const k4=rows.filter(r=>r.h<=4).length;let seed=7;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;const nul=[];
 for(let t=0;t<400;t++){const pick=new Set();while(pick.size<k4)pick.add(BI[Math.floor(rnd()*BI.length)]);let d=0;for(const i of pick)d-=E[i].pnl;nul.push(d/n);}nul.sort((a,b)=>a-b);
 console.log(`   random skip of ${k4} bets: 95th pct ${f(nul[Math.floor(nul.length*.95)])} ¢/round, median ${f(nul[nul.length>>1])}`);
 // walk-forward pick of H (incl. no pause)
 const W=E.slice();const pk=[];const opts=[0,...Hs];
 for(let q=1;q<4;q++){const[a,b]=Qb(q);let best=0,bv=-1e9;for(const H of opts){const X=H?pause(H):E;let t=0;for(let i=0;i<a;i++)t+=X[i]?.pnl||0;if(t>bv+1e-9){bv=t;best=H;}}pk.push(best);const X=best?pause(best):E;for(let i=a;i<b;i++)W[i]=X[i];}
 rep('B walk-forward pause H',W);console.log(`      picks Q2/Q3/Q4: ${pk.join(' / ')} h`);}
// ---------- (C) forward of open leads ----------
const KM=JSON.parse(fs.readFileSync('lab/data/kxmin.json'));
const askMin=(o,c,s1=180)=>{const k=KM[o.t];if(!k)return null;let m=null;for(const x of k){if(x[0]>s1||x[1]==null||x[2]==null)continue;const a=c?x[2]:100-x[1];if(a>0&&a<100)m=m==null?a:Math.min(m,a);}return m;};
const T8=Date.UTC(2026,11,8,12),T10=Date.UTC(2026,11,10,12),T11=Date.UTC(2026,11,11,12);const FWd=[];
for(let i=0;i<n;i++){const e=E[i],o=R[i];if(!e||e.t<T8||!o.at[120])continue;const da=e.ask-side(o.at[120],e.c);const mn=askMin(o,e.c);FWd.push({...e,da,dr:mn==null?null:e.ask-mn});}
console.log(`\n(C) forward since Dec 8 12:00 UTC: 18a ${st(E.filter(e=>e&&e.t>=T8))}; ≤8¢ 2:00→4:00 ${st(FWd.filter(b=>b.da<=8))}; ≤15¢ from low ${st(FWd.filter(b=>b.dr!=null&&b.dr<=15))}; neither ${st(FWd.filter(b=>b.da>8&&!(b.dr!=null&&b.dr<=15)))}`);
const b500=(e,o)=>{const cm=M[o.t+180000];if(!cm)return null;const lo=Math.min(cm[4],o.strike),hi=Math.max(cm[4],o.strike);return Math.floor(hi/500)*500>lo;};
const P5=E.map((e,i)=>e&&e.t>=T10?{...e,b:b500(e,R[i])}:null).filter(Boolean);
console.log(`    since Dec 10 12:00 UTC: 18a ${st(E.filter(e=>e&&e.t>=T10))}; $500 between ${st(P5.filter(b=>b.b))} vs none ${st(P5.filter(b=>b.b===false))}`);
const FL=JSON.parse(fs.readFileSync('lab/flowdata/minutes.json')).m;
const fw=(t,a,b)=>{let bu=0,se=0,k=0;for(let m=a;m<b;m++){const x=FL[(t/1000)+m*60];if(!x)continue;bu+=x[0];se+=x[1];k++;}return k>=Math.max(1,(b-a)*.8)&&bu+se>0?(bu-se)/(bu+se):null;};
const F11=[];for(const e of E){if(!e||e.t<T11)continue;const x=fw(e.t,1,4);F11.push({...e,imb3:x==null?null:x*(e.c?1:-1)});}
console.log(`    since Dec 11 12:00 UTC: 18a ${st(E.filter(e=>e&&e.t>=T11))}; imb3<0 (would skip) ${st(F11.filter(b=>b.imb3!=null&&b.imb3<0))} vs ≥0 ${st(F11.filter(b=>b.imb3!=null&&b.imb3>=0))}; no flow ${F11.filter(b=>b.imb3==null).length}`);
const T6=Date.UTC(2026,11,6,23,15);console.log(`    since Dec 6 23:15 UTC: 18a ${st(E.filter(e=>e&&e.t>=T6))}`);
