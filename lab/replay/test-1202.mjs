// Dec 2. Live = 2026-11-18a. New ideas:
// (A) VOLATILITY-WINDOW CONSENSUS at the 4:00 lock. The read scales distance-to-strike by σ of the last 60 one-minute moves.
//     If a bet only passes the rule because of that particular window, its edge may be fragile. Rescale the read with σ over the last
//     w = 15/30/120/240 minutes: pu_w = Φ(Φ⁻¹(pu)·σ60/σw). Gates: keep the 18a rule bet only if pu_w also passes (each w, short pair,
//     long pair, all four, majority); and add bets the rescaled read passes. 91–93 favourite add-on untouched.
// (B) SETTLEMENT-AVERAGE time at the 4:00 lock: Kalshi settles on the 60-s average, so effective time ≈ 660−40 = 620 s:
//     pu_s = Φ(Φ⁻¹(pu)·√(660/620)) (slightly sharper read; gate+add). Also a 600 s and 640 s version.
// (C) weekly forward count of the 23–01 UTC skip lead.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d);
const ms=d=>{if(!d.length)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0,n:d.length};};
const side=(a,c)=>c?a.ya:a.na,n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)];
const Phi=x=>{const t=1/(1+.2316419*Math.abs(x)),d=.3989423*Math.exp(-x*x/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-p:p;};
const iPhi=p=>{p=Math.min(.9999,Math.max(.0001,p));let lo=-6,hi=6;for(let k=0;k<60;k++){const m=(lo+hi)/2;if(Phi(m)<p)lo=m;else hi=m;}return(lo+hi)/2;};
function rule(pu,a,m=3){if(pu==null||a.ya==null||a.na==null)return null;const c=pu>=.5?1:0,ask=side(a,c);if(ask<75||ask>90)return null;
 if(Math.max(pu,1-pu)*100-ask-feeP(ask)<m)return null;return{c,ask};}
function fav9193(o,a,pu){if(a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<91||ask>93)return null;if(pu!=null&&(pu>=.5?1:0)!==c)return null;return{c,ask};}
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const E18=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;return mk(o,rule(a.pu,a)||fav9193(o,a,a.pu));});
// σ of 1-min log returns over the last w minutes before 4:00 (causal: candles closing at or before 4:00)
const M=60000,lr1=t=>{const c=C[String(t)],p=C[String(t-M)];return c&&p&&c[4]&&p[4]?Math.log(c[4]/p[4]):null;};
function sig(o,w){const e=o.t+3*M;const v=[];for(let k=0;k<w;k++){const r=lr1(e-k*M);if(r!=null)v.push(r);}if(v.length<w*.7)return null;const m=v.reduce((s,x)=>s+x,0)/v.length;return Math.sqrt(v.reduce((s,x)=>s+(x-m)**2,0)/(v.length-1));}
const W=[15,30,60,120,240];
const S=R.map(o=>Object.fromEntries(W.map(w=>[w,sig(o,w)])));
const resc=(pu,i,w)=>{const s=S[i];if(pu==null||!s[60]||!s[w])return null;return Phi(iPhi(pu)*s[60]/s[w]);};
const VAR={};
const gateBy=(nm,ws,need)=>{VAR[nm]=R.map((o,i)=>{const a=o.at[240];if(!a||!a.f||!E18[i])return null;const b=rule(a.pu,a);if(!b)return E18[i];
  let ok=0,k=0;for(const w of ws){const p=resc(a.pu,i,w);if(p==null)continue;k++;const b2=rule(p,a);if(b2&&b2.c===b.c)ok++;}return(k===0||ok>=need(k))?E18[i]:null;});};
