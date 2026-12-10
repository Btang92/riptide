// Dec 10 morning. Live = 2026-11-18a (4:00 lock, 75–90¢ band with read ≥ ask+fee+3, + 91–93¢ read-agreeing favourite add-on, all hours).
// Server's Kalshi history still unavailable → rounds rebuilt from Kalshi's public API (lab/kxrebuild/dlpar2 + tokhist), minute-close quotes.
// (A) PREVIOUS ROUNDS' RESULTS (backlog item, untested): at the 4:00 lock, did the previous round settle on our side? last 2 / last 4
//     rounds on our side? was the previous round an upset (its 10:00 favourite lost)? Changes which rounds get bet (skip / 2×).
// (B) ROUND-NUMBER LEVELS: is there a $250/$500/$1000 multiple between spot and strike at 4:00 (a level price must cross to flip
//     the round), and how close the strike sits to a round number. Changes which rounds get bet (skip / 2×).
// Method: for each feature, at each of Q2, Q3, Q4 pick (group, action) with the best total on all earlier rounds and score it on that
//     quarter, paired per round vs 18a; random-third 2× / skip nulls. Fixed-rule halves for reference.
// (C) Forward of the 'small run-up into lock' family on rounds from Dec 8 12:00 UTC.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const M=JSON.parse(fs.readFileSync('lab/data/candles.json'));const KM=JSON.parse(fs.readFileSync('lab/data/kxmin.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),side=(a,c)=>c?a.ya:a.na,n=R.length;
const ms=d=>{const n=d.length,m=d.reduce((s,v)=>s+v,0)/n;return{m,se:Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n),n};};
const st=A=>J(stat(A.filter(Boolean)));
const Qb=q=>[Math.floor(n*q/4),Math.floor(n*(q+1)/4)],[a1]=Qb(1),q3=Qb(3)[0];
function bet(o,C){const a=o.at[240];if(!a||!a.f||a.ya==null||a.na==null)return null;const pu=a.pu;
 {const c=pu>=.5?1:0,ask=side(a,c);if(ask>=C.lo&&ask<=C.hi&&Math.max(pu,1-pu)*100-ask-feeP(ask)>=C.m)return{c,ask,part:'band'};}
 if(C.alo){const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask>=C.alo&&ask<=C.ahi&&(pu>=.5?1:0)===c&&!(ask>=C.lo&&ask<=C.hi))return{c,ask,part:'add'};}
 return null;}
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,part:b.part,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const LIVE={lo:75,hi:90,m:3,alo:91,ahi:93};
const E=R.map(o=>mk(o,bet(o,LIVE)));
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,16)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}`);
console.log(`18a all ${st(E)} | Q2–Q4 ${st(E.slice(a1))} | newest 25% ${st(E.slice(q3))}`);
for(let q=0;q<4;q++){const[a,b]=Qb(q);console.log(`   Q${q+1} ${new Date(R[a].t).toISOString().slice(5,10)}: ${st(E.slice(a,b))}`);}
// ---------- features ----------
const byT=new Map(R.map(o=>[o.t,o]));const P15=900000;
const fav10=o=>{const a=o.at[600]||o.at[480];if(!a||a.ya==null||a.na==null)return null;return a.ya>=a.na?1:0;};
const F={};const add=(k,i,v)=>{(F[k]??=new Array(n).fill(null))[i]=v;};
for(let i=0;i<n;i++){const e=E[i];if(!e)continue;const o=R[i];
 const p1=byT.get(o.t-P15),p2=byT.get(o.t-2*P15),p3=byT.get(o.t-3*P15),p4=byT.get(o.t-4*P15);
 if(p1){add('prevSame',i,+(p1.up===e.c));const fv=fav10(p1);if(fv!=null)add('prevUpset',i,+(fv!==p1.up));}
 if(p1&&p2)add('prev2Same',i,+(p1.up===e.c&&p2.up===e.c));
 if(p1&&p2&&p3&&p4)add('last4Same',i,[p1,p2,p3,p4].filter(p=>p.up===e.c).length);
 if(p1&&p2)add('prev2Mixed',i,+(p1.up!==p2.up));
 // round numbers at 4:00
 const cm=M[o.t+240000-60000];if(!cm)continue;const spot=cm[4],k=o.strike;const lo=Math.min(spot,k),hi=Math.max(spot,k);
 const between=s=>Math.floor(hi/s)*s>lo; // a multiple of s strictly inside (lo,hi]
 const ourSide=(e.c?spot>k:spot<k);if(!ourSide)continue; // spot on the losing side: skip feature
 add('btw250',i,+between(250));add('btw500',i,+between(500));add('btw1000',i,+between(1000));
 const dk=s=>{const r=k/s;return Math.abs(r-Math.round(r))*s;};add('strikeNear500',i,dk(500));
 // nearest $250 multiple on the adverse side of spot (toward the strike), as a share of spot–strike distance
 const adv=e.c?Math.floor(spot/250)*250:Math.ceil(spot/250)*250;add('adv250Share',i,Math.abs(spot-adv)/Math.max(1,hi-lo));}
// ---------- per-feature buckets ----------
console.log('\n(A/B) 18a bets by feature (whole sample; first half / second half)');
const half=n>>1;
for(const[k,v]of Object.entries(F)){const vals=[...new Set(v.filter(x=>x!=null))];const bins=vals.length<=5?vals.sort((a,b)=>a-b).map(x=>[x,x]):(()=>{const s=v.filter(x=>x!=null).sort((a,b)=>a-b);const t1=s[Math.floor(s.length/3)],t2=s[Math.floor(s.length*2/3)];return[[-Infinity,t1],[t1,t2],[t2,Infinity]];})();
 const lines=bins.map(([a,b])=>{const g=i=>E[i]&&v[i]!=null&&(a===b?v[i]===a:v[i]>a&&v[i]<=b);const all=E.filter((e,i)=>g(i)),h1=E.filter((e,i)=>i<half&&g(i)),h2=E.filter((e,i)=>i>=half&&g(i));const s=stat(all),s1=stat(h1),s2=stat(h2);
  return`${a===b?a:(isFinite(a)?a.toFixed(2):'')+'..'+(isFinite(b)?b.toFixed(2):'')}: n${s.n} ${s.c}¢±${s.se} win${s.win}% (${s1.c}/${s2.c})`;});
 console.log(`   ${k.padEnd(14)} ${lines.join(' | ')}`);}
// ---------- walk-forward selection ----------
const q95=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length*.95)];
const groups=(v,a)=>{const tr=[];for(let i=0;i<a;i++)if(E[i]&&v[i]!=null)tr.push(v[i]);const vals=[...new Set(tr)];if(vals.length<=5)return vals.map(x=>({nm:`=${x}`,g:y=>y===x}));
 tr.sort((x,y)=>x-y);const t1=tr[Math.floor(tr.length/3)],t2=tr[Math.floor(tr.length*2/3)];return[{nm:'low3',g:y=>y<=t1},{nm:'high3',g:y=>y>t2}];};
console.log('\n   walk-forward Q2–Q4 (pick group+action on older rounds; paired vs 18a, ¢/round)');
const WF=[];
for(const[k,v]of Object.entries(F)){const X=[];let nch=0;const pk=[];
 for(let q=1;q<4;q++){const[a,b]=Qb(q);let best=null;
  for(const G of groups(v,a))for(const act of['skip','2x']){let s=0;for(let i=0;i<a;i++)if(E[i]&&v[i]!=null&&G.g(v[i]))s+=act==='skip'?-E[i].pnl:E[i].pnl;if(!best||s>best.s)best={s,G,act};}
  pk.push(`${best.act} ${best.G.nm}`);for(let i=a;i<b;i++){let d=0;if(E[i]&&v[i]!=null&&best.G.g(v[i])){d=best.act==='skip'?-E[i].pnl:E[i].pnl;nch++;}X.push(d);}}
 const r=ms(X);WF.push({k,r,nch,pk});}
WF.sort((a,b)=>b.r.m-a.r.m);for(const w of WF)console.log(`   ${w.k.padEnd(14)} ${f(w.r.m)}±${w.r.se.toFixed(3)} (${(w.r.m/w.r.se).toFixed(1)} SE; ${w.nch} changed; picks ${w.pk.join(' / ')})`);
let s2=11;const r2=()=>(s2=(s2*16807)%2147483647)/2147483647;const nw=[],ns=[];for(let k=0;k<2000;k++){const X=[],Y=[];for(let i=a1;i<n;i++){const h=E[i]&&r2()<1/3;X.push(h?E[i].pnl:0);Y.push(h?-E[i].pnl:0);}nw.push(ms(X).m);ns.push(ms(Y).m);}
console.log(`   random-third null Q2–Q4 95th: 2× ${f(q95(nw))}, skip ${f(q95(ns))}`);
// newest 25% with selection on older 75%
for(const w of WF.slice(0,3)){const v=F[w.k];let best=null;for(const G of groups(v,q3))for(const act of['skip','2x']){let s=0;for(let i=0;i<q3;i++)if(E[i]&&v[i]!=null&&G.g(v[i]))s+=act==='skip'?-E[i].pnl:E[i].pnl;if(!best||s>best.s)best={s,G,act};}
 const X=[];let ch=0;for(let i=q3;i<n;i++){let d=0;if(E[i]&&v[i]!=null&&best.G.g(v[i])){d=best.act==='skip'?-E[i].pnl:E[i].pnl;ch++;}X.push(d);}const r=ms(X);
 console.log(`   newest 25% ${w.k} (${best.act} ${best.G.nm} from older 75%): ${f(r.m)}±${r.se.toFixed(3)} (${ch} changed)`);}
// ---------- (C) forward of the small run-up family ----------
const askMin=(o,c,s1=180)=>{const k=KM[o.t];if(!k)return null;let m=null;for(const x of k){if(x[0]>s1||x[1]==null||x[2]==null)continue;const a=c?x[2]:100-x[1];if(a>0&&a<100)m=m==null?a:Math.min(m,a);}return m;};
const T0=Date.UTC(2026,11,8,12);const FW=[];for(let i=0;i<n;i++){const e=E[i],o=R[i];if(!e||e.t<T0||!o.at[120])continue;const da=e.ask-side(o.at[120],e.c);const mn=askMin(o,e.c);FW.push({...e,da,dr:mn==null?null:e.ask-mn});}
console.log(`\n(C) forward since Dec 8 12:00 UTC: 18a ${st(E.filter(e=>e&&e.t>=T0))}; ≤8¢ 2:00→4:00 ${st(FW.filter(b=>b.da<=8))}; ≤15¢ from low ${st(FW.filter(b=>b.dr!=null&&b.dr<=15))}; neither ${st(FW.filter(b=>b.da>8&&!(b.dr!=null&&b.dr<=15)))}`);
