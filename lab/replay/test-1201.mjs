// Dec 1 morning. Live = 2026-11-18a. Two untried ideas from the NEXT list + the weekly 23–01 UTC forward check.
// A) RELATIVE PRICE ("is this ask rich or cheap for its distance?"). At 4:00, z = |ln(spot/strike)| / (σ1·√11) on our side,
//    σ1 = 1-min log σ over the 60 minutes before 4:00, spot = Coinbase 4:00 close, strike = Kalshi strike. Fit causally on the
//    previous 672 rounds (7 days) a line logit(fav ask) ~ a + b·z, and also P(fav wins) ~ a + b·z (realised odds). Residuals:
//      rich  = ask − typical ask for this z (positive = paying more than usual for this distance)
//      gap   = ask − recent realised win% at this z (positive = paying more than this distance has been winning lately)
//    Plus "a round earlier": ask now vs the previous round's 4:00 favourite ask at a similar z (|Δz| ≤ 0.25), cross-round consistency.
//    Gates on 18a: skip rich/gap high (tercile cut on older 75%, or fixed 3/5¢).
// B) WEEKEND NIGHT slice: 18a bets on Sat/Sun 00–06 ET (and every night 00–06 ET).
// C) Forward check 23–01 UTC skip lead.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';import {et} from './lib.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d);
const ms=d=>{if(!d.length)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0,n:d.length};};
const side=(a,c)=>c?a.ya:a.na,n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)];
function at(o,s,m=3,lo=75,hi=90){const a=o.at[s];if(!a||!a.f||a.ya==null||a.na==null||a.pu==null)return null;const c=a.pu>=.5?1:0,ask=side(a,c);
 if(ask<lo||ask>hi)return null;const edge=Math.max(a.pu,1-a.pu)*100-ask-feeP(ask);if(edge<m)return null;const won=o.up===c;return{t:o.t,c,ask,won,pnl:(won?100-ask:-ask)-feeP(ask)};}
function fav(o,s,lo,hi,needRead=true){const a=o.at[s];if(!a||a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<lo||ask>hi)return null;
 if(needRead&&a.pu!=null&&(a.pu>=.5?1:0)!==c)return null;const won=o.up===c;return{t:o.t,c,ask,won,pnl:(won?100-ask:-ask)-feeP(ask)};}
const E18=R.map(o=>at(o,240)||fav(o,240,91,93));
const FAV=R.map(o=>fav(o,240,55,97,false));
const close=t=>{const c=C[String(t)];return c?c[4]:null;};
// z toward the Kalshi favourite side at 4:00
const Z=R.map((o,i)=>{const F=FAV[i];if(!F||!o.strike)return null;const e=o.t+4*60000;const r=[];let p=close(e-61*60000);
 for(let k=60;k>=1;k--){const q=close(e-k*60000);if(p&&q)r.push(Math.log(q/p));p=q||p;}if(r.length<40)return null;
 const m=r.reduce((s,v)=>s+v,0)/r.length,sd=Math.sqrt(r.reduce((s,v)=>s+(v-m)**2,0)/(r.length-1));const sp=close(e-60000);if(!sp||!sd)return null;
 return Math.log(sp/o.strike)*(F.c?1:-1)/(sd*Math.sqrt(11));});
const lg=p=>{p=Math.min(.995,Math.max(.005,p));return Math.log(p/(1-p));},sg=x=>1/(1+Math.exp(-x));
function ols(x,y){const n=x.length,mx=x.reduce((s,v)=>s+v,0)/n,my=y.reduce((s,v)=>s+v,0)/n;let a=0,b=0;for(let i=0;i<n;i++){a+=(x[i]-mx)*(y[i]-my);b+=(x[i]-mx)**2;}const k=b?a/b:0;return[my-k*mx,k];}
function logit1(x,y,it=200){let w0=0,w1=0;for(let k=0;k<it;k++){let g0=0,g1=0;for(let i=0;i<x.length;i++){const e=sg(w0+w1*x[i])-y[i];g0+=e;g1+=e*x[i];}w0-=.5*g0/x.length;w1-=.5*g1/x.length;}return[w0,w1];}
const W=672;const RES=R.map(()=>null);
for(let i=W;i<n;i++){if(!FAV[i]||Z[i]==null)continue;if(i%1&&0)continue;
 const xs=[],ys=[],ws=[];for(let j=i-W;j<i-1;j++){if(FAV[j]&&Z[j]!=null&&Z[j]>-1&&Z[j]<4){xs.push(Z[j]);ys.push(lg(FAV[j].ask/100));ws.push(FAV[j].won?1:0);}}
 if(xs.length<200)continue;const[a,b]=ols(xs,ys);RES[i]={z:Z[i],typ:100*sg(a+b*Z[i]),xs,ws};}
