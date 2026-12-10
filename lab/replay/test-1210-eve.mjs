// Dec 10 evening. Live = 2026-11-18a (4:00 lock, 75–90¢ band with read ≥ ask+fee+3, + 91–93¢ read-agreeing favourite add-on, all hours).
// Rounds rebuilt from Kalshi's public API (lab/kxrebuild/dlpar2 + tokhist + tofull), minute-close quotes + per-minute trade low/high.
// (A) KALSHI TRADE DISPERSION INTO THE LOCK (untested): how wide Kalshi's own trades ranged on our side in the lock minute 3:00–4:00
//     and across 0:00–4:00 (cents and logit units). Wide = traders disagree / price unsettled → aimed at calls that turn by 3:00–5:00.
//     Changes which rounds get bet (skip / 2×).
// (B) SPIKE INTO THE LOCK (price paid): our 4:00 ask close vs where our side actually traded in the lock minute
//     (ask − trade mid, ask − trade low, ask − trade high). Paying the top of the minute vs a quote that sits on the trades.
// Method as test-1210.mjs: per feature, at each of Q2..Q4 pick (group, action) with the best total on all earlier rounds and score it
//     on that quarter, paired per round vs 18a; random-third 2× / skip nulls; newest 25% with selection on older 75%; halves.
// (C) Forward of open leads: $500 level between spot and strike (from Dec 10 12:00 UTC), small run-up family (from Dec 8 12:00 UTC).
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const KF=JSON.parse(fs.readFileSync('lab/data/kxfull.json'));const M=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),side=(a,c)=>c?a.ya:a.na,n=R.length;
const ms=d=>{const n=d.length,m=d.reduce((s,v)=>s+v,0)/n;return{m,se:Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n),n};};
const st=A=>J(stat(A.filter(Boolean)));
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
// minute rows: [endOffset s, bid¢, ask¢, vol, tradeLo¢, tradeHi¢, askLo¢, bidHi¢] (YES terms). Our side: YES c=1 as is; NO c=0 → 100−x, lo↔hi.
const lg=p=>Math.log(p/(100-p)),cl=p=>Math.min(99,Math.max(1,p));
const ourTr=(x,c)=>x[4]==null||x[5]==null?null:c?[x[4],x[5]]:[100-x[5],100-x[4]];
const F={};const add=(k,i,v)=>{(F[k]??=new Array(n).fill(null))[i]=v;};let have=0;
for(let i=0;i<n;i++){const e=E[i];if(!e)continue;const k=KF[R[i].t];if(!k)continue;
 const m1=k.find(x=>x[0]===240);const tr1=m1&&ourTr(m1,e.c);
 if(tr1){have++;add('kr1c',i,tr1[1]-tr1[0]);add('kr1lg',i,lg(cl(tr1[1]))-lg(cl(tr1[0])));
  add('askMinusMid',i,e.ask-(tr1[0]+tr1[1])/2);add('askMinusLo',i,e.ask-tr1[0]);add('askMinusHi',i,e.ask-tr1[1]);}
 let lo=null,hi=null,sumR=0,nm=0;for(const x of k){if(x[0]>240)continue;const t=ourTr(x,e.c);if(!t)continue;lo=lo==null?t[0]:Math.min(lo,t[0]);hi=hi==null?t[1]:Math.max(hi,t[1]);sumR+=t[1]-t[0];nm++;}
 if(nm>=3){add('kr4c',i,hi-lo);add('kr4lg',i,lg(cl(hi))-lg(cl(lo)));add('kr4sumMin',i,sumR/nm);}
 // Kalshi range relative to BTC's own move range 0:00–4:00 (disagreement beyond what spot did)
 const bl=[];for(let j=0;j<4;j++){const cm=M[R[i].t+j*60000];if(cm)bl.push(cm);}
 if(bl.length===4&&nm>=3){const bh=Math.max(...bl.map(x=>x[2])),bL=Math.min(...bl.map(x=>x[1]));const sp=bl[3][4];add('kr4perBTC',i,(lg(cl(hi))-lg(cl(lo)))/Math.max(1e-6,Math.log(bh/bL)/0.001));}}
console.log(`18a bets with lock-minute trades: ${have} of ${E.filter(Boolean).length}`);
const half=n>>1;
console.log('\n(A/B) 18a bets by feature tercile (whole sample; first half / second half ¢/ct)');
for(const[k,v]of Object.entries(F)){const s=v.filter(x=>x!=null).sort((a,b)=>a-b);const t1=s[Math.floor(s.length/3)],t2=s[Math.floor(s.length*2/3)];
 const bins=[[-Infinity,t1],[t1,t2],[t2,Infinity]];
 const lines=bins.map(([a,b])=>{const g=i=>E[i]&&v[i]!=null&&v[i]>a&&v[i]<=b;const all=E.filter((e,i)=>g(i)),h1=E.filter((e,i)=>i<half&&g(i)),h2=E.filter((e,i)=>i>=half&&g(i));const s=stat(all),s1=stat(h1),s2=stat(h2);
  return`${(isFinite(a)?a.toFixed(2):'')+'..'+(isFinite(b)?b.toFixed(2):'')}: n${s.n} ${s.c}¢±${s.se} win${s.win}% (${s1.c}/${s2.c})`;});
 console.log(`   ${k.padEnd(11)} ${lines.join(' | ')}`);}
const q95=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length*.95)];
const groups=(v,a)=>{const tr=[];for(let i=0;i<a;i++)if(E[i]&&v[i]!=null)tr.push(v[i]);tr.sort((x,y)=>x-y);const t1=tr[Math.floor(tr.length/3)],t2=tr[Math.floor(tr.length*2/3)];
 return[{nm:'low3',g:y=>y<=t1},{nm:'high3',g:y=>y>t2},{nm:'notlow',g:y=>y>t1},{nm:'nothigh',g:y=>y<=t2}];};
