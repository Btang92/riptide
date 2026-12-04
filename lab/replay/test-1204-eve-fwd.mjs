// Dec 4 eve: forward cut moved to Dec 4 11:15 UTC.
// Dec 4: copy of test-1203-eve.mjs with forward cuts moved to Dec 3 23:15 UTC and Nov 28 23:00 UTC (part C only matters).
// Dec 3 evening. Live = 2026-11-18a (4:00 lock, 75–90 rule m=3 + 91–93 favourite add-on, all hours).
// (A) VOL-FORECAST TILT (new; the morning found ewma15 forecasts the rest-of-round vol best but did not help as the read's σ).
//     Use it only to choose which 18a bets to skip / double: X = forecast rest-of-round variance ÷ the read's σ60² (ratio
//     >1 = more movement ahead than the read assumes → late-flip / turn risk). Forms: ewma15/cc ratio, and a regression
//     forecast (log RV ~ log cc + log ewma15 + log parkinson, fit on older rounds only). Rules: skip high tercile, 2× low
//     tercile, both; inverse direction too. Terciles and on/off from older rounds only (expanding WF).
// (B) VOL-OF-VOL (new): sd of log σ over the last 16 non-overlapping 15-min blocks (4 h) before 3:00 — an unstable
//     vol regime may make the 4:00 read's σ unreliable. Same rules.
// (C) Forward check (rounds after Dec 3 11:15 UTC, and after Dec 2 23:15) of the three open leads.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d);
const ms=d=>{if(!d.length)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0,n:d.length};};
const side=(a,c)=>c?a.ya:a.na,n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)],cut=Math.floor(n*.75),M=60000,L=Math.log;
const Phi=x=>{const t=1/(1+.2316419*Math.abs(x)),d=.3989423*Math.exp(-x*x/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-p:p;};
const iPhi=p=>{p=Math.min(.9999,Math.max(.0001,p));let lo=-6,hi=6;for(let k=0;k<60;k++){const m=(lo+hi)/2;if(Phi(m)<p)lo=m;else hi=m;}return(lo+hi)/2;};
function rule(pu,a,m=3){if(pu==null||a.ya==null||a.na==null)return null;const c=pu>=.5?1:0,ask=side(a,c);if(ask<75||ask>90)return null;
 if(Math.max(pu,1-pu)*100-ask-feeP(ask)<m)return null;return{c,ask};}
function fav9193(o,a,pu){if(a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<91||ask>93)return null;if(pu!=null&&(pu>=.5?1:0)!==c)return null;return{c,ask};}
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const E18=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;return mk(o,rule(a.pu,a)||fav9193(o,a,a.pu));});
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${J(stat(E18.filter(Boolean)))}`);
// ---- features at the 4:00 lock
const cand=o=>{const e=o.t+240000-M,out=[];for(let i=60;i>=0;i--){const x=C[e-i*M];if(x)out.push(x);}return out.length>=40?out:null;};
const cc=c=>{let v=0;for(let i=1;i<c.length;i++){const z=L(c[i][4]/c[i-1][4]);v+=z*z;}return v/(c.length-1);};
const park=c=>{let v=0;for(let i=1;i<c.length;i++){const z=L(c[i][2]/c[i][1]);v+=z*z/(4*Math.LN2);}return v/(c.length-1);};
const ewma=(c,h)=>{let v=0,w=0;const lam=Math.pow(.5,1/h);for(let i=c.length-1,k=0;i>=1;i--,k++){const z=L(c[i][4]/c[i-1][4]);const wt=Math.pow(lam,k);v+=wt*z*z;w+=wt;}return v/w;};
const lr1=t=>{const c=C[t],p=C[t-M];return c&&p?L(c[4]/p[4]):null;};
function vov(o){const e=o.t+3*M,ls=[];for(let b=0;b<16;b++){let s=0,k=0;for(let j=0;j<15;j++){const r=lr1(e-(b*15+j)*M);if(r!=null){s+=r*r;k++;}}if(k>=10&&s>0)ls.push(.5*L(s/k));}
 if(ls.length<12)return null;const m=ls.reduce((a,b)=>a+b,0)/ls.length;return Math.sqrt(ls.reduce((a,b)=>a+(b-m)**2,0)/(ls.length-1));}
const F=R.map((o,i)=>{const c=cand(o);if(!c)return null;const v=cc(c),p=park(c),e=ewma(c,15);if(!(v>0&&p>0&&e>0))return null;
 let s=0,m=0;for(let j=4;j<15;j++){const a=C[o.t+j*M],b=C[o.t+(j+1)*M];if(a&&b){const z=L(b[4]/a[4]);s+=z*z;m++;}}
 return{cc:v,pk:p,ew:e,r15:e/v,vv:vov(o),rv:m>=9&&s>0?s/m:null};});
// regression forecast of log(RV/cc) on [log(ew/cc), log(pk/cc)] fit on rounds [0,end)
function fitFr(end){const X=[],Y=[];for(let i=0;i<end;i++){const q=F[i];if(!q||!q.rv)continue;X.push([1,L(q.ew/q.cc),L(q.pk/q.cc)]);Y.push(L(q.rv/q.cc));}
 const A=[[0,0,0],[0,0,0],[0,0,0]],b=[0,0,0];X.forEach((x,k)=>{for(let r=0;r<3;r++){b[r]+=x[r]*Y[k];for(let s=0;s<3;s++)A[r][s]+=x[r]*x[s];}});
 // solve 3x3
 const M3=A.map((r,k)=>[...r,b[k]]);for(let c=0;c<3;c++){let p=c;for(let r=c+1;r<3;r++)if(Math.abs(M3[r][c])>Math.abs(M3[p][c]))p=r;[M3[c],M3[p]]=[M3[p],M3[c]];for(let r=0;r<3;r++)if(r!==c){const fc=M3[r][c]/M3[c][c];for(let s=c;s<4;s++)M3[r][s]-=fc*M3[c][s];}}
 const w=M3.map((r,k)=>r[3]/r[k]);return i=>{const q=F[i];return q?w[0]+w[1]*L(q.ew/q.cc)+w[2]*L(q.pk/q.cc):null;};}
{const fr=fitFr(cut);console.log(`regression on older 75%: forecast vs actual log(RV/cc) corr on newest 25% = ${(()=>{const a=[],b=[];for(let i=cut;i<n;i++){const q=F[i];if(q&&q.rv){a.push(fr(i));b.push(L(q.rv/q.cc));}}const ma=a.reduce((s,v)=>s+v,0)/a.length,mb=b.reduce((s,v)=>s+v,0)/b.length;let sab=0,saa=0,sbb=0;a.forEach((v,k)=>{sab+=(v-ma)*(b[k]-mb);saa+=(v-ma)**2;sbb+=(b[k]-mb)**2;});return(sab/Math.sqrt(saa*sbb)).toFixed(3);})()}`);}
const VARS={
 r15:end=>i=>F[i]?L(F[i].r15):null,
 fr:end=>fitFr(end),
 vov:end=>i=>F[i]&&F[i].vv!=null?F[i].vv:null,
};
// terciles of X over 18a bets in [0,end)
const terc=(X,end)=>{const v=[];for(let i=0;i<end;i++)if(E18[i]&&X(i)!=null)v.push(X(i));v.sort((a,b)=>a-b);return[v[Math.floor(v.length/3)],v[Math.floor(v.length*2/3)]];};
const RULES={skipHi:(g)=>g===2?0:1,x2Lo:(g)=>g===0?2:1,both:(g)=>g===2?0:g===0?2:1,skipLo:(g)=>g===0?0:1,x2Hi:(g)=>g===2?2:1,inv:(g)=>g===0?0:g===2?2:1};
const apply=(X,th,rf)=>E18.map((e,i)=>{if(!e)return null;const x=X(i);if(x==null)return e;const g=x<th[0]?0:x<th[1]?1:2,k=rf(g);return k===0?null:k===1?e:{...e,pnl:e.pnl*k};});
for(const[vn,mkX]of Object.entries(VARS)){
 const X=mkX(cut),th=terc(X,cut);
 console.log(`\n(${vn}) terciles on older-75% 18a bets: ${th.map(v=>v.toFixed(3)).join(' / ')}`);
 for(const[lab,a,b]of[['older 75%',0,cut],['newest 25%',cut,n]]){const g=[0,1,2].map(k=>E18.filter((e,i)=>e&&i>=a&&i<b&&X(i)!=null&&(X(i)<th[0]?0:X(i)<th[1]?1:2)===k));
  console.log(`   ${lab}: low ${J(stat(g[0]))} | mid ${J(stat(g[1]))} | high ${J(stat(g[2]))}`);}
 // late-flip / turned-early rate by tercile (loss share)
 const VS={};
 for(const[rn,rf]of Object.entries(RULES)){
  const A=apply(X,th,rf);VS[rn]=null;
  const d=ms(DD(A,E18,0,n)),q=[0,1,2,3].map(k=>{const[a,b]=Qs(k);return f(ms(DD(A,E18,a,b)).m,2);}).join('/'),l=ms(DD(A,E18,cut,n));
  // expanding WF: thresholds + fit from rounds before each test quarter; on only if positive there
  const wf=[],wfa=[];let tb=0;for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);const Xq=mkX(a),tq=terc(Xq,a),Aq=apply(Xq,tq,rf);const on=ms(DD(Aq,E18,0,a)).m>0;wfa.push(...DD(Aq,E18,a,b));const S=on?Aq:E18;wf.push(...DD(S,E18,a,b));tb+=S.slice(a,b).filter(Boolean).length;}
  const w=ms(wf),wa=ms(wfa);
  console.log(`   ${rn.padEnd(7)} Δ ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) | ${q} | new25 ${f(l.m)}±${l.se.toFixed(3)} | WF gated ${f(w.m)}±${w.se.toFixed(3)} | WF always ${f(wa.m)}±${wa.se.toFixed(3)} (${tb} test bets)`);
 }
}
// (C) forward check of open leads
const F2=Date.UTC(2026,10,28,23,0),F3=Date.UTC(2026,11,4,11,15);
const utcW=i=>{const h=new Date(R[i].t).getUTCHours();return h===23||h===0;};
function sig(o,w){const e=o.t+3*M;const v=[];for(let k=0;k<w;k++){const r=lr1(e-k*M);if(r!=null)v.push(r);}if(v.length<w*.7)return null;const m=v.reduce((s,x)=>s+x,0)/v.length;return Math.sqrt(v.reduce((s,x)=>s+(x-m)**2,0)/(v.length-1));}
const SW=R.map(o=>Object.fromEntries([15,30,60,120,240].map(w=>[w,sig(o,w)])));
const cons=R.map((o,i)=>{const a=o.at[240];if(!a||!a.f||!E18[i])return false;const b=rule(a.pu,a);if(!b)return false;for(const w of [15,30,120,240]){const s=SW[i];if(!s[60]||!s[w])continue;const b2=rule(Phi(iPhi(a.pu)*s[60]/s[w]),a);if(!b2||b2.c!==b.c)return false;}return true;});
const keys=Object.keys(C).map(Number).sort((a,b)=>a-b),CL=keys.map(k=>C[k][4]),idx=new Map(keys.map((k,j)=>[k,j]));
const tr3=R.map((o,i)=>{const e=o.t+3*M,j=idx.get(e);if(j==null||!E18[i]||!SW[i][60])return null;const j0=idx.get(e-3*1440*M);if(j0==null)return null;const tz=L(CL[j]/CL[j0])/(SW[i][60]*Math.sqrt(3*1440));return E18[i].c?tz:-tz;});
const tv=tr3.filter((x,i)=>x!=null&&i<cut).sort((a,b)=>a-b),t2=tv[Math.floor(tv.length*2/3)];
const fw=(t0,pred)=>E18.filter((e,i)=>e&&R[i].t>=t0&&pred(i));
for(const[lab,t0]of[['since Dec 4 11:15',F3],['since Nov 28 23:00',F2]]){
 console.log(`\n(C) forward ${lab} UTC: rounds ${R.filter(o=>o.t>=t0).length}, 18a bets ${J(stat(fw(t0,()=>true)))}`);
 console.log(`   23–01 UTC bets ${J(stat(fw(t0,utcW)))}; consensus ${J(stat(fw(t0,i=>cons[i])))} vs non ${J(stat(fw(t0,i=>!cons[i])))}; trend3d-high (cut ${t2.toFixed(2)}) ${J(stat(fw(t0,i=>tr3[i]!=null&&tr3[i]>=t2)))} vs rest ${J(stat(fw(t0,i=>!(tr3[i]!=null&&tr3[i]>=t2))))}`);
}
