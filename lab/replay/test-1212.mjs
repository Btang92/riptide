// Dec 12 morning. Live = 2026-12-11b (BTC side = 2026-11-18a: 4:00 lock, 75–90¢ band with read ≥ ask+fee+3, + 91–93¢ read-agreeing
// favourite add-on, all hours). Rounds rebuilt from Kalshi's public API (lab/kxrebuild/dlpar2 + tokhist + tofull).
// (A) JUMP RECENCY at the 4:00 lock (which rounds get bet): minutes since the last "jump" minute (|1-min log return| ≥ 4× the
//     trailing 6-hour typical 1-min move) before the lock, and the number of jump minutes in the last 6 h. Idea: right after a jump,
//     σ60 is inflated (read too timid) or the market is still repricing; long after, σ60 may understate the jump risk the next 11 min.
//     Terciles, halves, fixed natural rules (skip / 2×) and walk-forward Q2–Q4 picking on older rounds; random-skip / random-2× nulls.
// (B) LONG-MEMORY VOLATILITY in the read (GARCH-style mean reversion of vol over the 11 minutes left): read at 4:00 with
//     σ² = w·σ60² + (1−w)·σ24h², w = 1 (live), .75, .5, .25, 0; same 18a rule on the new read; paired ¢/round vs live;
//     walk-forward picks w on older quarters.
// (C) Forward of open leads: imb3<0 skip (from Dec 11 12:00 UTC), $500 level (from Dec 10 12:00 UTC), small run-up (from Dec 8 12:00 UTC).
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';import {pUp} from './lib.mjs';
const M=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),side=(a,c)=>c?a.ya:a.na,n=R.length;
const ms=d=>{const n=d.length,m=d.reduce((s,v)=>s+v,0)/n;return{m,se:Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n),n};};
const st=A=>J(stat(A.filter(Boolean)));
const Qb=q=>[Math.floor(n*q/4),Math.floor(n*(q+1)/4)],[a1]=Qb(1),q3=Qb(3)[0],half=n>>1;
function betP(a,pu,C){if(!a||a.ya==null||a.na==null)return null;
 {const c=pu>=.5?1:0,ask=side(a,c);if(ask>=C.lo&&ask<=C.hi&&Math.max(pu,1-pu)*100-ask-feeP(ask)>=C.m)return{c,ask,part:'band'};}
 if(C.alo){const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask>=C.alo&&ask<=C.ahi&&(pu>=.5?1:0)===c&&!(ask>=C.lo&&ask<=C.hi))return{c,ask,part:'add'};}
 return null;}
