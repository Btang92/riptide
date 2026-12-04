// Dec 4. Live = 2026-11-18a (4:00 lock, 75–90 rule m=3 + 91–93 favourite add-on, all hours).
// (A) BET DENSITY (new which-rounds idea): how many rounds in the previous 2 h / 4 h / 8 h would have fired an 18a bet.
//     Many recent signals = calm one-way tape where favourites hold; few = choppy/fast tape. Skip / 2× by causal tercile.
// (B) FRIDAY OPTIONS-EXPIRY slice (Deribit weekly/monthly expiry Fri 08:00 UTC): 18a bets in rounds 07:00–09:00 UTC on
//     Fridays vs the same window other days, and Fridays overall; plus Sunday CME reopen (22:00–24:00 UTC Sun) slice.
// (C) Forward check of open leads since Dec 3 23:15 UTC is done by re-running test-1203-eve.mjs (C) with a new cut.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d);
const ms=d=>{if(!d.length)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0,n:d.length};};
const side=(a,c)=>c?a.ya:a.na,n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)],cut=Math.floor(n*.75);
function rule(pu,a,m=3){if(pu==null||a.ya==null||a.na==null)return null;const c=pu>=.5?1:0,ask=side(a,c);if(ask<75||ask>90)return null;
 if(Math.max(pu,1-pu)*100-ask-feeP(ask)<m)return null;return{c,ask};}
function fav9193(o,a,pu){if(a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<91||ask>93)return null;if(pu!=null&&(pu>=.5?1:0)!==c)return null;return{c,ask};}
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const E18=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;return mk(o,rule(a.pu,a)||fav9193(o,a,a.pu));});
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${J(stat(E18.filter(Boolean)))}`);
// ---- (A) bet density: count of 18a signals among rounds that STARTED in (t−H, t−15min] and had settled data by our 4:00 (signal known at their 4:00, so causal)
const T=R.map(o=>o.t),Q=15*60000;
const dens=H=>R.map((o,i)=>{let k=0,m=0;for(let j=i-1;j>=0&&T[j]>o.t-H*3600000;j--){m++;if(E18[j])k++;}return m>=H*4*.7?k/m:null;});
const VARS={d2:dens(2),d4:dens(4),d8:dens(8)};
const terc=(X,end)=>{const v=[];for(let i=0;i<end;i++)if(E18[i]&&X[i]!=null)v.push(X[i]);v.sort((a,b)=>a-b);return[v[Math.floor(v.length/3)],v[Math.floor(v.length*2/3)]];};
const grp=(x,th)=>x<th[0]?0:x<th[1]?1:2;
const RULES={skipHi:g=>g===2?0:1,skipLo:g=>g===0?0:1,x2Hi:g=>g===2?2:1,x2Lo:g=>g===0?2:1,hiOnly2x_loSkip:g=>g===0?0:g===2?2:1,inv:g=>g===2?0:g===0?2:1};
const apply=(X,th,rf)=>E18.map((e,i)=>{if(!e)return null;const x=X[i];if(x==null)return e;const k=rf(grp(x,th));return k===0?null:k===1?e:{...e,pnl:e.pnl*k};});
const tests=[];
for(const[vn,X]of Object.entries(VARS)){
 const th=terc(X,cut);
 console.log(`\n(A ${vn}) terciles of share of prior rounds with an 18a bet (older-75% bets): ${th.map(v=>v.toFixed(3)).join(' / ')}`);
 for(const[lab,a,b]of[['older 75%',0,cut],['newest 25%',cut,n]]){const g=[0,1,2].map(k=>E18.filter((e,i)=>e&&i>=a&&i<b&&X[i]!=null&&grp(X[i],th)===k));
  console.log(`   ${lab}: low ${J(stat(g[0]))} | mid ${J(stat(g[1]))} | high ${J(stat(g[2]))}`);}
 for(const[rn,rf]of Object.entries(RULES)){
  const A=apply(X,th,rf);
  const d=ms(DD(A,E18,0,n)),q=[0,1,2,3].map(k=>{const[a,b]=Qs(k);return f(ms(DD(A,E18,a,b)).m,2);}).join('/'),l=ms(DD(A,E18,cut,n));
  const wf=[];let tb=0;for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);const tq=terc(X,a),Aq=apply(X,tq,rf);const on=ms(DD(Aq,E18,0,a)).m>0;const S=on?Aq:E18;wf.push(...DD(S,E18,a,b));tb+=S.slice(a,b).filter(Boolean).length;}
  const w=ms(wf);tests.push({vn,rn,d,w,tb});
  console.log(`   ${rn.padEnd(16)} Δ ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) | ${q} | new25 ${f(l.m)}±${l.se.toFixed(3)} | WF gated ${f(w.m)}±${w.se.toFixed(3)} (${tb} test bets)`);
 }
}
// ---- (B) calendar slices
const U=i=>{const d=new Date(R[i].t);return{h:d.getUTCHours(),wd:d.getUTCDay()};};
const sl=pred=>E18.filter((e,i)=>e&&pred(U(i)));
console.log('\n(B) Friday options-expiry window and Sunday CME reopen');
const rows=[
 ['Fri 07–09 UTC (expiry 08:00)',u=>u.wd===5&&u.h>=7&&u.h<9],
 ['Mon–Thu 07–09 UTC',u=>u.wd>=1&&u.wd<=4&&u.h>=7&&u.h<9],
 ['Fri all day',u=>u.wd===5],['Mon–Thu all day',u=>u.wd>=1&&u.wd<=4],
 ['Sun 22–24 UTC (CME reopen)',u=>u.wd===0&&u.h>=22],['Sat/Sun other hours',u=>(u.wd===6||u.wd===0)&&!(u.wd===0&&u.h>=22)],
 ['all',u=>true]];
for(const[lab,p]of rows)console.log(`   ${lab.padEnd(30)} ${J(stat(sl(p)))}`);
// skip rule Fri 07–09 UTC as a paired test with WF
for(const[lab,p]of[['skip Fri 07–09 UTC',u=>u.wd===5&&u.h>=7&&u.h<9],['skip Sun 22–24 UTC',u=>u.wd===0&&u.h>=22]]){
 const A=E18.map((e,i)=>e&&p(U(i))?null:e);const d=ms(DD(A,E18,0,n)),l=ms(DD(A,E18,cut,n));
 console.log(`   ${lab}: removes ${E18.filter((e,i)=>e&&p(U(i))).length} bets, Δ ${f(d.m)}±${d.se.toFixed(3)} | new25 ${f(l.m)}±${l.se.toFixed(3)}`);}
fs.writeFileSync(process.env.OUT||'/dev/null',J(tests));
