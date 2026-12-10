// Dec 9 evening. Live = 2026-11-18a (4:00 lock, 75–90¢ band with read ≥ ask+fee+3, + 91–93¢ read-agreeing favourite add-on, all hours).
// Server's Kalshi history still unavailable → rounds rebuilt from Kalshi's public API (lab/kxrebuild/dlpar2.mjs keeps per-minute
// trade low/high, yes-ask low and yes-bid high, so resting-bid fills can be checked).
// (A) LIMIT ENTRY ON 18a BETS (changes price paid). When 18a would buy our side at ask A at 4:00, instead rest a bid at A−d
//     (d = 1..5¢) for W minutes (4:00→5:00/6:00/7:00). Fill: strict = a trade printed THROUGH our price (YES side: trade low ≤ L−1;
//     NO side: YES trade high ≥ 100−L+1) — certain fill under price-time priority; book = strict OR the opposite quote reached our
//     price (YES: ask low ≤ L; NO: YES bid high ≥ 100−L), also a certain fill; loose = a trade AT our price (needs front of queue). Fee on fill: maker
//     0.0175·P·(1−P) (and 0 / taker as sensitivity). Unfilled: skip, or chase at the window-end ask if the read there still clears
//     ask+fee+3 and ask ≤ 90 (taker fee). Adverse selection shows as filled bets winning less than unfilled ones.
//     Expanding walk-forward Q2–Q4 choosing (d, W, fill, unfilled) on older rounds, paired per round vs 18a; random null not needed
//     (no stake changes), noise = paired SE.
// (B) Forward of the 'small run-up into the lock' family (Dec 8 ≤8¢ 2:00→4:00, Dec 9 ≤15¢ from 0:00–3:00 low) on rounds from Dec 8 12:00 UTC.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const KF=JSON.parse(fs.readFileSync('lab/data/kxfull.json'));
const f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),side=(a,c)=>c?a.ya:a.na,n=R.length,J=JSON.stringify;
const ms=d=>{const n=d.length,m=d.reduce((s,v)=>s+v,0)/n;return{m,se:Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n),n};};
const st=A=>J(stat(A.filter(Boolean)));
const makerP=a=>0.0175*a*(100-a)/100;
const Qb=q=>[Math.floor(n*q/4),Math.floor(n*(q+1)/4)],[a1]=Qb(1),q3=Qb(3)[0];
function bet(o,C){const a=o.at[240];if(!a||!a.f||a.ya==null||a.na==null)return null;const pu=a.pu;
 {const c=pu>=.5?1:0,ask=side(a,c);if(ask>=C.lo&&ask<=C.hi&&Math.max(pu,1-pu)*100-ask-feeP(ask)>=C.m)return{c,ask,part:'band'};}
 if(C.alo){const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask>=C.alo&&ask<=C.ahi&&(pu>=.5?1:0)===c&&!(ask>=C.lo&&ask<=C.hi))return{c,ask,part:'add'};}
 return null;}