const LIVE={lo:75,hi:90,m:3,alo:91,ahi:93};
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,part:b.part,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const E=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;return mk(o,betP(a,a.pu,LIVE));});
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,16)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}`);
console.log(`18a all ${st(E)} | Q2–Q4 ${st(E.slice(a1))} | newest 25% ${st(E.slice(q3))}`);
for(let q=0;q<4;q++){const[a,b]=Qb(q);console.log(`   Q${q+1} ${new Date(R[a].t).toISOString().slice(5,10)}: ${st(E.slice(a,b))}`);}
console.log(`   parts: band ${st(E.filter(e=>e&&e.part==='band'))} | add-on ${st(E.filter(e=>e&&e.part==='add'))}`);
const ret=t=>{const x=M[t],y=M[t-60000];return x&&y?Math.log(x[4]/y[4]):null;};
// ---------- (A) jump recency ----------
const F=[];
for(let i=0;i<n;i++){const e=E[i];if(!e)continue;const t=R[i].t,L=t+180000;// lock candle start (3:00–4:00)
 const rs=[];for(let j=0;j<360;j++){const r=ret(L-j*60000);rs.push(r);}const ab=rs.filter(x=>x!=null).map(Math.abs).sort((a,b)=>a-b);if(ab.length<300)continue;
 const med=ab[ab.length>>1];const thr=4*med/0.6745;// 4× robust 1-min σ (median |return| / 0.6745)
 let since=null,cnt=0;for(let j=0;j<360;j++){const r=rs[j];if(r!=null&&Math.abs(r)>=thr){cnt++;if(since==null)since=j;}}
 F[i]={since:since==null?400:since,cnt};}
const B=E.map((e,i)=>e&&F[i]?{...e,...F[i],i}:null).filter(Boolean);
console.log(`\n(A) JUMP RECENCY — 18a bets with features: ${B.length}; jump-free last 6h: ${B.filter(b=>b.cnt===0).length}`);
const S2=g=>{const h=g.filter(e=>e.i<half),h2=g.filter(e=>e.i>=half);const s=stat(g);return`n${s.n} ${s.c}¢±${s.se} win${s.win}% ask${s.ask} (${stat(h).c}/${stat(h2).c})`;};
const terc=k=>{const v=B.map(b=>b[k]).sort((a,b)=>a-b);return[v[Math.floor(v.length/3)],v[Math.floor(v.length*2/3)]];};
for(const k of['since','cnt']){const[c1,c2]=terc(k);console.log(`   ${k} tercile cuts ${c1}/${c2}: low ${S2(B.filter(b=>b[k]<=c1))} | mid ${S2(B.filter(b=>b[k]>c1&&b[k]<=c2))} | high ${S2(B.filter(b=>b[k]>c2))}`);}
for(const[nm,fn]of[['jump in last 15 min',b=>b.since<15],['jump 15–60 min ago',b=>b.since>=15&&b.since<60],['jump 1–6 h ago',b=>b.since>=60&&b.since<360],['no jump in 6 h',b=>b.cnt===0]])console.log(`   ${nm.padEnd(22)} ${S2(B.filter(fn))}`);
// causal terciles for rules: cut points from older rounds only (expanding), applied at each quarter
const grp=(k,lo,hi)=>i=>F[i]&&F[i][k]>lo&&F[i][k]<=hi;
const rule=(sel,act)=>(a,b)=>{const X=[];let ch=0;for(let i=a;i<b;i++){const e=E[i];let d=0;if(e&&F[i]){const hit=sel(i);if(act==='skip'&&hit){d=-e.pnl;ch++;}if(act==='2x'&&hit){d=e.pnl;ch++;}}X.push(d);}return{r:ms(X),ch};};
console.log('   fixed natural rules (¢/round vs 18a): whole | 1st half | 2nd half | Q2–Q4 | newest 25%');
const FR=[['skip jump <15 min',i=>F[i].since<15,'skip'],['skip jump <60 min',i=>F[i].since<60,'skip'],['skip no-jump-6h',i=>F[i].cnt===0,'skip'],['2× no-jump-6h',i=>F[i].cnt===0,'2x'],['2× jump <60 min',i=>F[i].since<60,'2x']];
for(const[nm,sel,act]of FR){const g=(a,b)=>{const x=rule(sel,act)(a,b);return`${f(x.r.m)}±${x.r.se.toFixed(3)} (${x.ch})`;};console.log(`   ${nm.padEnd(20)} ${g(0,n)} | ${g(0,half)} | ${g(half,n)} | ${g(a1,n)} | ${g(q3,n)}`);}
console.log('   walk-forward Q2–Q4 (tercile cuts and action chosen on older rounds: skip or 2× one tercile, or nothing):');
for(const k of['since','cnt']){const X=[];const pk=[];let ch=0;
 for(let q=1;q<4;q++){const[a,b]=Qb(q);const old=B.filter(x=>x.i<a).map(x=>x[k]).sort((p,r)=>p-r);const c1=old[Math.floor(old.length/3)],c2=old[Math.floor(old.length*2/3)];
  const T=[[-1e9,c1],[c1,c2],[c2,1e9]];let best={m:0,act:'none'};
  for(const[lo,hi]of T)for(const act of['skip','2x']){const m=rule(grp(k,lo,hi),act)(0,a).r.m;if(m>best.m)best={m,act,lo,hi};}
  pk.push(best.act==='none'?'none':`${best.act}(${best.lo>-1e8?best.lo:'−'}..${best.hi<1e8?best.hi:'+'})`);
  if(best.act!=='none'){const x=rule(grp(k,best.lo,best.hi),best.act)(a,b);ch+=x.ch;for(let i=a;i<b;i++){const e=E[i];let d=0;if(e&&F[i]&&grp(k,best.lo,best.hi)(i))d=best.act==='skip'?-e.pnl:e.pnl;X.push(d);}}else for(let i=a;i<b;i++)X.push(0);}
 const r=ms(X);console.log(`   ${k.padEnd(5)} ${f(r.m)}±${r.se.toFixed(3)} (${(r.m/r.se).toFixed(1)} SE; ${ch} changed; picks ${pk.join(' / ')})`);}
console.log(`   test bets Q2–Q4: ${E.slice(a1).filter(Boolean).length}`);
let s2=17;const r2=()=>(s2=(s2*16807)%2147483647)/2147483647;const q95=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length*.95)];
{const fr=1/3;const ns=[],nw=[];for(let z=0;z<2000;z++){const X=[],Y=[];for(let i=a1;i<n;i++){const e=E[i];if(!e||!F[i]){X.push(0);Y.push(0);continue;}const h=r2()<fr;Y.push(h?-e.pnl:0);X.push(h?e.pnl:0);}ns.push(ms(Y).m);nw.push(ms(X).m);}
 console.log(`   random null Q2–Q4 (a random third of bets): skip 95th ${f(q95(ns))}, 2× 95th ${f(q95(nw))}`);}
// ---------- (B) long-memory vol in the read ----------
const sgW=(L,k)=>{let v=0,c=0;for(let j=0;j<k;j++){const r=ret(L-j*60000);if(r!=null){v+=r*r;c++;}}return c>k*.6?Math.sqrt(v/c/60):null;};
const W=[1,.75,.5,.25,0];const EB={};for(const w of W)EB[w]=[];
for(let i=0;i<n;i++){const o=R[i],a=o.at[240];if(!a||!a.f){for(const w of W)EB[w].push(null);continue;}const L=o.t+180000,cm=M[L];
 const s60=sgW(L,60),s24=sgW(L,1440);
 for(const w of W){if(w===1||!cm||!s60||!s24){EB[w].push(E[i]);continue;}const sg=Math.sqrt(w*s60*s60+(1-w)*s24*s24);const pu=pUp(cm[4],o.strike,660,sg);EB[w].push(mk(o,betP(a,pu,LIVE)));}}
console.log('\n(B) LONG-MEMORY VOL READ (σ² = w·σ60² + (1−w)·σ24h²): bets | paired ¢/round vs live: whole | halves | Q2–Q4 | newest 25%');
const pr=(X,a,b)=>{const d=[];for(let i=a;i<b;i++)d.push((X[i]?.pnl||0)-(E[i]?.pnl||0));return ms(d);};
for(const w of W){const X=EB[w];const g=(a,b)=>{const r=pr(X,a,b);return`${f(r.m)}±${r.se.toFixed(3)}`;};
 console.log(`   w=${w.toFixed(2)} ${st(X)} | ${g(0,n)} | ${g(0,half)} / ${g(half,n)} | ${g(a1,n)} | ${g(q3,n)}`);}
{const d=[];const pk=[];for(let q=1;q<4;q++){const[a,b]=Qb(q);let bw=1,bm=0;for(const w of W){const m=pr(EB[w],0,a).m;if(m>bm){bm=m;bw=w;}}pk.push(bw);for(let i=a;i<b;i++)d.push((EB[bw][i]?.pnl||0)-(E[i]?.pnl||0));}
 const r=ms(d);console.log(`   walk-forward Q2–Q4: ${f(r.m)}±${r.se.toFixed(3)} (${(r.m/r.se).toFixed(1)} SE; picks w ${pk.join('/')}); WF bets ${pk.map((w,q)=>{const[a,b]=Qb(q+1);return EB[w].slice(a,b).filter(Boolean).length;}).reduce((s,x)=>s+x,0)}`);}
// calibration of the read: log-loss at 4:00 on all rounds with the favourite side, live vs w=.5
{const ll=[0,0,0];let k=0;for(let i=0;i<n;i++){const o=R[i],a=o.at[240];if(!a||!a.f)continue;const L=o.t+180000,cm=M[L],s60=sgW(L,60),s24=sgW(L,1440);if(!cm||!s60||!s24)continue;
  const ps=[a.pu,pUp(cm[4],o.strike,660,Math.sqrt(.5*s60*s60+.5*s24*s24)),pUp(cm[4],o.strike,660,s24)];k++;ps.forEach((p,j)=>{p=Math.min(.999,Math.max(.001,p));ll[j]+=-(o.up?Math.log(p):Math.log(1-p));});}
 console.log(`   read log-loss at 4:00 (${k} rounds): live ${(ll[0]/k).toFixed(4)} | w=.5 ${(ll[1]/k).toFixed(4)} | w=0 ${(ll[2]/k).toFixed(4)}`);}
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
