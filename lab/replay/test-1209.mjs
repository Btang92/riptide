// Dec 9 morning. Live = 2026-11-18a (4:00 lock, 75–90¢ band with read ≥ ask+fee+3, + 91–93¢ read-agreeing favourite add-on, all hours).
// Server's Kalshi history still unavailable → rounds rebuilt from Kalshi's public API (lab/kxrebuild/), minute-close quotes.
// (A) BET-RULE RE-FIT on the full rebuilt history (~6,500 rounds; the band/margin/add-on were last fitted Nov 11–19 on ~3–4k
//     server rounds). Grid: band lo 70/72/75/78/80 × hi 86/88/90/92 × margin 0–6 × add-on none/91–93/91–94/91–95/90–93.
//     Expanding walk-forward: at each of Q2, Q3, Q4 pick the config with the best total ¢ on all earlier rounds, score it on that
//     quarter, paired per round vs 18a. Also the newest 25% alone. Changes price paid and which rounds get bet.
// (B) IN-ROUND FAVOURITE SWITCH (new): our side's ask at the minute closes 0:00–3:00 (Kalshi minute data). Was our side ever the
//     underdog (ask < 50) or far cheaper (min ask ≤ 4:00 ask − 25) before the lock? Skip / 2× by fixed rules and by tercile of
//     min-ask (cuts from older bets), WF Q2–Q4; random-third null.
// (C) Forward of the Dec 8 price-path lead (2× when our ask rose ≤8¢ 2:00→4:00, and with lag>0) on rounds from Dec 8 12:00 UTC.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const KM=JSON.parse(fs.readFileSync('lab/data/kxmin.json'));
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
// ---------- (A) grid ----------
const G=[];for(const lo of[70,72,75,78,80])for(const hi of[86,88,90,92])for(const m of[0,1,2,3,4,5,6])
 for(const ad of[null,[91,93],[91,94],[91,95],[90,93]]){if(ad&&ad[0]<=hi)continue;G.push({lo,hi,m,alo:ad?ad[0]:0,ahi:ad?ad[1]:0});}
const lbl=C=>`${C.lo}–${C.hi} m${C.m}${C.alo?` +${C.alo}–${C.ahi}`:''}`;
const P=G.map(C=>R.map(o=>{const e=mk(o,bet(o,C));return e?e.pnl:0;}));const P0=E.map(e=>e?e.pnl:0);
const pre=P.map(p=>{const c=[0];for(const v of p)c.push(c.at(-1)+v);return c;});
console.log(`\n(A) grid ${G.length} configs`);
const X=[];const picks=[];for(let q=1;q<4;q++){const[a,b]=Qb(q);let bk=0;for(let k=1;k<G.length;k++)if(pre[k][a]>pre[bk][a])bk=k;picks.push(lbl(G[bk]));
 for(let i=a;i<b;i++)X.push(P[bk][i]-P0[i]);}
const rw=ms(X);console.log(`   WF Q2–Q4 picks ${picks.join(' / ')}: paired vs 18a ${f(rw.m)}±${rw.se.toFixed(3)} ¢/round (${(rw.m/rw.se).toFixed(1)} SE)`);
// newest 25%: pick on older 75%
{let bk=0;for(let k=1;k<G.length;k++)if(pre[k][q3]>pre[bk][q3])bk=k;const d=[];for(let i=q3;i<n;i++)d.push(P[bk][i]-P0[i]);const r=ms(d);
 const eb=R.slice(q3).map(o=>mk(o,bet(o,G[bk])));console.log(`   newest 25% pick (older 75%) ${lbl(G[bk])}: ${st(eb)} vs 18a ${st(E.slice(q3))}; paired ${f(r.m)}±${r.se.toFixed(3)} ¢/round`);}
