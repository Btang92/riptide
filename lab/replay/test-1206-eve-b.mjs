// Dec 6 evening (B2): robustness of the accel4 lead from test-1206-eve.mjs (2× 18a stake when the 0:00→4:00 move toward our side
// accelerated vs the 4 min before the open). Checks: per quarter, nearby windows (3/5/6 min), cut points, and the same split on
// a wider base (every Kalshi favourite priced 75–93¢ at 4:00, read ignored) to see if it carries information beyond the price.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),M=60000,L=Math.log,n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)];
const ms=d=>{const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length)};};
const side=(a,c)=>c?a.ya:a.na;
function rule(pu,a,m=3){if(pu==null||a.ya==null||a.na==null)return null;const c=pu>=.5?1:0,ask=side(a,c);if(ask<75||ask>90)return null;const e=Math.max(pu,1-pu)*100-ask-feeP(ask);if(e<m)return null;return{c,ask};}
function fav9193(a,pu){if(a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<91||ask>93)return null;if(pu!=null&&(pu>=.5?1:0)!==c)return null;return{c,ask};}
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const E18=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;return mk(o,rule(a.pu,a)||fav9193(a,a.pu));});
const FAV=R.map(o=>{const a=o.at[240];if(!a||a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<75||ask>93)return null;return mk(o,{c,ask});});
const cl=t=>{const x=C[t];return x?x[4]:null;};
function sig1(o){const e=o.t+3*M,v=[];for(let k=0;k<60;k++){const a=cl(e-k*M),b=cl(e-(k+1)*M);if(a&&b)v.push(L(a/b));}if(v.length<40)return null;return Math.sqrt(v.reduce((s,x)=>s+x*x,0)/v.length);}
const acc=(o,c,W,s1)=>{const end=o.t+3*M;const a=cl(end),b=cl(end-W*M),d=cl(end-2*W*M);if(!a||!b||!d||!s1)return null;const x=(L(a/b)-L(b/d))/(s1*Math.sqrt(W));return c?x:-x;};
// in-round-anchored version: in-round move (open→4:00) vs pre-open move of same length
const accR=(o,c,s1)=>{const a=cl(o.t+3*M),b=cl(o.t-M),d=cl(o.t-5*M);if(!a||!b||!d||!s1)return null;const x=(L(a/b)-L(b/d))/(s1*2);return c?x:-x;};
const S1=R.map(o=>sig1(o));
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
const q=(X,base,end,p)=>{const v=[];for(let i=0;i<end;i++)if(base[i]&&X[i]!=null)v.push(X[i]);v.sort((a,b)=>a-b);return v[Math.floor(v.length*p)];};
function study(name,base,X){
 console.log(`\n[${name}] base ${J(stat(base.filter(Boolean)))}`);
 for(let k=0;k<4;k++){const[a,b]=Qs(k);const th=q(X,base,n,2/3);
  console.log(`  Q${k+1}: top third ${J(stat(base.filter((e,i)=>e&&i>=a&&i<b&&X[i]!=null&&X[i]>=th)))} | rest ${J(stat(base.filter((e,i)=>e&&i>=a&&i<b&&X[i]!=null&&X[i]<th)))}`);}
 for(const p of[.5,.6,2/3,.75,.8]){const wf=[];for(let k=1;k<4;k++){const[a,b]=Qs(k);const th=q(X,base,a,p);const A=base.map((e,i)=>e&&X[i]!=null&&X[i]>=th?{...e,pnl:e.pnl*2}:e);wf.push(...DD(A,base,a,b));}
  const w=ms(wf);console.log(`  2× top ${(100-p*100).toFixed(0)}%: WF(Q2–4, causal cut) ${f(w.m)}±${w.se.toFixed(3)} (${(w.m/w.se).toFixed(1)} SE)`);}
}
for(const W of[3,4,5,6,8]){const X=R.map((o,i)=>E18[i]?acc(o,E18[i].c,W,S1[i]):null);study(`18a accel${W}`,E18,X);}
study('18a accel in-round anchored',E18,R.map((o,i)=>E18[i]?accR(o,E18[i].c,S1[i]):null));
{const X=R.map((o,i)=>FAV[i]?acc(o,FAV[i].c,4,S1[i]):null);study('ALL favourites 75–93 at 4:00, accel4',FAV,X);}
// does accel4 just proxy distance/strength? correlation with read edge and with in-round move
{const X=R.map((o,i)=>E18[i]?acc(o,E18[i].c,4,S1[i]):null);const mv=R.map((o,i)=>{if(!E18[i]||!S1[i])return null;const a=cl(o.t+3*M),b=cl(o.t-M);if(!a||!b)return null;const x=L(a/b)/(S1[i]*2);return E18[i].c?x:-x;});
 const pr=[];for(let i=0;i<n;i++)if(X[i]!=null&&mv[i]!=null)pr.push([X[i],mv[i]]);const mx=pr.reduce((s,p)=>s+p[0],0)/pr.length,my=pr.reduce((s,p)=>s+p[1],0)/pr.length;
 const cv=pr.reduce((s,p)=>s+(p[0]-mx)*(p[1]-my),0),vx=pr.reduce((s,p)=>s+(p[0]-mx)**2,0),vy=pr.reduce((s,p)=>s+(p[1]-my)**2,0);console.log(`\ncorr(accel4, last-4-min move toward us) = ${(cv/Math.sqrt(vx*vy)).toFixed(2)}`);
 const thm=q(mv,E18,n,2/3);for(let k=0;k<4;k++){const[a,b]=Qs(k);console.log(`  Q${k+1} last-4-min move top third ${J(stat(E18.filter((e,i)=>e&&i>=a&&i<b&&mv[i]!=null&&mv[i]>=thm)))}`);}
 for(const p of[2/3]){const wf=[];for(let k=1;k<4;k++){const[a,b]=Qs(k);const th=q(mv,E18,a,p);const A=E18.map((e,i)=>e&&mv[i]!=null&&mv[i]>=th?{...e,pnl:e.pnl*2}:e);wf.push(...DD(A,E18,a,b));}const w=ms(wf);console.log(`  2× top third of plain last-4-min move: WF ${f(w.m)}±${w.se.toFixed(3)} (${(w.m/w.se).toFixed(1)} SE)`);}}