// realised-odds fit is slower; refit every 16 rounds
let cache=null;for(let i=W;i<n;i++){const r=RES[i];if(!r)continue;if(!cache||i-cache.i>=16){cache={i,w:logit1(r.xs,r.ws)};}
 r.real=100*sg(cache.w[0]+cache.w[1]*r.z);r.rich=FAV[i].ask-r.typ;r.gap=FAV[i].ask-r.real;delete r.xs;delete r.ws;}
// previous-round consistency: nearest earlier round (within 4) with |Δz|≤0.25
for(let i=W;i<n;i++){const r=RES[i];if(!r)continue;for(let j=i-1;j>=i-4;j--){if(FAV[j]&&Z[j]!=null&&Math.abs(Z[j]-r.z)<=.25){r.prev=FAV[i].ask-FAV[j].ask;break;}}}
const ix=sel=>R.map((o,k)=>k).filter(sel);
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${J(stat(E18.filter(Boolean)))}; with residual ${RES.filter(Boolean).length}`);
const cut=Math.floor(n*.75);const T={};
for(const k of ['rich','gap','prev']){const v=RES.slice(0,cut).filter(r=>r&&r[k]!=null).map(r=>r[k]).sort((a,b)=>a-b);T[k]=[v[Math.floor(v.length/3)],v[Math.floor(v.length*2/3)]];
 console.log(`\n${k}: terciles on older 75% ${T[k][0].toFixed(2)} / ${T[k][1].toFixed(2)} (n ${v.length})`);
 for(const [nm,sel] of [['cheap',x=>x<T[k][0]],['mid',x=>x>=T[k][0]&&x<T[k][1]],['rich',x=>x>=T[k][1]]]){const s=i=>RES[i]&&RES[i][k]!=null&&sel(RES[i][k]);
  const fv=ix(s).map(i=>FAV[i]).filter(e=>e&&e.ask>=75&&e.ask<=93);
  console.log(`   ${nm.padEnd(5)} 18a ${J(stat(ix(s).map(i=>E18[i]).filter(Boolean)))} | fav75–93 ${J(stat(fv))} | all fav ${J(stat(ix(s).map(i=>FAV[i])))}`);}}
const sk=fn=>i=>RES[i]&&fn(RES[i]);
const G={'skip rich high':sk(g=>g.rich>=T.rich[1]),'skip rich>3':sk(g=>g.rich>3),'skip rich>5':sk(g=>g.rich>5),
 'skip gap high':sk(g=>g.gap>=T.gap[1]),'skip gap>3':sk(g=>g.gap>3),'skip gap>6':sk(g=>g.gap>6),
 'skip prev high':sk(g=>g.prev!=null&&g.prev>=T.prev[1]),'skip prev>5':sk(g=>g.prev!=null&&g.prev>5),
 'skip wknd 00–06 ET':i=>{const e=et(R[i].t);return(e.wd==='Sat'||e.wd==='Sun')&&e.h<6;},
 'skip 00–06 ET':i=>et(R[i].t).h<6};
const vr=r=>r==='none'?E18:E18.map((e,i)=>e&&G[r](i)?null:e);
console.log('\nskip gates vs 18a: Δ ¢/round whole | quarters | newest 25%; removed bets');
for(const r of Object.keys(G)){const A=vr(r),d=ms(DD(A,E18,0,n));const q=[0,1,2,3].map(i=>{const[a,b]=Qs(i);return f(ms(DD(A,E18,a,b)).m,2);}).join('/');const[a3,b3]=Qs(3),l=ms(DD(A,E18,a3,b3));
 console.log(`   ${r.padEnd(20)} ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) | ${q} | ${f(l.m)}±${l.se.toFixed(3)}; removed ${J(stat(E18.filter((e,i)=>e&&!A[i])))}`);}
// ADD side: cheap favourites 75–93 that 18a didn't bet (read gate failed) — buy when rich < low tercile
const ADD={'add fav75–93 rich<cheap tercile':i=>RES[i]&&RES[i].rich<T.rich[0]&&FAV[i].ask>=75&&FAV[i].ask<=93,'add fav75–93 gap<−3':i=>RES[i]&&RES[i].gap<-3&&FAV[i].ask>=75&&FAV[i].ask<=93};
for(const [nm,fn] of Object.entries(ADD)){const A=E18.map((e,i)=>e||(fn(i)?FAV[i]:null));const d=ms(DD(A,E18,0,n));const[a3,b3]=Qs(3),l=ms(DD(A,E18,a3,b3));
 console.log(`   ${nm.padEnd(34)} ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) | newest 25% ${f(l.m)}±${l.se.toFixed(3)}; added ${J(stat(A.filter((e,i)=>e&&!E18[i])))}`);}
const RUL=['none',...Object.keys(G)];const pooled=[],picks=[];let tb=0;for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,a)).m;if(v>bv){bv=v;best=r;}}
 picks.push(`Q${qq+1} ${best}`);const A=vr(best);pooled.push(...DD(A,E18,a,b));tb+=A.slice(a,b).filter(Boolean).length;}
const p=ms(pooled);console.log(`\nWF (fit older, score next quarter): ${picks.join(', ')} → ${f(p.m)}±${p.se.toFixed(3)} (${(p.m/(p.se||1)).toFixed(1)} SE; ${tb} test bets)`);
let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,cut)).m;if(v>bv){bv=v;best=r;}}
const t=ms(DD(vr(best),E18,cut,n));console.log(`75/25: picked on older 75% "${best}" (${f(bv)}) → newest 25% ${f(t.m)}±${t.se.toFixed(3)}; test bets ${vr(best).slice(cut).filter(Boolean).length}`);
// information check: does rich/gap add to the 4:00 price for favourites 75–93 (fit older 75%, score newest 25%)
const rows=R.map((o,i)=>{const e=FAV[i];if(!e||!RES[i]||e.ask<75||e.ask>93)return null;return{x:[lg(e.ask/100),RES[i].z,RES[i].rich/10],y:e.won?1:0,i};}).filter(Boolean);
function lr(X,Y,it=400,l2=.01){const d=X[0].length;let w=new Array(d+1).fill(0);for(let k=0;k<it;k++){const g=new Array(d+1).fill(0);for(let j=0;j<X.length;j++){const z=w[0]+X[j].reduce((s,v,q)=>s+v*w[q+1],0),pp=sg(z),e=pp-Y[j];g[0]+=e;X[j].forEach((v,q)=>g[q+1]+=e*v);}
 for(let q=0;q<=d;q++)w[q]-=.5*(g[q]/X.length+(q?l2*w[q]:0));}return x=>sg(w[0]+x.reduce((s,v,q)=>s+v*w[q+1],0));}
const tr=rows.filter(r=>r.i<cut),te=rows.filter(r=>r.i>=cut);const ll=(m,sel)=>te.reduce((s,r)=>{const pp=Math.min(.999,Math.max(.001,m(sel(r.x))));return s-(r.y?Math.log(pp):Math.log(1-pp));},0)/te.length;
const m0=lr(tr.map(r=>[r.x[0]]),tr.map(r=>r.y)),m1=lr(tr.map(r=>r.x),tr.map(r=>r.y));
console.log(`\ninfo vs Kalshi 4:00 favourite (75–93, ${tr.length} fit / ${te.length} test): log-loss price only ${ll(m0,x=>[x[0]]).toFixed(4)} vs price+z+rich ${ll(m1,x=>x).toFixed(4)}`);
// C) forward lead: 23–01 UTC skip
const utc=k=>new Date(R[k].t).getUTCHours();const g=k=>{const h=utc(k);return h===23||h===0;};
const A=E18.map((e,i)=>e&&g(i)?null:e),d=ms(DD(A,E18,0,n));console.log(`\nlead skip 23–01 UTC whole: ${f(d.m)}±${d.se.toFixed(3)}; removed ${J(stat(E18.filter((e,i)=>e&&!A[i])))}`);
const T0=Date.UTC(2026,10,28,23,0);const fw=E18.filter((e,i)=>e&&R[i].t>=T0&&g(i));console.log(`   forward since Nov 28 23:00 UTC: 23–01 UTC 18a bets ${J(stat(fw))}; rounds in window ${R.filter((o,i)=>o.t>=T0&&g(i)).length}`);
const T1=Date.UTC(2026,10,30,23,15);console.log(`18a bets since last run's data (Nov 30 23:15 UTC): ${J(stat(E18.filter((e,i)=>e&&R[i].t>=T1)))}`);