// whole-sample top 12 and neighbourhood of live
const tot=G.map((C,k)=>({C,k,s:pre[k][n],q:pre[k][n]-pre[k][a1]})).sort((x,y)=>y.s-x.s);
console.log('   top 12 whole sample (¢ total per 1-contract stake; paired vs 18a):');
for(const t of tot.slice(0,12)){const d=P[t.k].map((v,i)=>v-P0[i]);const r=ms(d);const eb=R.map(o=>mk(o,bet(o,t.C)));
 console.log(`     ${lbl(t.C).padEnd(22)} total ${t.s.toFixed(0).padStart(5)} | ${st(eb)} | paired ${f(r.m)}±${r.se.toFixed(3)} (${(r.m/r.se).toFixed(1)} SE)`);}
const live=G.findIndex(C=>C.lo===75&&C.hi===90&&C.m===3&&C.alo===91&&C.ahi===93);console.log(`   18a rank ${tot.findIndex(t=>t.k===live)+1} of ${G.length}, total ${pre[live][n].toFixed(0)}`);
// one-axis slices around live
for(const[nm,fl]of[['margin',C=>C.lo===75&&C.hi===90&&C.alo===91&&C.ahi===93],['lo',C=>C.hi===90&&C.m===3&&C.alo===91&&C.ahi===93],['hi',C=>C.lo===75&&C.m===3&&(C.hi<91?C.alo===91&&C.ahi===93:C.alo===0)],['add-on',C=>C.lo===75&&C.hi===90&&C.m===3]]){
 console.log(`   vary ${nm}: `+G.map((C,k)=>({C,k})).filter(x=>fl(x.C)).map(x=>{const h1=pre[x.k][Math.floor(n/2)],h2=pre[x.k][n]-h1;return`${lbl(x.C)} ${pre[x.k][n].toFixed(0)} (${h1.toFixed(0)}/${h2.toFixed(0)})`;}).join(' | '));}
// ---------- (B) in-round favourite switch ----------
const askMin=(o,c,s1=180)=>{const k=KM[o.t];if(!k)return null;let m=null;for(const x of k){if(x[0]>s1||x[1]==null||x[2]==null)continue;const a=c?x[2]:100-x[1];if(a>0&&a<100)m=m==null?a:Math.min(m,a);}return m;};
const MN=R.map((o,i)=>E[i]?askMin(o,E[i].c):null);const DR=R.map((o,i)=>MN[i]==null?null:E[i].ask-MN[i]);
const B=[];for(let i=0;i<n;i++)if(E[i]&&MN[i]!=null)B.push({...E[i],i,mn:MN[i],dr:DR[i]});
console.log(`\n(B) in-round min ask 0:00–3:00 on ${B.length} bets`);
for(const[lo,hi]of[[0,40],[40,50],[50,60],[60,70],[70,101]])console.log(`   min ask ${lo}–${hi}: ${st(B.filter(b=>b.mn>=lo&&b.mn<hi))}`);
for(const[lo,hi]of[[-100,5],[5,15],[15,25],[25,100]])console.log(`   4:00 ask − min ${lo}..${hi}: ${st(B.filter(b=>b.dr>lo&&b.dr<=hi))}`);
for(const[nm,a,b]of[['first half',0,n>>1],['second half',n>>1,n]])console.log(`   ${nm}: underdog before (min<50) ${st(B.filter(x=>x.i>=a&&x.i<b&&x.mn<50))} | never ${st(B.filter(x=>x.i>=a&&x.i<b&&x.mn>=50))}`);
const FE={mn:MN,dr:DR};const q95=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length*.95)];const wf=[];
for(const[k,F]of Object.entries(FE))for(const t of[0,2])for(const mode of["skip","2x"]){const Xs=[];let nch=0;
 for(let q=1;q<4;q++){const[a,b]=Qb(q);const tr=[];for(let i=0;i<a;i++)if(E[i]&&F[i]!=null)tr.push(F[i]);tr.sort((x,y)=>x-y);const lo=tr[Math.floor(tr.length/3)],hi=tr[Math.floor(tr.length*2/3)];
  for(let i=a;i<b;i++){let d=0;if(E[i]&&F[i]!=null&&(t===0?F[i]<lo:F[i]>hi)){nch++;d=mode==="skip"?-E[i].pnl:E[i].pnl;}Xs.push(d);}}
 wf.push({k,t,mode,r:ms(Xs),nch});}
