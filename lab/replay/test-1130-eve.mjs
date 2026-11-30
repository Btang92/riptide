// Nov 30 evening. Live = 2026-11-18a. Untried which-rounds idea from the NEXT list, aimed at calls that turn against us by 5:00:
// CANDLE SHAPE AT THE LOCK. The Coinbase 1-min candle 3:00–4:00 (the one whose close is the 4:00 spot), signed toward our side, in units
// of the 1-min σ (60 one-minute moves before 4:00):
//   body  = (close − open)/σ1 toward our side (negative = the last minute moved against us)
//   rej   = wick in our direction (UP bet: high − max(open,close)) / σ1 → price pushed our way and was rejected
//   sup   = wick behind us (UP bet: min(open,close) − low) / σ1 → price pushed against us and was bought back
//   clv3  = close location in that candle's range, toward our side (1 = closed at our extreme)
//   clv   = close location in the in-round 0:00–4:00 range (four candles), toward our side
// Plus forward check of the 23–01 UTC skip lead.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d);
const ms=d=>{if(!d.length)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0,n:d.length};};
const side=(a,c)=>c?a.ya:a.na,n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)];
function at(o,s,m=3,lo=75,hi=90){const a=o.at[s];if(!a||!a.f||a.ya==null||a.na==null||a.pu==null)return null;const c=a.pu>=.5?1:0,ask=side(a,c);
 if(ask<lo||ask>hi)return null;const edge=Math.max(a.pu,1-a.pu)*100-ask-feeP(ask);if(edge<m)return null;const won=o.up===c;return{t:o.t,c,ask,won,pnl:(won?100-ask:-ask)-feeP(ask)};}
function fav(o,s,lo,hi,needRead=true){const a=o.at[s];if(!a||a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<lo||ask>hi)return null;
 if(needRead&&a.pu!=null&&(a.pu>=.5?1:0)!==c)return null;const won=o.up===c;return{t:o.t,c,ask,won,pnl:(won?100-ask:-ask)-feeP(ask)};}
const E18=R.map(o=>at(o,240)||fav(o,240,91,93));
const FAV=R.map(o=>fav(o,240,75,93));
const cd=t=>C[String(t)];const close=t=>{const c=cd(t);return c?c[4]:null;};
const S1=R.map(o=>{const e=o.t+4*60000;const r=[];let p=close(e-61*60000);for(let k=60;k>=1;k--){const q=close(e-k*60000);if(p&&q)r.push(Math.log(q/p));p=q||p;}
 if(r.length<40)return null;const m=r.reduce((s,v)=>s+v,0)/r.length,sd=Math.sqrt(r.reduce((s,v)=>s+(v-m)**2,0)/(r.length-1));const sp=close(e-60000);return sp?sd*sp:null;});
