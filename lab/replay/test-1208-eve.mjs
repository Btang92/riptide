// Dec 8 evening. Live = 2026-11-18a (4:00 lock, 75–90 rule m=3 + 91–93 favourite add-on, all hours).
// Server's Kalshi history still unavailable → rounds rebuilt from Kalshi's public API (lab/kxrebuild/), minute-close quotes.
// (A) KALSHI LAG into the lock (guide priority: new information Kalshi hasn't priced): our side's read change 2:00→4:00 (pts)
//     minus our side's ask change 2:00→4:00 (¢). Positive = BTC moved our way more than the price followed (price lagging);
//     negative = price ran ahead of the read. Also the morning's lead (ask rise ≤8¢) restricted by lag sign, to see which part carries it.
// (B) PRICE STOP after the lock on per-minute bids 5:00–14:00 (the server's checkpoints stopped at 10:00; minute data reaches 14:00):
//     sell our side at bid−1 (minus taker fee on both legs) the first minute its bid closes ≤ X, checks from S. Menu chosen by
//     expanding walk-forward Q2–Q4 (incl. none). Aimed at both loss types (turned early, and late flips after 10:00).
// (C) Forward of the morning lead (2× when ask rose ≤8¢ 2:00→4:00) on rounds from Dec 8 12:00 UTC.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const KM=JSON.parse(fs.readFileSync('lab/data/kxmin.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),side=(a,c)=>c?a.ya:a.na,n=R.length;
const ms=d=>{const n=d.length,m=d.reduce((s,v)=>s+v,0)/n;return{m,se:Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n),n};};
function rule(pu,a,m=3){if(pu==null||a.ya==null||a.na==null)return null;const c=pu>=.5?1:0,ask=side(a,c);if(ask<75||ask>90)return null;
 if(Math.max(pu,1-pu)*100-ask-feeP(ask)<m)return null;return{c,ask,part:'band'};}
function fav(o,a,pu){if(a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<91||ask>93)return null;if(pu!=null&&(pu>=.5?1:0)!==c)return null;return{c,ask,part:'add'};}
const E=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;const b=rule(a.pu,a)||fav(o,a,a.pu);if(!b)return null;const won=o.up===b.c;
 return{t:o.t,c:b.c,ask:b.ask,part:b.part,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};});