for(const[nm,g]of[['skip min<50',b=>b.mn<50],['skip rise>25',b=>b.dr>25]]){const Xs=[];let nch=0;for(let i=a1;i<n;i++){let d=0;if(E[i]&&MN[i]!=null&&g({mn:MN[i],dr:DR[i]})){d=-E[i].pnl;nch++;}Xs.push(d);}wf.push({k:nm,t:-1,mode:'fixed',r:ms(Xs),nch});}
wf.sort((a,b)=>b.r.m-a.r.m);for(const w of wf)console.log(`   WF ${w.mode} ${w.t<0?'':w.t?"high":"low"} ${w.k}: ${f(w.r.m)}±${w.r.se.toFixed(3)} (${(w.r.m/w.r.se).toFixed(1)} SE; ${w.nch} changed)`);
let s2=11;const r2=()=>(s2=(s2*16807)%2147483647)/2147483647;const nw=[];for(let k=0;k<2000;k++){const Xs=[];for(let i=a1;i<n;i++)Xs.push(E[i]&&r2()<1/3?E[i].pnl:0);nw.push(ms(Xs).m);}
console.log("   random-third 2× null Q2–Q4 95th "+f(q95(nw)));
// ---------- (C) forward of Dec 8 lead ----------
const T0=Date.UTC(2026,11,8,12);const FW=[];for(let i=0;i<n;i++){const e=E[i],o=R[i];if(!e||e.t<T0||!o.at[120])continue;const da=e.ask-side(o.at[120],e.c),dr=(e.c?o.at[240].pu-o.at[120].pu:o.at[120].pu-o.at[240].pu)*100;FW.push({...e,da,lag:dr-da});}
console.log(`\n(C) forward since Dec 8 12:00 UTC: 18a ${st(E.filter(e=>e&&e.t>=T0))}; rise ≤8 ${st(FW.filter(b=>b.da<=8))} (with lag>0 ${st(FW.filter(b=>b.da<=8&&b.lag>0))}); rise >8 ${st(FW.filter(b=>b.da>8))}`);
// (D) fixed version of the B lead (same family as Dec 8's ≤8¢ rise): 2× when 4:00 ask − lowest ask 0:00–3:00 ≤ 15¢; halves, newest 25%, overlap with ≤8¢ rule.
{const half=n>>1;for(const[nm,a,b]of[['first half',0,half],['second half',half,n],['Q2–Q4',a1,n],['newest 25%',q3,n]]){const Xd=[];let ch=0;for(let i=a;i<b;i++){let d=0;if(E[i]&&DR[i]!=null&&DR[i]<=15){d=E[i].pnl;ch++;}Xd.push(d);}const r=ms(Xd);
 console.log(`(D) 2× rise-from-low ≤15 ${nm}: ${f(r.m)}±${r.se.toFixed(3)} ¢/round (${ch} changed); group ${st(B.filter(x=>x.i>=a&&x.i<b&&x.dr<=15))} rest ${st(B.filter(x=>x.i>=a&&x.i<b&&x.dr>15))}`);}
 let both=0,onlyA=0,onlyB=0;for(const b of B){const o=R[b.i];if(!o.at[120])continue;const da=b.ask-side(o.at[120],b.c);const x=da<=8,y=b.dr<=15;if(x&&y)both++;else if(x)onlyA++;else if(y)onlyB++;}console.log(`   overlap with ≤8¢ 2:00→4:00 rule: both ${both}, only ≤8 ${onlyA}, only rise-from-low ${onlyB}`);}