const SH=R.map((o,i)=>{const e=E18[i]||FAV[i];if(!e||!S1[i])return null;const c3=cd(o.t+3*60000);if(!c3)return null;const [,lo,hi,op,cl]=c3,s=S1[i],up=e.c===1;
 const body=(cl-op)/s*(up?1:-1),rej=(up?hi-Math.max(op,cl):Math.min(op,cl)-lo)/s,sup=(up?Math.min(op,cl)-lo:hi-Math.max(op,cl))/s;
 const rg=hi-lo,clv3=rg>0?(up?(cl-lo)/rg:(hi-cl)/rg):.5;
 let L=Infinity,H=-Infinity,ok=0;for(let k=0;k<4;k++){const x=cd(o.t+k*60000);if(!x)continue;ok++;L=Math.min(L,x[1]);H=Math.max(H,x[2]);}
 if(ok<3)return null;const clv=H>L?(up?(cl-L)/(H-L):(H-cl)/(H-L)):.5;return{body,rej,sup,clv3,clv};});
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
const ix=sel=>R.map((o,k)=>k).filter(sel);
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${J(stat(E18.filter(Boolean)))}; fav75–93 ${J(stat(FAV.filter(Boolean)))}; with shape ${SH.filter(Boolean).length}`);
const cut=Math.floor(n*.75);const T={};
for(const k of ['body','rej','sup','clv3','clv']){const v=SH.slice(0,cut).filter(Boolean).map(g=>g[k]).sort((a,b)=>a-b);T[k]=[v[Math.floor(v.length/3)],v[Math.floor(v.length*2/3)]];
 console.log(`\n${k}: terciles on older 75% ${T[k][0].toFixed(2)} / ${T[k][1].toFixed(2)}`);
 for(const [nm,sel] of [['low',x=>x<T[k][0]],['mid',x=>x>=T[k][0]&&x<T[k][1]],['high',x=>x>=T[k][1]]]){const s=i=>SH[i]&&sel(SH[i][k]);
  console.log(`   ${nm.padEnd(5)} 18a ${J(stat(ix(s).map(i=>E18[i]).filter(Boolean)))} | fav ${J(stat(ix(s).map(i=>FAV[i]).filter(Boolean)))}`);}}
const sk=fn=>i=>SH[i]&&fn(SH[i]);
const G={'skip body low':sk(g=>g.body<T.body[0]),'skip body<−1σ':sk(g=>g.body<-1),'skip body high':sk(g=>g.body>=T.body[1]),
 'skip rej high':sk(g=>g.rej>=T.rej[1]),'skip rej>1σ':sk(g=>g.rej>1),'skip sup low':sk(g=>g.sup<T.sup[0]),
 'skip clv3 low':sk(g=>g.clv3<T.clv3[0]),'skip clv low':sk(g=>g.clv<T.clv[0]),'skip clv<0.5':sk(g=>g.clv<.5),
 'skip body low & rej high':sk(g=>g.body<T.body[0]&&g.rej>=T.rej[1])};
const vr=r=>r==='none'?E18:E18.map((e,i)=>e&&G[r](i)?null:e);
console.log('\nskip gates vs 18a: Δ ¢/round whole | quarters | newest 25%; removed bets');
for(const r of Object.keys(G)){const A=vr(r),d=ms(DD(A,E18,0,n));const q=[0,1,2,3].map(i=>{const[a,b]=Qs(i);return f(ms(DD(A,E18,a,b)).m,2);}).join('/');const[a3,b3]=Qs(3),l=ms(DD(A,E18,a3,b3));
 console.log(`   ${r.padEnd(26)} ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) | ${q} | ${f(l.m)}±${l.se.toFixed(3)}; removed ${J(stat(E18.filter((e,i)=>e&&!A[i])))}`);}
const RUL=['none',...Object.keys(G)];const pooled=[],picks=[];let tb=0;for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,a)).m;if(v>bv){bv=v;best=r;}}
 picks.push(`Q${qq+1} ${best}`);const A=vr(best);pooled.push(...DD(A,E18,a,b));tb+=A.slice(a,b).filter(Boolean).length;}
const p=ms(pooled);console.log(`\nWF (fit older, score next quarter): ${picks.join(', ')} → ${f(p.m)}±${p.se.toFixed(3)} (${(p.m/(p.se||1)).toFixed(1)} SE; ${tb} test bets)`);
let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,cut)).m;if(v>bv){bv=v;best=r;}}
const t=ms(DD(vr(best),E18,cut,n));console.log(`75/25: picked on older 75% "${best}" (${f(bv)}) → newest 25% ${f(t.m)}±${t.se.toFixed(3)}; test bets ${vr(best).slice(cut).filter(Boolean).length}`);
// does the shape tell us anything the 4:00 Kalshi price doesn't? log-loss of fav win vs ask, with/without shape (logistic, fit older 75%, score newest 25%)
const rows=R.map((o,i)=>{const e=FAV[i];if(!e||!SH[i])return null;const pr=Math.min(.99,Math.max(.01,e.ask/100));return{x:[Math.log(pr/(1-pr)),SH[i].body,SH[i].rej,SH[i].sup,SH[i].clv],y:e.won?1:0,i};}).filter(Boolean);
function lr(X,Y,it=400,l2=.01){const d=X[0].length;let w=new Array(d+1).fill(0);for(let k=0;k<it;k++){const g=new Array(d+1).fill(0);for(let j=0;j<X.length;j++){const z=w[0]+X[j].reduce((s,v,q)=>s+v*w[q+1],0),pp=1/(1+Math.exp(-z)),e=pp-Y[j];g[0]+=e;X[j].forEach((v,q)=>g[q+1]+=e*v);}
 for(let q=0;q<=d;q++)w[q]-=.5*(g[q]/X.length+(q?l2*w[q]:0));}return x=>1/(1+Math.exp(-(w[0]+x.reduce((s,v,q)=>s+v*w[q+1],0))));}
const tr=rows.filter(r=>r.i<cut),te=rows.filter(r=>r.i>=cut);const ll=(m,sel)=>te.reduce((s,r)=>{const pp=Math.min(.999,Math.max(.001,m(sel(r.x))));return s-(r.y?Math.log(pp):Math.log(1-pp));},0)/te.length;
const m0=lr(tr.map(r=>[r.x[0]]),tr.map(r=>r.y)),m1=lr(tr.map(r=>r.x),tr.map(r=>r.y));
console.log(`\ninfo vs Kalshi 4:00 favourite (75–93, ${tr.length} fit / ${te.length} test): log-loss price only ${ll(m0,x=>[x[0]]).toFixed(4)} vs price+shape ${ll(m1,x=>x).toFixed(4)}`);
// forward lead: 23–01 UTC skip
const utc=k=>new Date(R[k].t).getUTCHours();const g=k=>{const h=utc(k);return h===23||h===0;};
const A=E18.map((e,i)=>e&&g(i)?null:e),d=ms(DD(A,E18,0,n));console.log(`\nlead skip 23–01 UTC whole: ${f(d.m)}±${d.se.toFixed(3)}; removed ${J(stat(E18.filter((e,i)=>e&&!A[i])))}`);
const T0=Date.UTC(2026,10,28,23,0);const fw=E18.filter((e,i)=>e&&R[i].t>=T0&&g(i));console.log(`   forward since Nov 28 23:00 UTC: 23–01 UTC 18a bets ${J(stat(fw))}; rounds in window ${R.filter((o,i)=>o.t>=T0&&g(i)).length}`);
const T1=Date.UTC(2026,10,30,11,15);console.log(`18a bets since this morning's data (Nov 30 11:15 UTC): ${J(stat(E18.filter((e,i)=>e&&R[i].t>=T1)))}`);
