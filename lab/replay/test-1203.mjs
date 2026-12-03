// Dec 3. Live = 2026-11-18a (4:00 lock, 75–90 rule m=3 + 91–93 favourite add-on, all hours).
// (A) VOLATILITY ESTIMATOR for the read at the 4:00 lock (new): live uses close-to-close RMS of the last 60 one-minute
//     moves. Range-based estimators use each candle's high/low too (Parkinson, Garman–Klass, Rogers–Satchell), EWMA
//     weights recent minutes more. Each: raw level, and level-matched (scaled so its median ratio to live σ on older
//     75% = 1, so only the information differs). Forecast error for realised 4:00→15:00 vol, 18a with the new read
//     (changes which rounds are bet), quarters, newest 25%, expanding WF.
// (B) FAT-TAILED READ (new): replace the normal CDF by a variance-matched Student-t (ν = 3/4/6/10), and by the empirical
//     distribution of standardised 11-minute moves from older rounds (refit per WF quarter).
// (C) Forward check (rounds after Dec 2 23:15 UTC only) of the three open leads: skip 23–01 UTC, 2× on σ-window
//     consensus, 2× on strong 3-day trend.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d);
const ms=d=>{if(!d.length)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0,n:d.length};};
const side=(a,c)=>c?a.ya:a.na,n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)],cut=Math.floor(n*.75),M=60000;
const Phi=x=>{const t=1/(1+.2316419*Math.abs(x)),d=.3989423*Math.exp(-x*x/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-p:p;};
const iPhi=p=>{p=Math.min(.9999,Math.max(.0001,p));let lo=-6,hi=6;for(let k=0;k<60;k++){const m=(lo+hi)/2;if(Phi(m)<p)lo=m;else hi=m;}return(lo+hi)/2;};
function rule(pu,a,m=3){if(pu==null||a.ya==null||a.na==null)return null;const c=pu>=.5?1:0,ask=side(a,c);if(ask<75||ask>90)return null;
 if(Math.max(pu,1-pu)*100-ask-feeP(ask)<m)return null;return{c,ask};}
function fav9193(o,a,pu){if(a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<91||ask>93)return null;if(pu!=null&&(pu>=.5?1:0)!==c)return null;return{c,ask};}
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const bet18=(o,a,pu)=>mk(o,rule(pu,a)||fav9193(o,a,pu));
const E18=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;return bet18(o,a,a.pu);});
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${J(stat(E18.filter(Boolean)))}`);
const report=(nm,A)=>{const d=ms(DD(A,E18,0,n));const q=[0,1,2,3].map(i=>{const[a,b]=Qs(i);return f(ms(DD(A,E18,a,b)).m,2);}).join('/');const[a3,b3]=Qs(3),l=ms(DD(A,E18,a3,b3));
 const wf=[];let tb=0;for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);const on=ms(DD(A,E18,0,a)).m>0;const S=on?A:E18;wf.push(...DD(S,E18,a,b));tb+=S.slice(a,b).filter(Boolean).length;}const w=ms(wf);
 const added=A.filter((e,i)=>e&&!E18[i]),removed=E18.filter((e,i)=>e&&!A[i]);
 console.log(`   ${nm.padEnd(22)} ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) | ${q} | new25 ${f(l.m)}±${l.se.toFixed(3)} | WF ${f(w.m)}±${w.se.toFixed(3)} (${tb} test bets) | bets ${A.filter(Boolean).length} +${J(stat(added))} −${J(stat(removed))}`);return{d,w,l};};
// ---- candles for each round's 4:00 checkpoint (same window as build.mjs: 61 candles ending with the one that closes at 4:00)
const cand=o=>{const e=o.t+240000-M,out=[];for(let i=60;i>=0;i--){const x=C[e-i*M];if(x)out.push(x);}return out.length>=40?out:null;};// x=[t,low,high,open,close,vol]
const L=Math.log,l2=Math.log(2);
const EST={
 cc:c=>{let v=0;for(let i=1;i<c.length;i++){const z=L(c[i][4]/c[i-1][4]);v+=z*z;}return v/(c.length-1);},
 park:c=>{let v=0;for(let i=1;i<c.length;i++){const z=L(c[i][2]/c[i][1]);v+=z*z/(4*l2);}return v/(c.length-1);},
 gk:c=>{let v=0;for(let i=1;i<c.length;i++){const h=L(c[i][2]/c[i][1]),k=L(c[i][4]/c[i][3]);v+=.5*h*h-(2*l2-1)*k*k;}return v/(c.length-1);},
 rs:c=>{let v=0;for(let i=1;i<c.length;i++){const[,lo,hi,op,cl]=c[i];v+=L(hi/cl)*L(hi/op)+L(lo/cl)*L(lo/op);}return v/(c.length-1);},
 ewma15:c=>{let v=0,w=0;const lam=Math.pow(.5,1/15);for(let i=c.length-1,k=0;i>=1;i--,k++){const z=L(c[i][4]/c[i-1][4]);const wt=Math.pow(lam,k);v+=wt*z*z;w+=wt;}return v/w;},
 ewma30:c=>{let v=0,w=0;const lam=Math.pow(.5,1/30);for(let i=c.length-1,k=0;i>=1;i--,k++){const z=L(c[i][4]/c[i-1][4]);const wt=Math.pow(lam,k);v+=wt*z*z;w+=wt;}return v/w;},
};
EST.blend=c=>(EST.cc(c)+EST.gk(c))/2;
const V={},SPOT=[],RV=[];// per-minute variance by estimator; realised var 4:00→15:00 per minute
R.forEach((o,i)=>{const c=cand(o);SPOT.push(c?c[c.length-1][4]:null);for(const k in EST)(V[k]??=[]).push(c?EST[k](c):null);
 let s=0,m=0;for(let j=4;j<15;j++){const a=C[o.t+j*M],b=C[o.t+(j+1)*M];if(a&&b){const z=L(b[4]/a[4]);s+=z*z;m++;}}RV.push(m>=9?s/m:null);});
// sanity: cc reproduces stored read
{let d=0,k=0;R.forEach((o,i)=>{const a=o.at[240];if(!a||!V.cc[i]||!SPOT[i])return;const p=Phi(L(SPOT[i]/o.strike)/Math.sqrt(V.cc[i]/60*660));d+=Math.abs(p-a.pu);k++;});console.log(`sanity: cc read vs stored pu mean |Δ| ${(d/k).toFixed(5)} over ${k}`);}
// level-match factors on older 75%
const FAC={};for(const k in EST){const r=[];for(let i=0;i<cut;i++)if(V[k][i]>0&&V.cc[i]>0)r.push(V[k][i]/V.cc[i]);r.sort((a,b)=>a-b);FAC[k]=r[Math.floor(r.length/2)];}
console.log('\n(A) estimator: median var ratio to cc (older 75%) | forecast error of realised 4:00→15:00 var (mean sq log ratio; older / newest 25%) | info on 75–93 favourites');
const sg=x=>1/(1+Math.exp(-x)),lg=p=>{p=Math.min(.995,Math.max(.005,p));return Math.log(p/(1-p));};
function LR(X,Y,it=500,lam=.01){const d=X[0].length;let w=new Array(d+1).fill(0);for(let k=0;k<it;k++){const g=new Array(d+1).fill(0);for(let j=0;j<X.length;j++){const z=w[0]+X[j].reduce((s,v,q)=>s+v*w[q+1],0),e=sg(z)-Y[j];g[0]+=e;X[j].forEach((v,q)=>g[q+1]+=e*v);}
 for(let q=0;q<=d;q++)w[q]-=.5*(g[q]/X.length+(q?lam*w[q]:0));}return x=>sg(w[0]+x.reduce((s,v,q)=>s+v*w[q+1],0));}
const favRows=R.map((o,i)=>{const a=o.at[240];if(!a||a.ya==null||a.na==null||!SPOT[i])return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<75||ask>93)return null;return{i,c,ask,y:o.up===c?1:0};}).filter(Boolean);
const readFor=(k,i,scale=1)=>V[k][i]>0&&SPOT[i]?Phi(L(SPOT[i]/R[i].strike)/Math.sqrt(V[k][i]*scale/60*660)):null;
const info=k=>{const rows=favRows.filter(r=>readFor(k,r.i)!=null&&readFor('cc',r.i)!=null);const tr=rows.filter(r=>r.i<cut),te=rows.filter(r=>r.i>=cut);
 const x=(r,kk)=>{const p=readFor(kk,r.i,FAC[kk]);return[lg(r.ask/100),lg(r.c?p:1-p)];};const m=LR(tr.map(r=>x(r,k)),tr.map(r=>r.y));
 return te.reduce((s,r)=>{const q=Math.min(.999,Math.max(.001,m(x(r,k))));return s-(r.y?L(q):L(1-q));},0)/te.length;};
{const rows=favRows.filter(r=>r.i>=cut),tr=favRows.filter(r=>r.i<cut);const m=LR(tr.map(r=>[lg(r.ask/100)]),tr.map(r=>r.y));
 console.log(`   price-only log-loss on newest 25% 75–93 favourites ${(rows.reduce((s,r)=>{const q=m([lg(r.ask/100)]);return s-(r.y?L(q):L(1-q));},0)/rows.length).toFixed(4)} (n=${rows.length})`);}
for(const k in EST){const e=(a,b)=>{const x=[];for(let i=a;i<b;i++)if(V[k][i]>0&&RV[i]>0)x.push(L(RV[i]/(V[k][i]/FAC[k]*1))**2);return x.reduce((s,v)=>s+v,0)/x.length;};
 console.log(`   ${k.padEnd(7)} ratio ${FAC[k].toFixed(3)} | err ${e(0,cut).toFixed(3)} / ${e(cut,n).toFixed(3)} | price+read log-loss ${info(k).toFixed(4)}`);}
console.log('  18a with the read from each estimator (Δ ¢/round vs 18a; whole | quarters | newest 25% | WF):');
const VAR={};
for(const k in EST){if(k==='cc')continue;for(const[tag,sc]of[['raw',1],['lvl',1/FAC[k]]]){
 const A=R.map((o,i)=>{const a=o.at[240];if(!a||!a.f)return null;const p=readFor(k,i,sc);return p==null?E18[i]:bet18(o,a,p);});VAR[`${k} ${tag}`]=A;report(`${k} ${tag}`,A);}}
// WF pick-best over all estimator variants
function pickWF(VS,label){const RUL=['none',...Object.keys(VS)],vr=r=>r==='none'?E18:VS[r];const pooled=[],picks=[];let tb=0;
 for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,a)).m;if(v>bv){bv=v;best=r;}}picks.push(`Q${qq+1} ${best}`);pooled.push(...DD(vr(best),E18,a,b));tb+=vr(best).slice(a,b).filter(Boolean).length;}
 const p=ms(pooled);console.log(`  ${label} WF pick-best: ${picks.join(', ')} → ${f(p.m)}±${p.se.toFixed(3)} (${(p.m/(p.se||1)).toFixed(1)} SE; ${tb} test bets)`);
 let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,cut)).m;if(v>bv){bv=v;best=r;}}const t=ms(DD(vr(best),E18,cut,n));
 console.log(`  ${label} 75/25 picked "${best}" (${f(bv)}) → newest 25% ${f(t.m)}±${t.se.toFixed(3)}; test bets ${vr(best).slice(cut).filter(Boolean).length}`);}
pickWF(VAR,'(A)');
// ---- (B) fat tails
function lgam(x){const c=[76.18009172947146,-86.50532032941677,24.01409824083091,-1.231739572450155,.1208650973866179e-2,-.5395239384953e-5];let y=x,t=x+5.5;t-=(x+.5)*Math.log(t);let s=1.000000000190015;for(const q of c)s+=q/++y;return -t+Math.log(2.5066282746310005*s/x);}
function betacf(a,b,x){let qab=a+b,qap=a+1,qam=a-1,c=1,d=1-qab*x/qap;if(Math.abs(d)<1e-30)d=1e-30;d=1/d;let h=d;for(let m=1;m<200;m++){const m2=2*m;let aa=m*(b-m)*x/((qam+m2)*(a+m2));d=1+aa*d;if(Math.abs(d)<1e-30)d=1e-30;c=1+aa/c;if(Math.abs(c)<1e-30)c=1e-30;d=1/d;h*=d*c;
 aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));d=1+aa*d;if(Math.abs(d)<1e-30)d=1e-30;c=1+aa/c;if(Math.abs(c)<1e-30)c=1e-30;d=1/d;const del=d*c;h*=del;if(Math.abs(del-1)<3e-12)break;}return h;}
function ibeta(a,b,x){if(x<=0)return 0;if(x>=1)return 1;const bt=Math.exp(lgam(a+b)-lgam(a)-lgam(b)+a*Math.log(x)+b*Math.log(1-x));return x<(a+1)/(a+b+2)?bt*betacf(a,b,x)/a:1-bt*betacf(b,a,1-x)/b;}
const tCDF=(t,nu)=>{const x=nu/(nu+t*t),p=.5*ibeta(nu/2,.5,x);return t>0?1-p:p;};
console.log(`  t check: tCDF(1,3)=${tCDF(1,3).toFixed(4)} (0.8045), tCDF(2,10)=${tCDF(2,10).toFixed(4)} (0.9633)`);
const Z=R.map((o,i)=>V.cc[i]>0&&SPOT[i]?L(SPOT[i]/o.strike)/Math.sqrt(V.cc[i]/60*660):null);
// standardised realised 11-minute move (Coinbase close 4:00 → 15:00) for the empirical version
const U=R.map((o,i)=>{const e=C[o.t+15*M-M]||C[o.t+14*M];if(!e||!SPOT[i]||!(V.cc[i]>0))return null;return L(e[4]/SPOT[i])/Math.sqrt(V.cc[i]*11);});
console.log('\n(B) fat-tailed read (Δ ¢/round vs 18a):');
const VB={};
for(const nu of [3,4,6,10]){const s=Math.sqrt(nu/(nu-2));const A=R.map((o,i)=>{const a=o.at[240];if(!a||!a.f)return null;if(Z[i]==null)return E18[i];return bet18(o,a,tCDF(Z[i]*s,nu));});VB[`t${nu}`]=A;report(`Student-t ν=${nu}`,A);}
// empirical: P(up)=P(U > −z) using U from rounds strictly before the test quarter (expanding); for the "whole" row use older 75%
const empA=(fitEnd)=>{const u=[];for(let i=0;i<fitEnd;i++)if(U[i]!=null)u.push(U[i]);u.sort((a,b)=>a-b);const cdf=x=>{let lo=0,hi=u.length;while(lo<hi){const m=(lo+hi)>>1;if(u[m]<x)lo=m+1;else hi=m;}return lo/u.length;};
 return R.map((o,i)=>{const a=o.at[240];if(!a||!a.f)return null;if(Z[i]==null)return E18[i];return bet18(o,a,Math.min(.999,Math.max(.001,1-cdf(-Z[i]))));});};
{const u=U.filter((x,i)=>x!=null&&i<cut);const m=u.reduce((s,v)=>s+v,0)/u.length,sd=Math.sqrt(u.reduce((s,v)=>s+(v-m)**2,0)/u.length),ku=u.reduce((s,v)=>s+((v-m)/sd)**4,0)/u.length;
 console.log(`  standardised 11-min move (older 75%): mean ${m.toFixed(3)} sd ${sd.toFixed(3)} kurtosis ${ku.toFixed(2)} (normal 3); |U|>2: ${(u.filter(v=>Math.abs(v)>2).length/u.length*100).toFixed(1)}% (normal 4.6%), >3: ${(u.filter(v=>Math.abs(v)>3).length/u.length*100).toFixed(2)}% (0.27%)`);}
{const A=empA(cut);VB.emp=A;report('empirical (older 75%)',A);
 // proper expanding WF for empirical: refit at each quarter start
 const wf=[];let tb=0;for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);const X=empA(a);wf.push(...DD(X,E18,a,b));tb+=X.slice(a,b).filter(Boolean).length;}const w=ms(wf);console.log(`   empirical refit per quarter, always on: ${f(w.m)}±${w.se.toFixed(3)} (${tb} test bets)`);}
pickWF(VB,'(B)');
// ---- (C) forward check of open leads (rounds after Dec 2 23:15 UTC)
const F2=Date.UTC(2026,11,2,23,15),Fs=Date.UTC(2026,10,28,23,0),F1=Date.UTC(2026,11,2,11,15);
const utcW=i=>{const h=new Date(R[i].t).getUTCHours();return h===23||h===0;};
const lr1=t=>{const c=C[t],p=C[t-M];return c&&p?L(c[4]/p[4]):null;};
function sig(o,w){const e=o.t+3*M;const v=[];for(let k=0;k<w;k++){const r=lr1(e-k*M);if(r!=null)v.push(r);}if(v.length<w*.7)return null;const m=v.reduce((s,x)=>s+x,0)/v.length;return Math.sqrt(v.reduce((s,x)=>s+(x-m)**2,0)/(v.length-1));}
const SW=R.map(o=>Object.fromEntries([15,30,60,120,240].map(w=>[w,sig(o,w)])));
const cons=R.map((o,i)=>{const a=o.at[240];if(!a||!a.f||!E18[i])return false;const b=rule(a.pu,a);if(!b)return false;for(const w of [15,30,120,240]){const s=SW[i];if(!s[60]||!s[w])continue;const b2=rule(Phi(iPhi(a.pu)*s[60]/s[w]),a);if(!b2||b2.c!==b.c)return false;}return true;});
const keys=Object.keys(C).map(Number).sort((a,b)=>a-b),CL=keys.map(k=>C[k][4]),idx=new Map(keys.map((k,j)=>[k,j]));
const tr3=R.map((o,i)=>{const e=o.t+3*M,j=idx.get(e);if(j==null||!E18[i]||!SW[i][60])return null;const j0=idx.get(e-3*1440*M);if(j0==null)return null;const tz=L(CL[j]/CL[j0])/(SW[i][60]*Math.sqrt(3*1440));return E18[i].c?tz:-tz;});
const tv=tr3.filter((x,i)=>x!=null&&i<cut).sort((a,b)=>a-b),t2=tv[Math.floor(tv.length*2/3)];
const fw=(t0,pred)=>E18.filter((e,i)=>e&&R[i].t>=t0&&pred(i));
console.log(`\n(C) forward since Dec 2 23:15 UTC: rounds ${R.filter(o=>o.t>=F2).length}, 18a bets ${J(stat(fw(F2,()=>true)))}`);
console.log(`   23–01 UTC bets (would be skipped): since Dec 2 23:15 ${J(stat(fw(F2,utcW)))}; since Nov 28 23:00 ${J(stat(fw(Fs,utcW)))}`);
console.log(`   consensus bets (would be 2×): since Dec 2 23:15 ${J(stat(fw(F2,i=>cons[i])))}; non-consensus ${J(stat(fw(F2,i=>!cons[i])))}; since Dec 2 11:15 ${J(stat(fw(F1,i=>cons[i])))}`);
console.log(`   trend3d-high bets (cut ${t2.toFixed(2)}, would be 2×): since Dec 2 23:15 ${J(stat(fw(F2,i=>tr3[i]!=null&&tr3[i]>=t2)))}; rest ${J(stat(fw(F2,i=>!(tr3[i]!=null&&tr3[i]>=t2))))}`);
