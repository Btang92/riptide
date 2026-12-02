// Dec 2 evening. Live = 2026-11-18a (4:00 lock, 75–90 rule m=3 + 91–93 favourite add-on, all hours).
// (A) LEAD PACKAGE: the two open non-server leads together — skip 23–01 UTC + stake 2× on σ-window consensus bets —
//     each alone and combined, whole / quarters / expanding WF (a lead is switched on in a test quarter only if it was
//     positive on all older rounds), plus forward-only counts since each lead was found.
// (B) 7-DAY CONTEXT at the 4:00 lock (new): spot's position in the trailing 7-day (and 3-day) high–low range, signed toward
//     our side (1 = at the extreme in our direction), and the 7-day / 3-day trend toward our side in units of daily σ.
//     Causal terciles on the older 75%; skip-tercile gates vs 18a; WF; info vs Kalshi's 4:00 price.
// (C) US HOLIDAY slice (Thanksgiving Nov 26 eve–Nov 28, ET days Nov 27 + Nov 28) for the Christmas recheck.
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
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
const M=60000,lr1=t=>{const c=C[String(t)],p=C[String(t-M)];return c&&p&&c[4]&&p[4]?Math.log(c[4]/p[4]):null;};
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${J(stat(E18.filter(Boolean)))}`);
const report=(nm,A)=>{const d=ms(DD(A,E18,0,n));const q=[0,1,2,3].map(i=>{const[a,b]=Qs(i);return f(ms(DD(A,E18,a,b)).m,2);}).join('/');const[a3,b3]=Qs(3),l=ms(DD(A,E18,a3,b3));
 const wf=[];let tb=0;for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);const on=ms(DD(A,E18,0,a)).m>0;const S=on?A:E18;wf.push(...DD(S,E18,a,b));tb+=S.slice(a,b).filter(Boolean).length;}const w=ms(wf);
 console.log(`   ${nm.padEnd(26)} ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) | ${q} | new25 ${f(l.m)}±${l.se.toFixed(3)} | WF ${f(w.m)}±${w.se.toFixed(3)} (${tb} test bets); removed ${J(stat(E18.filter((e,i)=>e&&!A[i])))}`);return d;};
// ---------- (A) lead package
const W=[15,30,60,120,240];
function sig(o,w){const e=o.t+3*M;const v=[];for(let k=0;k<w;k++){const r=lr1(e-k*M);if(r!=null)v.push(r);}if(v.length<w*.7)return null;const m=v.reduce((s,x)=>s+x,0)/v.length;return Math.sqrt(v.reduce((s,x)=>s+(x-m)**2,0)/(v.length-1));}
const S=R.map(o=>Object.fromEntries(W.map(w=>[w,sig(o,w)])));
const resc=(pu,i,w)=>{const s=S[i];if(pu==null||!s[60]||!s[w])return null;return Phi(iPhi(pu)*s[60]/s[w]);};
const cons=R.map((o,i)=>{const a=o.at[240];if(!a||!a.f||!E18[i])return false;const b=rule(a.pu,a);if(!b)return false;for(const w of [15,30,120,240]){const p=resc(a.pu,i,w);if(p==null)continue;const b2=rule(p,a);if(!b2||b2.c!==b.c)return false;}return true;});
const utcW=i=>{const h=new Date(R[i].t).getUTCHours();return h===23||h===0;};
const SKIP=E18.map((e,i)=>e&&utcW(i)?null:e),STK=E18.map((e,i)=>e&&cons[i]?{...e,pnl:e.pnl*2}:e),BOTH=SKIP.map((e,i)=>e&&cons[i]?{...e,pnl:e.pnl*2}:e);
console.log('\n(A) lead package vs 18a: Δ ¢/round whole | quarters | newest 25% | WF (on only if positive on all older rounds)');
report('skip 23–01 UTC',SKIP);report('2× stake on consensus',STK);report('both',BOTH);
const F0=Date.UTC(2026,10,28,23,0),F1=Date.UTC(2026,11,2,11,15);
console.log(`   forward 23–01 UTC since Nov 28 23:00: ${J(stat(E18.filter((e,i)=>e&&R[i].t>=F0&&utcW(i))))} (rounds in window ${R.filter((o,i)=>o.t>=F0&&utcW(i)).length})`);
console.log(`   forward consensus bets since Dec 2 11:15 UTC: ${J(stat(E18.filter((e,i)=>e&&R[i].t>=F1&&cons[i])))}; non-consensus 75–90 ${J(stat(E18.filter((e,i)=>e&&R[i].t>=F1&&!cons[i]&&e.ask<=90)))}`);
console.log(`   18a bets since morning data (Dec 2 11:15 UTC): ${J(stat(E18.filter((e,i)=>e&&R[i].t>=F1)))}`);
// ---------- (B) 7-day context
const keys=Object.keys(C).map(Number).sort((a,b)=>a-b),HI=keys.map(k=>C[k][2]),LO=keys.map(k=>C[k][1]),CL=keys.map(k=>C[k][4]);
const idx=new Map(keys.map((k,j)=>[k,j]));
const day=1440,daySig=[];// daily σ: std of 1-day log changes over the trailing window, via 1-min σ·√1440 (robust enough)
function ctx(o,cLen){const e=o.t+3*M;const j=idx.get(e);if(j==null)return null;const t0=e-cLen*day*M;if(keys[0]>t0)return null;
 let hi=-1e18,lo=1e18,j0=j;while(j0>0&&keys[j0-1]>t0)j0--;if(j-j0<cLen*day*.8)return null;for(let k=j0;k<=j;k++){if(HI[k]>hi)hi=HI[k];if(LO[k]<lo)lo=LO[k];}
 const spot=CL[j],pos=(spot-lo)/Math.max(1e-9,hi-lo);
 // trend over the window in units of window σ (1-min σ60·√minutes)
 const tr=Math.log(spot/CL[j0]);return{pos,tr,sd:Math.sqrt(cLen*day)};}
const T7=[],T3=[];R.forEach((o,i)=>{const s=S[i][60];const a=ctx(o,7),b=ctx(o,3);T7.push(a&&s?{pos:a.pos,tz:a.tr/(s*a.sd)}:null);T3.push(b&&s?{pos:b.pos,tz:b.tr/(s*b.sd)}:null);});
const bc=i=>E18[i]?E18[i].c:null; // our bet side
const feat={};for(const[nm,T]of[['7d',T7],['3d',T3]]){feat[`pos${nm}`]=R.map((o,i)=>T[i]&&bc(i)!=null?(bc(i)?T[i].pos:1-T[i].pos):null);feat[`trend${nm}`]=R.map((o,i)=>T[i]&&bc(i)!=null?(bc(i)?T[i].tz:-T[i].tz):null);}
const cut=Math.floor(n*.75);
console.log(`\n(B) 7-day / 3-day context on 18a bets (coverage 7d ${E18.filter((e,i)=>e&&feat.pos7d[i]!=null).length}, 3d ${E18.filter((e,i)=>e&&feat.pos3d[i]!=null).length} of ${E18.filter(Boolean).length})`);
const VAR={};
for(const[k,F]of Object.entries(feat)){const v=E18.map((e,i)=>e&&i<cut?F[i]:null).filter(x=>x!=null).sort((a,b)=>a-b);if(v.length<30)continue;const t1=v[Math.floor(v.length/3)],t2=v[Math.floor(v.length*2/3)];
 const g=[[],[],[]];E18.forEach((e,i)=>{if(!e||F[i]==null)return;g[F[i]<t1?0:F[i]<t2?1:2].push(e);});
 const gn=[[],[],[]];E18.forEach((e,i)=>{if(!e||F[i]==null||i<cut)return;gn[F[i]<t1?0:F[i]<t2?1:2].push(e);});
 console.log(`  ${k.padEnd(8)} cuts ${t1.toFixed(2)}/${t2.toFixed(2)}  low/mid/high ${g.map(x=>{const s=stat(x);return`${s.c}±${s.se} (${s.n})`;}).join(' | ')}   newest 25%: ${gn.map(x=>{const s=stat(x);return`${s.c??'-'} (${s.n})`;}).join(' | ')}`);
 for(const[ti,lab]of[[0,'low'],[2,'high']])VAR[`skip ${k} ${lab}`]=E18.map((e,i)=>{if(!e||F[i]==null)return e;const tt=F[i]<t1?0:F[i]<t2?1:2;return tt===ti?null:e;});}
console.log('  gates vs 18a:');for(const[k,A]of Object.entries(VAR))report(k,A);
{const RUL=['none',...Object.keys(VAR)],vr=r=>r==='none'?E18:VAR[r];const pooled=[],picks=[];let tb=0;
 for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,a)).m;if(v>bv){bv=v;best=r;}}picks.push(`Q${qq+1} ${best}`);pooled.push(...DD(vr(best),E18,a,b));tb+=vr(best).slice(a,b).filter(Boolean).length;}
 const p=ms(pooled);console.log(`  WF pick-best: ${picks.join(', ')} → ${f(p.m)}±${p.se.toFixed(3)} (${(p.m/(p.se||1)).toFixed(1)} SE; ${tb} test bets)`);
 let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,cut)).m;if(v>bv){bv=v;best=r;}}const t=ms(DD(vr(best),E18,cut,n));
 console.log(`  75/25 picked "${best}" (${f(bv)}) → newest 25% ${f(t.m)}±${t.se.toFixed(3)}; test bets ${vr(best).slice(cut).filter(Boolean).length}`);}
// info vs price on 75–93 favourites at 4:00
{const sg=x=>1/(1+Math.exp(-x)),lg=p=>{p=Math.min(.995,Math.max(.005,p));return Math.log(p/(1-p));};
 function LR(X,Y,it=600,l2=.01){const d=X[0].length;let w=new Array(d+1).fill(0);for(let k=0;k<it;k++){const g=new Array(d+1).fill(0);for(let j=0;j<X.length;j++){const z=w[0]+X[j].reduce((s,v,q)=>s+v*w[q+1],0),e=sg(z)-Y[j];g[0]+=e;X[j].forEach((v,q)=>g[q+1]+=e*v);}
  for(let q=0;q<=d;q++)w[q]-=.5*(g[q]/X.length+(q?l2*w[q]:0));}return x=>sg(w[0]+x.reduce((s,v,q)=>s+v*w[q+1],0));}
 const rows=R.map((o,i)=>{const a=o.at[240];if(!a||a.ya==null||a.na==null||a.pu==null||!T7[i]||!T3[i])return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<75||ask>93)return null;
  const sgn=c?1:-1;return{x:[lg(ask/100),lg(c?a.pu:1-a.pu),c?T7[i].pos-.5:.5-T7[i].pos,Math.tanh(sgn*T7[i].tz/3),c?T3[i].pos-.5:.5-T3[i].pos,Math.tanh(sgn*T3[i].tz/3)],y:o.up===c?1:0,i};}).filter(Boolean);
 const tr=rows.filter(r=>r.i<cut),te=rows.filter(r=>r.i>=cut);const ll=(m,sel)=>te.reduce((s,r)=>{const q=Math.min(.999,Math.max(.001,m(sel(r.x))));return s-(r.y?Math.log(q):Math.log(1-q));},0)/te.length;
 for(const[nm,sel]of[['price',x=>[x[0]]],['price+read',x=>[x[0],x[1]]],['price+read+7d',x=>[x[0],x[1],x[2],x[3]]],['price+read+7d+3d',x=>x]]){const m=LR(tr.map(r=>sel(r.x)),tr.map(r=>r.y));console.log(`  info (75–93 fav, ${tr.length}/${te.length}) ${nm.padEnd(18)} log-loss ${ll(m,sel).toFixed(4)}`);}}
// ---------- (C) holiday slice (ET dates)
const etDate=t=>new Date(t-5*3600e3).toISOString().slice(0,10);
const HOL=new Set(['2026-11-26','2026-11-27']);// Thanksgiving Thu + Black Friday (ET)
const hb=E18.filter((e,i)=>e&&HOL.has(etDate(R[i].t))),wk=E18.filter((e,i)=>e&&!HOL.has(etDate(R[i].t))&&[0,6].includes(new Date(R[i].t-5*3600e3).getUTCDay())),wd=E18.filter((e,i)=>e&&!HOL.has(etDate(R[i].t))&&![0,6].includes(new Date(R[i].t-5*3600e3).getUTCDay()));
console.log(`\n(C) Thanksgiving + Black Friday (ET) 18a ${J(stat(hb))} | other weekdays ${J(stat(wd))} | weekends ${J(stat(wk))}`);
{const fv=[],fh=[];R.forEach((o,i)=>{const a=o.at[240];if(!a||a.ya==null||a.na==null)return;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<75||ask>93)return;const e=mk(o,{c,ask});(HOL.has(etDate(o.t))?fh:fv).push(e);});
 console.log(`    Kalshi 75–93 favourite at 4:00: holiday ${J(stat(fh))} | rest ${J(stat(fv))}`);}
// ---------- (B2) inverse lead: STAKE 2× on 18a bets with a strong trend toward our side (tercile cut fixed on rounds before each test quarter)
console.log('\n(B2) stake 2× on high trend-toward-our-side tercile (cut from older rounds only), WF by quarter:');
for(const k of ['trend3d','trend7d','pos7d']){const F=feat[k];const per=[],grp=[];let tb=0;
 for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);const v=E18.map((e,i)=>e&&i<a?F[i]:null).filter(x=>x!=null).sort((x,y)=>x-y);const t2=v[Math.floor(v.length*2/3)];
  const X=E18.map((e,i)=>e&&F[i]!=null&&F[i]>=t2?{...e,pnl:e.pnl*2}:e);const older=ms(DD(X,E18,Math.max(0,a-Math.floor(n/4)*3),a)).m;const d=DD(X,E18,a,b);const s=ms(d);per.push(`Q${qq+1} cut ${t2.toFixed(2)} ${f(s.m,2)}±${s.se.toFixed(2)}`);grp.push(...d);
  tb+=E18.slice(a,b).filter((e,j)=>e&&F[j+a]!=null&&F[j+a]>=t2).length;}
 const w=ms(grp);console.log(`  ${k.padEnd(8)} ${per.join(' | ')} → WF ${f(w.m)}±${w.se.toFixed(3)} (${(w.m/w.se).toFixed(1)} SE; ${tb} stake-up test bets)`);}
// overlap of trend3d-high with consensus
{const t=E18.map((e,i)=>e&&i<cut?feat.trend3d[i]:null).filter(x=>x!=null).sort((a,b)=>a-b),t2=t[Math.floor(t.length*2/3)];let both=0,a=0,b=0;E18.forEach((e,i)=>{if(!e)return;const h=feat.trend3d[i]!=null&&feat.trend3d[i]>=t2;if(h&&cons[i])both++;else if(h)a++;else if(cons[i])b++;});console.log(`  overlap trend3d-high & consensus: both ${both}, trend only ${a}, consensus only ${b}`);
 // forward (rounds after Dec 2 11:15): trend3d high group
 console.log(`  forward since Dec 2 11:15: trend3d-high ${J(stat(E18.filter((e,i)=>e&&R[i].t>=F1&&feat.trend3d[i]>=t2)))}`);
 // by week, last 4 weeks
 for(let wk=4;wk>=1;wk--){const t1=R[n-1].t-wk*7*864e5,t0=t1-7*864e5;const hi=E18.filter((e,i)=>e&&R[i].t>=t0&&R[i].t<t1+ (wk===1?864e5:0)&&feat.trend3d[i]>=t2),lo=E18.filter((e,i)=>e&&R[i].t>=t0&&R[i].t<t1+(wk===1?864e5:0)&&feat.trend3d[i]!=null&&feat.trend3d[i]<t2);console.log(`   week ending ${new Date(t1).toISOString().slice(0,10)}: high ${J(stat(hi))} | rest ${J(stat(lo))}`);}}
