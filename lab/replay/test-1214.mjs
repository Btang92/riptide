// Dec 14 morning. Live = 2026-12-11b (BTC side = 2026-11-18a: 4:00 lock, 75–90¢ band with read ≥ ask+fee+3, + 91–93¢ read-agreeing
// favourite add-on, all hours). BTC rounds rebuilt from Kalshi's public API (lab/kxrebuild/dlpar2 + tokhist + tofull) + Coinbase candles.
// (A) LOGIT-SPACE EDGE GATE (which rounds / price band): the live gate asks for a flat 3¢ (read − ask − fee). A flat ¢ margin is a
//     small odds edge at 75¢ and a big one at 90¢. Here the gate is logit(read) − logit(ask + fee) ≥ k (k grid), on bands 70–92 / 75–90,
//     add-on kept. Also a "loss-ratio" form: (1 − read) ≤ r·(1 − (ask+fee)/100). Expanding walk-forward Q2–Q4 picks the config on older
//     rounds only; paired ¢/round vs 18a; newest 25% picked on older 75%.
// (B) READ SHRUNK TOWARD KALSHI before the gate: p = w·read + (1−w)·mid (mid = (ya + 100 − na)/2), gate p − ask − fee ≥ m (w, m grid).
//     Same walk-forward. (The Oct 23 shootout only compared log-loss; this is the bet rule.)
// (C) Forward of open leads (imb3<0 from Dec 11 12:00 UTC, small run-up from Dec 8 12:00 UTC, $500 level from Dec 10 12:00 UTC).
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),side=(a,c)=>c?a.ya:a.na,n=R.length;
const ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/n;return{m,se:n>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n):0,n};};
const st=A=>J(stat(A.filter(Boolean)));
const Qb=q=>[Math.floor(n*q/4),Math.floor(n*(q+1)/4)],[a1]=Qb(1),q3=Qb(3)[0],half=n>>1;
const lg=p=>Math.log(p/(1-p));
const LIVE={lo:75,hi:90,m:3,alo:91,ahi:93};
// generic gate: C.g(pu,a,c,ask) → true if the band leg bets
function bet(o,C){const a=o.at[240];if(!a||!a.f||a.ya==null||a.na==null)return null;const pu=a.pu;
 {const c=pu>=.5?1:0,ask=side(a,c);if(ask>=C.lo&&ask<=C.hi&&C.g(pu,a,c,ask))return{c,ask,part:'band'};}
 if(C.alo){const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask>=C.alo&&ask<=C.ahi&&(pu>=.5?1:0)===c&&!(ask>=C.lo&&ask<=C.hi))return{c,ask,part:'add'};}
 return null;}
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,part:b.part,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const flat=m=>(pu,a,c,ask)=>Math.max(pu,1-pu)*100-ask-feeP(ask)>=m;
const E=R.map(o=>mk(o,bet(o,{...LIVE,g:flat(3)})));const P0=E.map(e=>e?e.pnl:0);
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,16)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}`);
console.log(`18a all ${st(E)} | Q2–Q4 ${st(E.slice(a1))} | newest 25% ${st(E.slice(q3))}`);
for(let q=0;q<4;q++){const[a,b]=Qb(q);console.log(`   Q${q+1} ${new Date(R[a].t).toISOString().slice(5,10)}: ${st(E.slice(a,b))}`);}
// gap diagnostic: 18a band bets by price sub-band, logit edge
{const rows=[];for(const o of R){const e=mk(o,bet(o,{...LIVE,g:flat(3)}));if(!e||e.part!=='band')continue;const a=o.at[240],pr=Math.max(a.pu,1-a.pu);rows.push({...e,le:lg(Math.min(.9999,pr))-lg((e.ask+feeP(e.ask))/100)});}
 for(const[lo,hi]of[[75,80],[80,85],[85,90]])console.log(`   band ${lo}–${hi}¢: ${st(rows.filter(r=>r.ask>=lo&&r.ask<hi+(hi===90?1:0)))}`);
 const s=rows.map(r=>r.le).sort((x,y)=>x-y);const t1=s[Math.floor(s.length/3)],t2=s[Math.floor(s.length*2/3)];
 console.log(`   by logit-edge tercile (cuts ${t1.toFixed(2)}/${t2.toFixed(2)}): low ${st(rows.filter(r=>r.le<t1))} | mid ${st(rows.filter(r=>r.le>=t1&&r.le<t2))} | high ${st(rows.filter(r=>r.le>=t2))}`);}
function wf(G,lbl,name){
 const P=G.map(C=>R.map(o=>{const e=mk(o,bet(o,C));return e?e.pnl:0;}));
 const pre=P.map(p=>{const c=[0];for(const v of p)c.push(c.at(-1)+v);return c;});
 const X=[],picks=[],Xb=[];for(let q=1;q<4;q++){const[a,b]=Qb(q);let bk=0;for(let k=1;k<G.length;k++)if(pre[k][a]>pre[bk][a])bk=k;picks.push(lbl(G[bk]));
  for(let i=a;i<b;i++){X.push(P[bk][i]-P0[i]);const e=mk(R[i],bet(R[i],G[bk]));if(e)Xb.push(e);}}
 const rw=ms(X);console.log(`\n${name}: ${G.length} configs\n   WF Q2–Q4 picks ${picks.join(' / ')}: test bets ${st(Xb)} vs 18a ${st(E.slice(a1))}; paired ${f(rw.m)}±${rw.se.toFixed(3)} ¢/round (${(rw.m/rw.se).toFixed(1)} SE)`);
 {let bk=0;for(let k=1;k<G.length;k++)if(pre[k][q3]>pre[bk][q3])bk=k;const d=[];for(let i=q3;i<n;i++)d.push(P[bk][i]-P0[i]);const r=ms(d);
  const eb=R.slice(q3).map(o=>mk(o,bet(o,G[bk])));console.log(`   newest 25% pick (older 75%) ${lbl(G[bk])}: ${st(eb)} vs 18a ${st(E.slice(q3))}; paired ${f(r.m)}±${r.se.toFixed(3)} ¢/round`);}
 const tot=G.map((C,k)=>({C,k,s:pre[k][n]})).sort((x,y)=>y.s-x.s);
 console.log(`   top 6 whole sample (18a total ${P0.reduce((s,v)=>s+v,0).toFixed(0)}):`);
 for(const t of tot.slice(0,6)){const d=P[t.k].map((v,i)=>v-P0[i]);const r=ms(d);const h1=ms(d.slice(0,half)),h2=ms(d.slice(half));
  console.log(`     ${lbl(t.C).padEnd(30)} total ${t.s.toFixed(0).padStart(5)} | ${st(R.map(o=>mk(o,bet(o,t.C))))} | paired ${f(r.m)}±${r.se.toFixed(3)} (${(r.m/r.se).toFixed(1)} SE) halves ${f(h1.m)}/${f(h2.m)}`);}
 return{P,pre};}
// ---------- (A) logit edge ----------
const GA=[];for(const[lo,hi]of[[75,90],[72,90],[70,92],[75,92],[78,90]])for(const k of[0,.05,.1,.15,.2,.25,.3,.4,.5,.6])GA.push({lo,hi,k,alo:91,ahi:93,
 g:(pu,a,c,ask)=>lg(Math.min(.9999,Math.max(pu,1-pu)))-lg((ask+feeP(ask))/100)>=k,form:'logit'});
for(const[lo,hi]of[[75,90],[72,90],[70,92]])for(const r of[1,.9,.85,.8,.75,.7,.6])GA.push({lo,hi,r,alo:91,ahi:93,
 g:(pu,a,c,ask)=>(1-Math.max(pu,1-pu))<=r*(1-(ask+feeP(ask))/100),form:'ratio'});
// include live in grid so WF can keep it
GA.push({...LIVE,g:flat(3),form:'flat',m:3});
wf(GA,C=>C.form==='logit'?`${C.lo}–${C.hi} logit≥${C.k}`:C.form==='ratio'?`${C.lo}–${C.hi} loss≤${C.r}×`:`18a`,'(A) LOGIT / LOSS-RATIO EDGE GATE');
// ---------- (B) shrink toward Kalshi mid ----------
const GB=[];for(const w of[1,.8,.7,.6,.5])for(const m of[0,1,2,3,4,5])GB.push({...LIVE,w,m,
 g:(pu,a,c,ask)=>{const mid=(a.ya+100-a.na)/200;const p=w*pu+(1-w)*mid;const pc=c?p:1-p;return pc*100-ask-feeP(ask)>=m;}});
wf(GB,C=>`w${C.w} m${C.m}`,'(B) READ SHRUNK TOWARD KALSHI MID');
// ---------- (C) forward of open leads ----------
const KM=fs.existsSync('lab/data/kxmin.json')?JSON.parse(fs.readFileSync('lab/data/kxmin.json')):{};const M=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const askMin=(o,c,s1=180)=>{const k=KM[o.t];if(!k)return null;let m=null;for(const x of k){if(x[0]>s1||x[1]==null||x[2]==null)continue;const a=c?x[2]:100-x[1];if(a>0&&a<100)m=m==null?a:Math.min(m,a);}return m;};
const T8=Date.UTC(2026,11,8,12),T10=Date.UTC(2026,11,10,12),T11=Date.UTC(2026,11,11,12),T6=Date.UTC(2026,11,6,23,15),T13=Date.UTC(2026,11,13,23,15);
console.log(`\n(C) 18a since Dec 6 23:15 UTC ${st(E.filter(e=>e&&e.t>=T6))}; since Dec 11 12:00 ${st(E.filter(e=>e&&e.t>=T11))}; since Dec 13 23:15 ${st(E.filter(e=>e&&e.t>=T13))}`);
const FWd=[];for(let i=0;i<n;i++){const e=E[i],o=R[i];if(!e||e.t<T8||!o.at[120])continue;const da=e.ask-side(o.at[120],e.c);const mn=askMin(o,e.c);FWd.push({...e,da,dr:mn==null?null:e.ask-mn});}
console.log(`   run-up since Dec 8 12:00: ≤8¢ 2:00→4:00 ${st(FWd.filter(b=>b.da<=8))}; ≤15¢ from low ${st(FWd.filter(b=>b.dr!=null&&b.dr<=15))}; neither ${st(FWd.filter(b=>b.da>8&&!(b.dr!=null&&b.dr<=15)))}`);
const b500=(e,o)=>{const cm=M[o.t+180000];if(!cm)return null;const lo=Math.min(cm[4],o.strike),hi=Math.max(cm[4],o.strike);return Math.floor(hi/500)*500>lo;};
const P5=E.map((e,i)=>e&&e.t>=T10?{...e,b:b500(e,R[i])}:null).filter(Boolean);
console.log(`   since Dec 10 12:00: $500 between ${st(P5.filter(b=>b.b))} vs none ${st(P5.filter(b=>b.b===false))}`);
const FL=JSON.parse(fs.readFileSync('lab/flowdata/minutes.json')).m;
const fw=(t,a,b)=>{let bu=0,se=0,k=0;for(let m=a;m<b;m++){const x=FL[(t/1000)+m*60];if(!x)continue;bu+=x[0];se+=x[1];k++;}return k>=Math.max(1,(b-a)*.8)&&bu+se>0?(bu-se)/(bu+se):null;};
const F11=[];for(const e of E){if(!e||e.t<T11)continue;const x=fw(e.t,1,4);F11.push({...e,imb3:x==null?null:x*(e.c?1:-1)});}
console.log(`   since Dec 11 12:00: imb3<0 ${st(F11.filter(b=>b.imb3!=null&&b.imb3<0))} vs ≥0 ${st(F11.filter(b=>b.imb3!=null&&b.imb3>=0))}; no flow ${F11.filter(b=>b.imb3==null).length}`);
