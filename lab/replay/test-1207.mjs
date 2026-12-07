// (template header from test-1206-eve.mjs)
// Dec 7 morning. Live = 2026-11-18a (4:00 lock, 75–90 rule m=3 + 91–93 favourite add-on, all hours).
// (A) SESSION-OPEN ANCHORS: where spot sits at the 4:00 lock vs today's UTC daily open (00:00 UTC), today's ET midnight open
//     and this week's open (Mon 00:00 UTC), signed toward our side, in σ1·√minutes units. Daily/weekly open are widely watched
//     levels ("is the day green?"); never tested (earlier anchors were prev-day high/low and round numbers).
// (B) DAILY RANGE EXHAUSTION: today's UTC high−low so far ÷ median of the previous 14 full UTC-day ranges (has the day already
//     used up its usual move?), and spot's position inside today's range toward our side.
//     All: skip / 2× by causal tercile, fixed (older 75% → newest 25%) and expanding WF Q2–Q4, same framework as test-1206-eve.mjs.
// (C) Forward check of open leads after Dec 6 23:15 UTC (accel4 top third, 23–01 UTC, consensus, trend3d) and since Nov 28 23:00.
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
function prior(o,W){let hi=-1e18,lo=1e18,k=0,op=null,cl=null;for(let j=W;j>=1;j--){const x=C[o.t-j*M];if(!x)continue;k++;if(op==null)op=x[3];cl=x[4];hi=Math.max(hi,x[2]);lo=Math.min(lo,x[1]);}
 if(k<W*.7)return null;return{hi,lo,op,cl};}
import {et} from './lib.mjs';
const VARS={};
const cl=t=>{const x=C[t];return x?x[4]:null;};
const D=864e5;
const anchorZ=(o,i,t0)=>{const e=E18[i];if(!e||!S1[i])return null;const x=C[t0];const s=cl(o.t+3*M);if(!x||!s)return null;const mins=(o.t+4*M-t0)/M;if(mins<5)return null;const z=L(s/x[3])/(S1[i]*Math.sqrt(mins));return e.c?z:-z;};
VARS.dayUTC=R.map((o,i)=>anchorZ(o,i,Math.floor(o.t/D)*D));
VARS.dayET=R.map((o,i)=>{const p=et(o.t);return anchorZ(o,i,o.t-((p.h*60+p.mi)*60+p.s)*1000);});
VARS.weekUTC=R.map((o,i)=>{const d0=Math.floor(o.t/D)*D,wd=(new Date(d0).getUTCDay()+6)%7;return anchorZ(o,i,d0-wd*D);});
// daily ranges
const DR={};for(const k in C){const t=+k,d=Math.floor(t/D)*D,x=C[k];const r=DR[d]||(DR[d]={hi:-1e18,lo:1e18,n:0});r.hi=Math.max(r.hi,x[2]);r.lo=Math.min(r.lo,x[1]);r.n++;}
const medPrev=d0=>{const v=[];for(let k=1;k<=14;k++){const r=DR[d0-k*D];if(r&&r.n>1300)v.push(L(r.hi/r.lo));}if(v.length<7)return null;v.sort((a,b)=>a-b);return v[Math.floor(v.length/2)];};
const today=o=>{const d0=Math.floor(o.t/D)*D;let hi=-1e18,lo=1e18,k=0;for(let t=d0;t<=o.t+3*M;t+=M){const x=C[t];if(x){hi=Math.max(hi,x[2]);lo=Math.min(lo,x[1]);k++;}}return k?{hi,lo,d0}:null;};
const TD=R.map((o,i)=>E18[i]?today(o):null);
VARS.dayRangeX=R.map((o,i)=>{const t=TD[i];if(!t)return null;const m=medPrev(t.d0);if(!m)return null;return L(t.hi/t.lo)/m;});
VARS.dayPos=R.map((o,i)=>{const t=TD[i],e=E18[i];if(!t||!e)return null;const s=cl(o.t+3*M);if(!s||t.hi<=t.lo)return null;const p=(s-t.lo)/(t.hi-t.lo);return e.c?p:1-p;});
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
const F2=Date.UTC(2026,10,28,23,0),F3=Date.UTC(2026,11,6,23,15);
const A4=R.map((o,i)=>{const e=E18[i];if(!e||!S1[i])return null;const end=o.t+3*M;const a=cl(end),b=cl(end-4*M),d=cl(end-8*M);if(!a||!b||!d)return null;const x=(L(a/b)-L(b/d))/(S1[i]*2);return e.c?x:-x;});
const utcW=i=>{const h=new Date(R[i].t).getUTCHours();return h===23||h===0;};
function sg(o,w){const e=o.t+3*M;const v=[];for(let k=0;k<w;k++){const r=lr1(e-k*M);if(r!=null)v.push(r);}if(v.length<w*.7)return null;const m=v.reduce((s,x)=>s+x,0)/v.length;return Math.sqrt(v.reduce((s,x)=>s+(x-m)**2,0)/(v.length-1));}
const SW=R.map((o,i)=>E18[i]?Object.fromEntries([15,30,60,120,240].map(w=>[w,sg(o,w)])):null);
const cons=R.map((o,i)=>{const a=o.at[240];if(!a||!a.f||!E18[i])return false;const b=rule(a.pu,a);if(!b)return false;for(const w of [15,30,120,240]){const s=SW[i];if(!s[60]||!s[w])continue;const b2=rule(Phi(iPhi(a.pu)*s[60]/s[w]),a);if(!b2||b2.c!==b.c)return false;}return true;});
const tr3=R.map((o,i)=>{if(!E18[i]||!SW[i][60])return null;const a=C[o.t+3*M],b=C[o.t+3*M-3*1440*M];if(!a||!b)return null;const tz=L(a[4]/b[4])/(SW[i][60]*Math.sqrt(3*1440));return E18[i].c?tz:-tz;});
const tv=tr3.filter((x,i)=>x!=null&&i<cut).sort((a,b)=>a-b),t2=tv[Math.floor(tv.length*2/3)];
const fw=(t0,pred)=>E18.filter((e,i)=>e&&R[i].t>=t0&&pred(i));
for(const[lab,t0]of[['since Dec 6 23:15',F3],['since Nov 28 23:00',F2]]){
 console.log(`\n(C) forward ${lab} UTC: rounds ${R.filter(o=>o.t>=t0).length}, 18a bets ${J(stat(fw(t0,()=>true)))}`);
 console.log(`   accel4 top third (≥2.31) ${J(stat(fw(t0,i=>A4[i]!=null&&A4[i]>=2.31)))} vs rest ${J(stat(fw(t0,i=>!(A4[i]!=null&&A4[i]>=2.31))))}`);
 console.log(`   23–01 UTC ${J(stat(fw(t0,utcW)))}; consensus ${J(stat(fw(t0,i=>cons[i])))} vs non ${J(stat(fw(t0,i=>!cons[i])))}; trend3d-high (cut ${t2.toFixed(2)}) ${J(stat(fw(t0,i=>tr3[i]!=null&&tr3[i]>=t2)))} vs rest ${J(stat(fw(t0,i=>!(tr3[i]!=null&&tr3[i]>=t2))))}; UP ${J(stat(fw(t0,i=>E18[i].c===1)))} DOWN ${J(stat(fw(t0,i=>E18[i].c===0)))}`);
 for(const e of fw(t0,()=>true).filter(e=>e.t>=F3))console.log('   ',new Date(e.t).toISOString().slice(5,16),e.c?'UP':'DOWN',e.ask,e.part,e.won?'WON':'LOST');
}