const st=A=>J(stat(A.filter(Boolean)));
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,16)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${st(E)}`);
const Qb=q=>[Math.floor(n*q/4),Math.floor(n*(q+1)/4)],[a1]=Qb(1);
console.log(`18a Q2–Q4 ${st(E.slice(a1))}; newest 25% ${st(E.slice(Qb(3)[0]))}`);
// ---------- (A) lag ----------
const dAsk=R.map((o,i)=>{const e=E[i];if(!e||!o.at[120])return null;return e.ask-side(o.at[120],e.c);});
const dRead=R.map((o,i)=>{const e=E[i];if(!e||!o.at[120])return null;const p4=o.at[240].pu,p2=o.at[120].pu;return(e.c?p4-p2:p2-p4)*100;});
const lag=R.map((_,i)=>dAsk[i]==null?null:dRead[i]-dAsk[i]);
const B=[];for(let i=0;i<n;i++)if(E[i]&&lag[i]!=null)B.push({...E[i],i,lag:lag[i],da:dAsk[i],dr:dRead[i]});
console.log(`\n(A) lag (read Δ − ask Δ, 2:00→4:00) on ${B.length} bets; median ${[...B.map(b=>b.lag)].sort((x,y)=>x-y)[B.length>>1].toFixed(1)}`);
for(const[lo,hi]of[[-1e9,-10],[-10,0],[0,10],[10,1e9]])console.log(`   lag ${lo}..${hi}: ${st(B.filter(b=>b.lag>lo&&b.lag<=hi))}`);
console.log(`   ask rise ≤8 & lag>0 ${st(B.filter(b=>b.da<=8&&b.lag>0))} | ≤8 & lag≤0 ${st(B.filter(b=>b.da<=8&&b.lag<=0))} | >8 & lag>0 ${st(B.filter(b=>b.da>8&&b.lag>0))} | >8 & lag≤0 ${st(B.filter(b=>b.da>8&&b.lag<=0))}`);
console.log(`   read rise by thirds: ${[[-1e9,0],[0,8],[8,1e9]].map(([l,h])=>`${l}..${h} ${st(B.filter(b=>b.dr>l&&b.dr<=h))}`).join(' | ')}`);
// WF Q2–Q4 tercile skip/2× for lag, dRead, and fixed thresholds
const FE={lag,dRead,dAsk};const q95=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length*.95)];
const wf=[];for(const[k,F]of Object.entries(FE))for(const t of[0,2])for(const mode of["skip","2x"]){const X=[];let nch=0;
 for(let q=1;q<4;q++){const[a,b]=Qb(q);const tr=[];for(let i=0;i<a;i++)if(E[i]&&F[i]!=null)tr.push(F[i]);tr.sort((x,y)=>x-y);const lo=tr[Math.floor(tr.length/3)],hi=tr[Math.floor(tr.length*2/3)];
  for(let i=a;i<b;i++){let d=0;if(E[i]&&F[i]!=null&&(t===0?F[i]<lo:F[i]>hi)){nch++;d=mode==="skip"?-E[i].pnl:E[i].pnl;}X.push(d);}}
 wf.push({k,t,mode,r:ms(X),nch});}
wf.sort((a,b)=>b.r.m-a.r.m);for(const w of wf)console.log(`   WF ${w.mode} ${w.t?"high":"low"} ${w.k}: ${f(w.r.m)}±${w.r.se.toFixed(3)} (${(w.r.m/w.r.se).toFixed(1)} SE; ${w.nch} changed)`);
let s2=11;const r2=()=>(s2=(s2*16807)%2147483647)/2147483647;const nw=[];for(let k=0;k<2000;k++){const X=[];for(let i=a1;i<n;i++)X.push(E[i]&&r2()<1/3?E[i].pnl:0);nw.push(ms(X).m);}
console.log("   random-third 2× null Q2–Q4 95th "+f(q95(nw)));
// ---------- (B) price stop ----------
function stopPnl(o,e,X,S,lastS=840){const c=KM[o.t];if(!c)return e.pnl;for(const x of c){if(x[0]<S||x[0]>lastS||x[1]==null||x[2]==null)continue;
  const bid=e.c?x[1]:100-x[2];if(bid<=X&&bid>=2){const sell=bid-1;return sell-e.ask-feeP(e.ask)-feeP(sell);}}return e.pnl;}
const MENU=[null];for(const S of[300,420,600,720])for(const X of[20,30,40,50,60])MENU.push({S,X});
const lbl=m=>m?`bid≤${m.X} from ${m.S/60}:00`:'none';
const P=MENU.map(m=>R.map((o,i)=>E[i]?(m?stopPnl(o,E[i],m.X,m.S):E[i].pnl):null));
console.log(`\n(B) price stop: whole-sample ¢/ct per config (bets ${E.filter(Boolean).length})`);
const all=E.map((e,i)=>i).filter(i=>E[i]);
for(let k=1;k<MENU.length;k++){const d=all.map(i=>P[k][i]-E[i].pnl);const r=ms(d);const nx=d.filter(v=>v!==0).length;
 const q=all.filter(i=>i>=a1).map(i=>P[k][i]-E[i].pnl);console.log(`   ${lbl(MENU[k])}: Δ ${f(r.m,2)}±${r.se.toFixed(2)} ¢/bet (${nx} exits) | Q2–Q4 Δ ${f(ms(q).m,2)}±${ms(q).se.toFixed(2)}`);}
// expanding WF Q2–Q4: pick best config on rounds before each quarter
const X=[];const picks=[];for(let q=1;q<4;q++){const[a,b]=Qb(q);let best=0,bv=-1e9;for(let k=0;k<MENU.length;k++){let s=0;for(let i=0;i<a;i++)if(E[i])s+=P[k][i];if(s>bv){bv=s;best=k;}}
 picks.push(lbl(MENU[best]));for(let i=a;i<b;i++)X.push(E[i]?P[best][i]-E[i].pnl:0);}
const rw=ms(X);console.log(`   WF Q2–Q4 picks ${picks.join(' / ')}: paired ${f(rw.m)}±${rw.se.toFixed(3)} ¢/round (${(rw.m/rw.se).toFixed(1)} SE)`);
// how the late (after 10:00) losers look: share of 18a losses whose bid was still ≥X at 10:00
const L=all.filter(i=>!E[i].won);const bidAt=(o,e,s)=>{const c=KM[o.t];if(!c)return null;let q=null;for(const x of c)if(x[0]<=s&&x[1]!=null&&x[2]!=null)q=x;return q?(e.c?q[1]:100-q[2]):null;};
const lb=L.map(i=>bidAt(R[i],E[i],600)).filter(v=>v!=null);console.log(`   18a losses ${L.length}; bid at 10:00 ≥70: ${lb.filter(v=>v>=70).length}, 40–69: ${lb.filter(v=>v>=40&&v<70).length}, <40: ${lb.filter(v=>v<40).length}`);
const W=all.filter(i=>E[i].won).map(i=>bidAt(R[i],E[i],600)).filter(v=>v!=null);console.log(`   18a wins ${W.length}; bid at 10:00 <40: ${W.filter(v=>v<40).length}, 40–69: ${W.filter(v=>v>=40&&v<70).length}`);
// ---------- (C) forward of morning lead ----------
const T0=Date.UTC(2026,11,8,12);const F=B.filter(b=>b.t>=T0);
console.log(`\n(C) forward since Dec 8 12:00 UTC: 18a ${st(E.filter(e=>e&&e.t>=T0))}; rise ≤8 ${st(F.filter(b=>b.da<=8))}; >8 ${st(F.filter(b=>b.da>8))}`);
// (D) fixed combined lead (no fitting): 2× when ask rose ≤8¢ AND lag>0 (price followed less than the read); halves and newest 25%.
{const g=b=>b.da<=8&&b.lag>0;const half=Math.floor(n/2),q3=Qb(3)[0];
 for(const[nm,a,b]of[['first half',0,half],['second half',half,n],['newest 25%',q3,n],['Q2–Q4',a1,n]]){const Xd=[];let ch=0;for(let i=a;i<b;i++){const e=E[i];let d=0;if(e&&lag[i]!=null&&dAsk[i]<=8&&lag[i]>0){d=e.pnl;ch++;}Xd.push(d);}const r=ms(Xd);
  console.log(`(D) 2× ask≤8&lag>0 ${nm}: ${f(r.m)}±${r.se.toFixed(3)} ¢/round (${ch} changed); group ${st(B.filter(x=>x.i>=a&&x.i<b&&g(x)))} rest ${st(B.filter(x=>x.i>=a&&x.i<b&&!g(x)))}`);}}
