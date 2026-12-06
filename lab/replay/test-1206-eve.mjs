// Dec 6 evening. Live = 2026-11-18a (4:00 lock, 75–90 rule m=3 + 91–93 favourite add-on, all hours).
// (A) PATH EFFICIENCY (Kaufman efficiency ratio) of the last 15/30/60 one-minute moves into the 4:00 lock, signed toward our side:
//     net move ÷ sum of |1-min moves| (clean trend toward us = near +1, choppy = near 0). Aimed at calls that turn against us by 5:00
//     (a choppy approach may mean the move is noise). Never tested: earlier choppiness work (test-hard) only split Kalshi favourites.
// (B) MOMENTUM ACCELERATION into the lock: the in-round move 0:00→4:00 minus the 4 minutes before the open (accel4), and the last
//     8 min minus the 8 before (accel8), in σ1 units toward our side; plus RETRACE = how far spot at 4:00 has given back from the
//     best in-round level toward our side (σ1 units). Decelerating/retracing moves are the candidate “turns early” losses.
//     All: skip / 2× by causal tercile, fixed (older 75% → newest 25%) and expanding WF Q2–Q4, same framework as test-1206.mjs.
// (C) Forward check of open leads after Dec 6 11:15 UTC (and since Nov 28 23:00).
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),M=60000,L=Math.log;
const ms=d=>{if(!d.length)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0,n:d.length};};
const side=(a,c)=>c?a.ya:a.na,n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)],cut=Math.floor(n*.75);
const Phi=x=>{const t=1/(1+.2316419*Math.abs(x)),d=.3989423*Math.exp(-x*x/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-p:p;};
const iPhi=p=>{p=Math.min(.9999,Math.max(.0001,p));let lo=-6,hi=6;for(let k=0;k<60;k++){const m=(lo+hi)/2;if(Phi(m)<p)lo=m;else hi=m;}return(lo+hi)/2;};
function rule(pu,a,m=3){if(pu==null||a.ya==null||a.na==null)return null;const c=pu>=.5?1:0,ask=side(a,c);if(ask<75||ask>90)return null;
 const e=Math.max(pu,1-pu)*100-ask-feeP(ask);if(e<m)return null;return{c,ask,part:'band'};}
function fav9193(o,a,pu){if(a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<91||ask>93)return null;if(pu!=null&&(pu>=.5?1:0)!==c)return null;return{c,ask,part:'add'};}
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,part:b.part,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const E18=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;return mk(o,rule(a.pu,a)||fav9193(o,a,a.pu));});
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
const st=A=>J(stat(A.filter(Boolean)));
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${st(E18)} (band ${st(E18.filter(e=>e&&e.part==='band'))}, add ${st(E18.filter(e=>e&&e.part==='add'))})`);
for(let q=0;q<4;q++){const[a,b]=Qs(q);console.log(`   Q${q+1} 18a ${st(E18.slice(a,b))}`);}

function sig1(o){const e=o.t+3*M,v=[];for(let k=0;k<60;k++){const a=C[e-k*M],b=C[e-(k+1)*M];if(a&&b)v.push(L(a[4]/b[4]));}if(v.length<40)return null;return Math.sqrt(v.reduce((s,x)=>s+x*x,0)/v.length);}
const sp=o=>{const x=C[o.t+3*M];return x?x[4]:null;};
const S1=R.map((o,i)=>E18[i]?sig1(o):null);
// prior window [t-W, t) high/low
function prior(o,W){let hi=-1e18,lo=1e18,k=0,op=null,cl=null;for(let j=W;j>=1;j--){const x=C[o.t-j*M];if(!x)continue;k++;if(op==null)op=x[3];cl=x[4];hi=Math.max(hi,x[2]);lo=Math.min(lo,x[1]);}
 if(k<W*.7)return null;return{hi,lo,op,cl};}
const VARS={};
const cl=t=>{const x=C[t];return x?x[4]:null;};
for(const W of[15,30,60])VARS["er"+W]=R.map((o,i)=>{const e=E18[i];if(!e)return null;const end=o.t+3*M;let path=0,k=0;for(let j=0;j<W;j++){const a=cl(end-j*M),b=cl(end-(j+1)*M);if(a&&b){path+=Math.abs(L(a/b));k++;}}
 const a=cl(end),b=cl(end-W*M);if(!a||!b||k<W*.8||path<=0)return null;const er=L(a/b)/path;return e.c?er:-er;});
for(const W of[4,8])VARS["accel"+W]=R.map((o,i)=>{const e=E18[i];if(!e||!S1[i])return null;const end=o.t+3*M;const a=cl(end),b=cl(end-W*M),c=cl(end-2*W*M);if(!a||!b||!c)return null;
 const x=(L(a/b)-L(b/c))/(S1[i]*Math.sqrt(W));return e.c?x:-x;});
VARS.retrace=R.map((o,i)=>{const e=E18[i];if(!e||!S1[i])return null;let best=null;for(let j=0;j<4;j++){const x=C[o.t+j*M];if(!x)return null;best=best==null?(e.c?x[2]:x[1]):(e.c?Math.max(best,x[2]):Math.min(best,x[1]));}
 const s=sp(o);if(!s)return null;return Math.abs(L(best/s))/S1[i];});
const terc=(X,end)=>{const v=[];for(let i=0;i<end;i++)if(E18[i]&&X[i]!=null)v.push(X[i]);v.sort((a,b)=>a-b);return[v[Math.floor(v.length/3)],v[Math.floor(v.length*2/3)]];};
const grp=(x,th)=>x<th[0]?0:x<th[1]?1:2;
const RULES={skipHi:g=>g===2?0:1,skipLo:g=>g===0?0:1,x2Hi:g=>g===2?2:1,x2Lo:g=>g===0?2:1,skipLo_x2Hi:g=>g===0?0:g===2?2:1,skipHi_x2Lo:g=>g===2?0:g===0?2:1};
const apply=(X,th,rf)=>E18.map((e,i)=>{if(!e||X[i]==null)return e;const k=rf(grp(X[i],th));return k===0?null:k===1?e:{...e,pnl:e.pnl*k};});
const res=[];
for(const[vn,X]of Object.entries(VARS)){const th=terc(X,cut);console.log(`\n(${vn}) coverage ${E18.filter((e,i)=>e&&X[i]!=null).length}; terciles (older) ${th.map(v=>v.toFixed(3)).join('/')}`);
 for(const[lab,a,b]of[['older 75%',0,cut],['newest 25%',cut,n]])console.log(`   ${lab}: `+[0,1,2].map(q=>`${['low','mid','high'][q]} ${J(stat(E18.filter((e,i)=>e&&i>=a&&i<b&&X[i]!=null&&grp(X[i],th)===q)))}`).join(' | '));
 if(vn.startsWith('brk')){for(const[lab,a,b]of[['older',0,cut],['new25',cut,n]])console.log(`   ${lab} outside(>0) ${J(stat(E18.filter((e,i)=>e&&i>=a&&i<b&&X[i]!=null&&X[i]>0)))} inside(≤0) ${J(stat(E18.filter((e,i)=>e&&i>=a&&i<b&&X[i]!=null&&X[i]<=0)))}`);}
 for(const[rn,rf]of Object.entries(RULES)){const d=ms(DD(apply(X,terc(X,n),rf),E18,0,n));
  const wf=[];let tb=0;for(let q=1;q<4;q++){const[a,b]=Qs(q);const Aq=apply(X,terc(X,a),rf);const on=ms(DD(Aq,E18,0,a)).m>0;const S=on?Aq:E18;wf.push(...DD(S,E18,a,b));tb+=S.slice(a,b).filter(Boolean).length;}
  const w=ms(wf),l=ms(DD(apply(X,th,rf),E18,cut,n));res.push({vn,rn,w:w.m,wse:w.se,l:l.m,lse:l.se,tb});
  console.log(`   ${rn.padEnd(12)} whole Δ ${f(d.m)}±${d.se.toFixed(3)} | new25 (fixed on older) ${f(l.m)}±${l.se.toFixed(3)} | WF gated ${f(w.m)}±${w.se.toFixed(3)} (${(w.m/(w.se||1)).toFixed(1)} SE, ${tb} test bets)`);}}
res.sort((a,b)=>b.w/(b.wse||1)-a.w/(a.wse||1));console.log('\ntop 6 by WF SE:');for(const r of res.slice(0,6))console.log(`   ${r.vn}/${r.rn}: WF ${f(r.w)}±${r.wse.toFixed(3)} (${(r.w/(r.wse||1)).toFixed(1)} SE, ${r.tb}) | new25 ${f(r.l)}±${r.lse.toFixed(3)}`);
console.log(`variants: ${res.length}`);
{let s=[];for(let r=0;r<300;r++){const A2=E18.map(e=>e&&Math.random()<1/3?{...e,pnl:e.pnl*2}:e);s.push(ms(DD(A2,E18,Qs(1)[0],n)).m);}s.sort((a,b)=>a-b);
 console.log(`   random-third 2× on Q2–Q4: mean ${f(s.reduce((a,b)=>a+b,0)/s.length)}, 95th pct ${f(s[Math.floor(s.length*.95)])} ¢/round`);}

// ---------- (C) forward check of open leads
const lr1=t=>{const c=C[t],p=C[t-M];return c&&p?L(c[4]/p[4]):null;};
const F2=Date.UTC(2026,10,28,23,0),F3=Date.UTC(2026,11,6,11,15);
const utcW=i=>{const h=new Date(R[i].t).getUTCHours();return h===23||h===0;};
function sg(o,w){const e=o.t+3*M;const v=[];for(let k=0;k<w;k++){const r=lr1(e-k*M);if(r!=null)v.push(r);}if(v.length<w*.7)return null;const m=v.reduce((s,x)=>s+x,0)/v.length;return Math.sqrt(v.reduce((s,x)=>s+(x-m)**2,0)/(v.length-1));}
const SW=R.map((o,i)=>E18[i]?Object.fromEntries([15,30,60,120,240].map(w=>[w,sg(o,w)])):null);
const cons=R.map((o,i)=>{const a=o.at[240];if(!a||!a.f||!E18[i])return false;const b=rule(a.pu,a);if(!b)return false;for(const w of [15,30,120,240]){const s=SW[i];if(!s[60]||!s[w])continue;const b2=rule(Phi(iPhi(a.pu)*s[60]/s[w]),a);if(!b2||b2.c!==b.c)return false;}return true;});
const tr3=R.map((o,i)=>{if(!E18[i]||!SW[i][60])return null;const a=C[o.t+3*M],b=C[o.t+3*M-3*1440*M];if(!a||!b)return null;const tz=L(a[4]/b[4])/(SW[i][60]*Math.sqrt(3*1440));return E18[i].c?tz:-tz;});
const tv=tr3.filter((x,i)=>x!=null&&i<cut).sort((a,b)=>a-b),t2=tv[Math.floor(tv.length*2/3)];
const fw=(t0,pred)=>E18.filter((e,i)=>e&&R[i].t>=t0&&pred(i));
for(const[lab,t0]of[['since Dec 6 11:15',F3],['since Nov 28 23:00',F2]]){
 console.log(`\n(C) forward ${lab} UTC: rounds ${R.filter(o=>o.t>=t0).length}, 18a bets ${J(stat(fw(t0,()=>true)))}`);
 console.log(`   23–01 UTC ${J(stat(fw(t0,utcW)))}; consensus ${J(stat(fw(t0,i=>cons[i])))} vs non ${J(stat(fw(t0,i=>!cons[i])))}; trend3d-high (cut ${t2.toFixed(2)}) ${J(stat(fw(t0,i=>tr3[i]!=null&&tr3[i]>=t2)))} vs rest ${J(stat(fw(t0,i=>!(tr3[i]!=null&&tr3[i]>=t2))))}; UP ${J(stat(fw(t0,i=>E18[i].c===1)))} DOWN ${J(stat(fw(t0,i=>E18[i].c===0)))}`);
 for(const e of fw(t0,()=>true).filter(e=>e.t>=F3))console.log('   ',new Date(e.t).toISOString().slice(5,16),e.c?'UP':'DOWN',e.ask,e.part,e.won?'WON':'LOST');
}