for(const w of [15,30,120,240])gateBy(`gate σ${w}`,[w],k=>k);
gateBy('gate σ15&σ30',[15,30],k=>k);gateBy('gate σ120&σ240',[120,240],k=>k);gateBy('gate all 4',[15,30,120,240],k=>k);gateBy('gate 3 of 4',[15,30,120,240],k=>Math.ceil(k*.75));
for(const w of [15,30,120,240])VAR[`replace σ${w}`]=R.map((o,i)=>{const a=o.at[240];if(!a||!a.f)return null;const p=resc(a.pu,i,w);return mk(o,rule(p??a.pu,a)||fav9193(o,a,a.pu));});
// median-σ read (robust σ = median of the five windows)
VAR['replace σmedian']=R.map((o,i)=>{const a=o.at[240];if(!a||!a.f)return null;const s=S[i];const v=W.map(w=>s[w]).filter(Boolean).sort((x,y)=>x-y);const p=s[60]&&v.length>=3?Phi(iPhi(a.pu)*s[60]/v[v.length>>1]):a.pu;return mk(o,rule(p,a)||fav9193(o,a,a.pu));});
for(const T of [600,620,640])VAR[`settle-avg ${T}s`]=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;const p=a.pu==null?null:Phi(iPhi(a.pu)*Math.sqrt(660/T));return mk(o,rule(p,a)||fav9193(o,a,a.pu));});
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${J(stat(E18.filter(Boolean)))}; σ coverage ${W.map(w=>w+':'+S.filter(s=>s[w]).length).join(' ')}`);
// diagnostics: which σ window best predicts the realised |move| 4:00→15:00?
{const out=[];for(const w of W){let se=0,k=0;R.forEach((o,i)=>{const s=S[i][w];if(!s||!S[i][60])return;const v=[];for(let m=5;m<=15;m++){const r=lr1(o.t+m*M);if(r!=null)v.push(r*r);}if(v.length<9)return;const rv=Math.sqrt(v.reduce((x,y)=>x+y,0)/v.length);se+=(Math.log(rv+1e-9)-Math.log(s))**2;k++;});out.push(`σ${w} ${(se/k).toFixed(3)}`);}
 console.log('mean sq log error predicting realised 1-min σ over 4:00→15:00: '+out.join(', '));}
// 18a rule bets split by whether all windows agree
{const agree=[],dis=[];R.forEach((o,i)=>{const a=o.at[240];if(!a||!a.f||!E18[i])return;const b=rule(a.pu,a);if(!b)return;let ok=true;for(const w of [15,30,120,240]){const p=resc(a.pu,i,w);if(p==null)continue;const b2=rule(p,a);if(!b2||b2.c!==b.c)ok=false;}(ok?agree:dis).push(E18[i]);});
 console.log(`18a rule bets (75–90 part): all σ windows pass ${J(stat(agree))} | some window fails ${J(stat(dis))}`);}
console.log('\nvariants vs 18a: Δ ¢/round whole | quarters | newest 25%; changed bets');
for(const r of Object.keys(VAR)){const A=VAR[r],d=ms(DD(A,E18,0,n));const q=[0,1,2,3].map(i=>{const[a,b]=Qs(i);return f(ms(DD(A,E18,a,b)).m,2);}).join('/');const[a3,b3]=Qs(3),l=ms(DD(A,E18,a3,b3));
 console.log(`   ${r.padEnd(16)} ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) | ${q} | ${f(l.m)}±${l.se.toFixed(3)}; removed ${J(stat(E18.filter((e,i)=>e&&!A[i])))} added ${J(stat(A.filter((e,i)=>e&&!E18[i])))}`);}
const cut=Math.floor(n*.75);
const RUL=['none',...Object.keys(VAR)],vr=r=>r==='none'?E18:VAR[r];const pooled=[],picks=[];let tb=0;
for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,a)).m;if(v>bv){bv=v;best=r;}}picks.push(`Q${qq+1} ${best}`);const A=vr(best);pooled.push(...DD(A,E18,a,b));tb+=A.slice(a,b).filter(Boolean).length;}
const p=ms(pooled);console.log(`\nWF (fit older, score next quarter): ${picks.join(', ')} → ${f(p.m)}±${p.se.toFixed(3)} (${(p.m/(p.se||1)).toFixed(1)} SE; ${tb} test bets)`);
let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,cut)).m;if(v>bv){bv=v;best=r;}}
const t=ms(DD(vr(best),E18,cut,n));console.log(`75/25: picked on older 75% "${best}" (${f(bv)}) → newest 25% ${f(t.m)}±${t.se.toFixed(3)}; test bets ${vr(best).slice(cut).filter(Boolean).length}; 18a test bets ${E18.slice(cut).filter(Boolean).length} ${J(stat(E18.slice(cut).filter(Boolean)))}`);
// info vs Kalshi's 4:00 favourite price (75–93): does the σ disagreement add to price+read?
const sg=x=>1/(1+Math.exp(-x)),lg=p=>{p=Math.min(.995,Math.max(.005,p));return Math.log(p/(1-p));};
function LR(X,Y,it=500,l2=.01){const d=X[0].length;let w=new Array(d+1).fill(0);for(let k=0;k<it;k++){const g=new Array(d+1).fill(0);for(let j=0;j<X.length;j++){const z=w[0]+X[j].reduce((s,v,q)=>s+v*w[q+1],0),e=sg(z)-Y[j];g[0]+=e;X[j].forEach((v,q)=>g[q+1]+=e*v);}
 for(let q=0;q<=d;q++)w[q]-=.5*(g[q]/X.length+(q?l2*w[q]:0));}return x=>sg(w[0]+x.reduce((s,v,q)=>s+v*w[q+1],0));}
const rows=R.map((o,i)=>{const a=o.at[240];if(!a||a.ya==null||a.na==null||a.pu==null||!S[i][15]||!S[i][240]||!S[i][60])return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<75||ask>93)return null;
 const pf=c?a.pu:1-a.pu,r15=resc(a.pu,i,15),r240=resc(a.pu,i,240);return{x:[lg(ask/100),lg(pf),lg(c?r15:1-r15),lg(c?r240:1-r240),Math.log(S[i][15]/S[i][240])],y:o.up===c?1:0,i};}).filter(Boolean);
const tr=rows.filter(r=>r.i<cut),te=rows.filter(r=>r.i>=cut);const ll=(m,sel)=>te.reduce((s,r)=>{const q=Math.min(.999,Math.max(.001,m(sel(r.x))));return s-(r.y?Math.log(q):Math.log(1-q));},0)/te.length;
for(const[nm,sel]of[['price',x=>[x[0]]],['price+read',x=>[x[0],x[1]]],['price+read15+read240',x=>[x[0],x[1],x[2],x[3]]],['price+read+σ15/σ240',x=>[x[0],x[1],x[4]]]]){const m=LR(tr.map(r=>sel(r.x)),tr.map(r=>r.y));console.log(`info (75–93 fav, ${tr.length}/${te.length}) ${nm.padEnd(22)} log-loss ${ll(m,sel).toFixed(4)}`);}
// weekly forward: 23–01 UTC skip lead
const utc=k=>new Date(R[k].t).getUTCHours(),g=k=>{const h=utc(k);return h===23||h===0;};
const A=E18.map((e,i)=>e&&g(i)?null:e),d=ms(DD(A,E18,0,n));console.log(`\nlead skip 23–01 UTC whole: ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/d.se).toFixed(1)} SE); removed ${J(stat(E18.filter((e,i)=>e&&!A[i])))}`);
const F0=Date.UTC(2026,10,28,23,0);console.log(`   forward since Nov 28 23:00 UTC: ${J(stat(E18.filter((e,i)=>e&&R[i].t>=F0&&g(i))))}; rounds in window ${R.filter((o,i)=>o.t>=F0&&g(i)).length}`);
const T1=Date.UTC(2026,11,1,23,15);console.log(`18a bets since last run's data (Dec 1 23:15 UTC): ${J(stat(E18.filter((e,i)=>e&&R[i].t>=T1)))}`);
// (A2) consensus as a STAKE rule: 2× (or 1.5×) on 75–90 rule bets where every σ window passes; per-quarter split of the consensus group
{const cons=R.map((o,i)=>{const a=o.at[240];if(!a||!a.f||!E18[i])return false;const b=rule(a.pu,a);if(!b)return false;for(const w of [15,30,120,240]){const p=resc(a.pu,i,w);if(p==null)continue;const b2=rule(p,a);if(!b2||b2.c!==b.c)return false;}return true;});
 console.log('\nconsensus group by quarter (all pass | some fail):');for(let q=0;q<4;q++){const[a,b]=Qs(q);const A=[],B=[];for(let i=a;i<b;i++){const a4=R[i].at[240];if(!E18[i]||!a4||!rule(a4.pu,a4))continue;(cons[i]?A:B).push(E18[i]);}console.log(`   Q${q+1} ${J(stat(A))} | ${J(stat(B))}`);}
 for(const k of [1.5,2]){const X=E18.map((e,i)=>e&&cons[i]?{...e,pnl:e.pnl*k}:e);const d=ms(DD(X,E18,0,n)),[a3,b3]=Qs(3),l=ms(DD(X,E18,a3,b3));
  const wf=[];for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);if(ms(DD(X,E18,0,a)).m>0)wf.push(...DD(X,E18,a,b));else for(let i=a;i<b;i++)wf.push(0);}const w=ms(wf);
  console.log(`stake ${k}× on consensus: whole ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/d.se).toFixed(1)} SE) | newest 25% ${f(l.m)}±${l.se.toFixed(3)} | WF ${f(w.m)}±${w.se.toFixed(3)}; consensus bets in test quarters ${E18.slice(Qs(1)[0]).filter((e,i)=>e&&cons[i+Qs(1)[0]]).length}`);}}