const LIVE={lo:75,hi:90,m:3,alo:91,ahi:93};
const E=R.map(o=>{const b=bet(o,LIVE);if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,part:b.part,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};});
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,16)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}`);
console.log(`18a all ${st(E)} | Q2–Q4 ${st(E.slice(a1))} | newest 25% ${st(E.slice(q3))}`);
for(let q=0;q<4;q++){const[a,b]=Qb(q);console.log(`   Q${q+1} ${new Date(R[a].t).toISOString().slice(5,10)}: ${st(E.slice(a,b))}`);}
// minute rows: [endOffset s, bid¢, ask¢, vol, tradeLo¢, tradeHi¢, askLo¢, bidHi¢]
const mins=t=>KF[t]||null;
// first minute (end offset in (240, 240+60W]) where our resting bid at L fills
function fillAt(o,c,L,W,mode){const k=mins(o.t);if(!k)return undefined;let seen=0;
 for(const x of k){if(x[0]<=240||x[0]>240+60*W)continue;seen++;
  if(c){const lo=x[4];if(lo!=null&&(mode==='loose'?lo<=L:lo<=L-1))return x[0];if(mode==='book'&&x[6]!=null&&x[6]<=L)return x[0];}
  else{const hi=x[5];if(hi!=null&&(mode==='loose'?hi>=100-L:hi>=100-L+1))return x[0];if(mode==='book'&&x[7]!=null&&x[7]>=100-L)return x[0];}}
 return seen?null:undefined;}
// configs
const CF=[];for(const d of[1,2,3,4,5])for(const W of[1,2,3])for(const mode of['strict','book','loose'])for(const un of['skip','chase'])CF.push({d,W,mode,un});
const lbl=C=>`d${C.d} W${C.W} ${C.mode} ${C.un}`;
let nodata=0;
function sim(i,C,fee='maker'){const e=E[i];if(!e)return{p:0};const o=R[i];const L=e.ask-C.d;const fa=fillAt(o,e.c,L,C.W,C.mode);
 if(fa===undefined)return{p:e.pnl,nd:1};
 if(fa!=null){const fp=fee==='maker'?makerP(L):fee==='taker'?feeP(L):0;return{p:(e.won?100-L:-L)-fp,fill:1,won:e.won};}
 if(C.un==='skip')return{p:0,miss:1,won:e.won};
 const s=240+60*C.W,a=o.at[s];if(!a||a.ya==null||a.na==null)return{p:0,miss:1,won:e.won};
 const ask=side(a,e.c),ps=e.c?a.pu:1-a.pu;if(ask>90||ask<=0||ps*100-ask-feeP(ask)<3)return{p:0,miss:1,won:e.won};
 return{p:(e.won?100-ask:-ask)-feeP(ask),chase:1,cask:ask,won:e.won};}
const P0=E.map(e=>e?e.pnl:0);
const P=CF.map(C=>R.map((o,i)=>sim(i,C)));
console.log('\n(A) limit entry on 18a bets, whole sample (¢ total; paired vs 18a per round; fills; filled win% vs unfilled win%)');
const rows=CF.map((C,k)=>{const d=P[k].map((x,i)=>x.p-P0[i]);const r=ms(d);const fl=P[k].filter(x=>x.fill),mi=P[k].filter(x=>x.miss||x.chase);
 const h=n>>1;const r1=ms(d.slice(0,h)),r2=ms(d.slice(h));
 return{C,k,r,r1,r2,tot:P[k].reduce((s,x)=>s+x.p,0),fills:fl.length,fw:fl.filter(x=>x.won).length/Math.max(1,fl.length),un:mi.length,uw:mi.filter(x=>x.won).length/Math.max(1,mi.length),ch:P[k].filter(x=>x.chase).length};});
console.log(`   18a total ${P0.reduce((s,v)=>s+v,0).toFixed(0)} on ${E.filter(Boolean).length} bets; no minute data for ${R.filter((o,i)=>E[i]&&!KF[o.t]).length}`);
for(const x of rows)console.log(`   ${lbl(x.C).padEnd(24)} total ${x.tot.toFixed(0).padStart(5)} | paired ${f(x.r.m)}±${x.r.se.toFixed(3)} (${(x.r.m/x.r.se).toFixed(1)} SE) halves ${f(x.r1.m,2)}/${f(x.r2.m,2)} | fills ${x.fills} won ${(x.fw*100).toFixed(0)}% | unfilled ${x.un} won ${(x.uw*100).toFixed(0)}%${x.C.un==='chase'?` chased ${x.ch}`:''}`);
// fee sensitivity for strict skip/chase d2 W2
for(const fee of['zero','maker','taker'])for(const C of[{d:2,W:2,mode:'strict',un:'chase'},{d:1,W:1,mode:'strict',un:'chase'},{d:3,W:3,mode:'strict',un:'chase'}]){const d=R.map((o,i)=>sim(i,C,fee).p-P0[i]);const r=ms(d);console.log(`   fee ${fee} ${lbl(C)}: ${f(r.m)}±${r.se.toFixed(3)}`);}
// walk-forward
const pre=P.map(p=>{const c=[0];for(let i=0;i<n;i++)c.push(c.at(-1)+p[i].p-P0[i]);return c;});
const X=[],picks=[];let tb=0;for(let q=1;q<4;q++){const[a,b]=Qb(q);let bk=0;for(let k=1;k<CF.length;k++)if(pre[k][a]>pre[bk][a])bk=k;picks.push(lbl(CF[bk]));
 for(let i=a;i<b;i++){X.push(P[bk][i].p-P0[i]);if(E[i])tb++;}}
const rw=ms(X);console.log(`\n   WF Q2–Q4 picks ${picks.join(' / ')}: paired vs 18a ${f(rw.m)}±${rw.se.toFixed(3)} ¢/round (${(rw.m/rw.se).toFixed(1)} SE) over ${tb} 18a bets`);
{let bk=0;for(let k=1;k<CF.length;k++)if(pre[k][q3]>pre[bk][q3])bk=k;const d=[];let nb=0;for(let i=q3;i<n;i++){d.push(P[bk][i].p-P0[i]);if(E[i])nb++;}const r=ms(d);
 console.log(`   newest 25% pick (older 75%) ${lbl(CF[bk])}: paired ${f(r.m)}±${r.se.toFixed(3)} ¢/round over ${nb} 18a bets`);}
// per quarter for a few fixed configs
for(const C of[{d:1,W:1,mode:'strict',un:'chase'},{d:2,W:2,mode:'strict',un:'chase'},{d:2,W:2,mode:'strict',un:'skip'},{d:1,W:3,mode:'loose',un:'chase'},{d:1,W:2,mode:'book',un:'chase'},{d:2,W:2,mode:'book',un:'chase'}]){const k=CF.findIndex(x=>J(x)===J(C));
 console.log(`   ${lbl(C)} by quarter: `+[0,1,2,3].map(q=>{const[a,b]=Qb(q);const r=ms(P[k].slice(a,b).map((x,j)=>x.p-P0[a+j]));return`${f(r.m,2)}±${r.se.toFixed(2)}`;}).join(' | '));}
// adverse selection: among 18a bets, win% when price later traded ≥2¢ below the 4:00 ask within 2 min vs not
{const g=[[],[]];for(let i=0;i<n;i++){const e=E[i];if(!e)continue;const fa=fillAt(R[i],e.c,e.ask-2,2,'strict');if(fa===undefined)continue;g[fa!=null?1:0].push(e);}
 console.log(`   18a bets where our side later traded ≤ask−3 by 6:00: ${st(g[1])} | not: ${st(g[0])}`);}
// (B) forward of the small run-up family
const T0=Date.UTC(2026,11,8,12);const FW=[];
for(let i=0;i<n;i++){const e=E[i],o=R[i];if(!e||e.t<T0)continue;const da=o.at[120]?e.ask-side(o.at[120],e.c):null;const k=mins(o.t);let mn=null;if(k)for(const x of k){if(x[0]>180||x[1]==null||x[2]==null)continue;const a=e.c?x[2]:100-x[1];if(a>0&&a<100)mn=mn==null?a:Math.min(mn,a);}
 FW.push({...e,da,dr:mn==null?null:e.ask-mn});}
console.log(`\n(B) forward since Dec 8 12:00 UTC: 18a ${st(FW)}; ≤8¢ 2:00→4:00 ${st(FW.filter(b=>b.da!=null&&b.da<=8))}; ≤15¢ from low ${st(FW.filter(b=>b.dr!=null&&b.dr<=15))}; either ${st(FW.filter(b=>(b.da!=null&&b.da<=8)||(b.dr!=null&&b.dr<=15)))}; neither ${st(FW.filter(b=>!((b.da!=null&&b.da<=8)||(b.dr!=null&&b.dr<=15))))}`);
for(const b of FW)console.log(`   ${new Date(b.t).toISOString().slice(5,16)} ${b.c?'YES':'NO '} ${b.ask}¢ ${b.won?'won':'LOST'} rise2→4 ${b.da} fromLow ${b.dr}`);