console.log('\n   walk-forward Q2–Q4 (pick group+action on older rounds; paired vs 18a, ¢/round)');
const WF=[];
for(const[k,v]of Object.entries(F)){const X=[];let nch=0;const pk=[];
 for(let q=1;q<4;q++){const[a,b]=Qb(q);let best=null;
  for(const G of groups(v,a))for(const act of['skip','2x']){let s=0;for(let i=0;i<a;i++)if(E[i]&&v[i]!=null&&G.g(v[i]))s+=act==='skip'?-E[i].pnl:E[i].pnl;if(!best||s>best.s)best={s,G,act};}
  pk.push(`${best.act} ${best.G.nm}`);for(let i=a;i<b;i++){let d=0;if(E[i]&&v[i]!=null&&best.G.g(v[i])){d=best.act==='skip'?-E[i].pnl:E[i].pnl;nch++;}X.push(d);}}
 const r=ms(X);WF.push({k,r,nch,pk});}
WF.sort((a,b)=>b.r.m-a.r.m);for(const w of WF)console.log(`   ${w.k.padEnd(11)} ${f(w.r.m)}±${w.r.se.toFixed(3)} (${(w.r.m/w.r.se).toFixed(1)} SE; ${w.nch} changed; picks ${w.pk.join(' / ')})`);
let s2=11;const r2=()=>(s2=(s2*16807)%2147483647)/2147483647;
for(const fr of[1/3,2/3]){const nw=[],ns=[];for(let k=0;k<2000;k++){const X=[],Y=[];for(let i=a1;i<n;i++){const h=E[i]&&r2()<fr;X.push(h?E[i].pnl:0);Y.push(h?-E[i].pnl:0);}nw.push(ms(X).m);ns.push(ms(Y).m);}
 console.log(`   random ${fr<.5?'third':'two-thirds'} null Q2–Q4 95th: 2× ${f(q95(nw))}, skip ${f(q95(ns))}`);}
for(const w of WF.slice(0,3)){const v=F[w.k];let best=null;for(const G of groups(v,q3))for(const act of['skip','2x']){let s=0;for(let i=0;i<q3;i++)if(E[i]&&v[i]!=null&&G.g(v[i]))s+=act==='skip'?-E[i].pnl:E[i].pnl;if(!best||s>best.s)best={s,G,act};}
 const X=[];let ch=0;for(let i=q3;i<n;i++){let d=0;if(E[i]&&v[i]!=null&&best.G.g(v[i])){d=best.act==='skip'?-E[i].pnl:E[i].pnl;ch++;}X.push(d);}const r=ms(X);
 console.log(`   newest 25% ${w.k} (${best.act} ${best.G.nm} from older 75%): ${f(r.m)}±${r.se.toFixed(3)} (${ch} changed)`);}
// does dispersion predict the 'turned early' loss type? share of 18a bets whose read is <.5 on our side at 5:00, by kr1lg tercile
{const v=F.kr1lg;if(v){const s=v.filter(x=>x!=null).sort((a,b)=>a-b);const t1=s[Math.floor(s.length/3)],t2=s[Math.floor(s.length*2/3)];
 const row=(nm,g)=>{let k=0,tu=0;for(let i=0;i<n;i++){if(!E[i]||v[i]==null||!g(v[i]))continue;const a=R[i].at[300];if(!a)continue;k++;const ps=E[i].c?a.pu:1-a.pu;if(ps<.5)tu++;}return`${nm} ${tu}/${k} (${(tu/k*100).toFixed(1)}%)`;};
 console.log(`\n   turned against by 5:00 (read <.5): ${row('low',x=>x<=t1)} | ${row('mid',x=>x>t1&&x<=t2)} | ${row('high',x=>x>t2)}`);}}
// ---------- (C) forward of open leads ----------
const KM=JSON.parse(fs.readFileSync('lab/data/kxmin.json'));
const askMin=(o,c,s1=180)=>{const k=KM[o.t];if(!k)return null;let m=null;for(const x of k){if(x[0]>s1||x[1]==null||x[2]==null)continue;const a=c?x[2]:100-x[1];if(a>0&&a<100)m=m==null?a:Math.min(m,a);}return m;};
const T8=Date.UTC(2026,11,8,12),T10=Date.UTC(2026,11,10,12);const FW=[],F5=[];
for(let i=0;i<n;i++){const e=E[i],o=R[i];if(!e)continue;
 if(e.t>=T8&&o.at[120]){const da=e.ask-side(o.at[120],e.c);const mn=askMin(o,e.c);FW.push({...e,da,dr:mn==null?null:e.ask-mn});}
 if(e.t>=T10){const cm=M[o.t+180000];if(!cm)continue;const spot=cm[4],k=o.strike,lo=Math.min(spot,k),hi=Math.max(spot,k);F5.push({...e,btw:Math.floor(hi/500)*500>lo});}}
console.log(`\n(C) forward since Dec 8 12:00 UTC: 18a ${st(E.filter(e=>e&&e.t>=T8))}; ≤8¢ 2:00→4:00 ${st(FW.filter(b=>b.da<=8))}; ≤15¢ from low ${st(FW.filter(b=>b.dr!=null&&b.dr<=15))}; neither ${st(FW.filter(b=>b.da>8&&!(b.dr!=null&&b.dr<=15)))}`);
console.log(`    since Dec 10 12:00 UTC: 18a ${st(E.filter(e=>e&&e.t>=T10))}; $500 between ${st(F5.filter(b=>b.btw))} vs none ${st(F5.filter(b=>!b.btw))}`);
