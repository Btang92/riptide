// Dec 1 evening. Live = 2026-11-18a. New idea: TIME-OF-DAY (SEASONAL) VOLATILITY for the rest of the round.
// The read at the 4:00 lock scales distance-to-strike by recent volatility (last 60 one-minute moves). But BTC's volatility has a
// strong daily shape (US open, :00/:30 minutes, quiet Asian nights), so the next 11 minutes may be calmer or wilder than the last 60.
// κ = typical |1-min move| in the coming window (minute-of-day 4:00→15:00 of this round) ÷ typical |1-min move| over the 60 minutes
// before 4:00, both averaged causally over the previous 14 days (κd) or the same weekday slot over the previous 4 weeks (κw).
// Adjusted read: pu' = Φ(Φ⁻¹(pu)/κ) (more volatility ahead → read pulled toward 50%). Also a volume version (κv: coming vs past Coinbase volume).
// Tests on 18a: (1) gate 18a with pu' (the bet must still pass the live rule), (2) add bets pu' passes but pu doesn't, (3) skip by κ tercile,
// WF choice of rule per quarter, and an information check vs Kalshi's 4:00 favourite price. Also the weekly 23–01 UTC forward count.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';import {et} from './lib.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d);
const ms=d=>{if(!d.length)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0,n:d.length};};
const side=(a,c)=>c?a.ya:a.na,n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)];
const Phi=x=>{const t=1/(1+.2316419*Math.abs(x)),d=.3989423*Math.exp(-x*x/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-p:p;};
const iPhi=p=>{p=Math.min(.9999,Math.max(.0001,p));let lo=-5,hi=5;for(let k=0;k<50;k++){const m=(lo+hi)/2;if(Phi(m)<p)lo=m;else hi=m;}return(lo+hi)/2;};
function rule(pu,a,m=3){if(pu==null||a.ya==null||a.na==null)return null;const c=pu>=.5?1:0,ask=side(a,c);if(ask<75||ask>90)return null;
 if(Math.max(pu,1-pu)*100-ask-feeP(ask)<m)return null;return{c,ask};}
function fav9193(o,a,pu){if(a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<91||ask>93)return null;if(pu!=null&&(pu>=.5?1:0)!==c)return null;return{c,ask};}
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const E18=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;return mk(o,rule(a.pu,a)||fav9193(o,a,a.pu));});
// minute arrays
const T0=Math.min(...Object.keys(C).map(Number));const M=60000;const N=Math.ceil((Math.max(...Object.keys(C).map(Number))-T0)/M)+1;
const AR=new Float64Array(N).fill(NaN),VO=new Float64Array(N).fill(NaN);
for(const[k,c]of Object.entries(C)){const i=(+k-T0)/M,p=C[String(+k-M)];VO[i]=c[5];if(p&&p[4]&&c[4])AR[i]=Math.abs(Math.log(c[4]/p[4]));}
const idx=t=>Math.round((t-T0)/M);
// mean of arr over minutes [s,e) (absolute ms), ignoring NaN
const mean=(A,s,e)=>{let t=0,k=0;for(let i=idx(s);i<idx(e);i++){const v=A[i];if(v===v){t+=v;k++;}}return k>=Math.max(3,(idx(e)-idx(s))*.6)?t/k:NaN;};
const DAY=86400000;
function kappa(o,A,lag,cnt){const e=o.t+4*M;let fw=0,bk=0,k=0;for(let d=1;d<=cnt;d++){const s=e-d*lag;const a=mean(A,s,s+11*M),b=mean(A,s-60*M,s);if(a===a&&b===b&&b>0){fw+=a;bk+=b;k++;}}
 return k>=Math.ceil(cnt*.6)?fw/bk:null;}
const K=R.map(o=>({d:kappa(o,AR,DAY,14),w:kappa(o,AR,7*DAY,4),v:kappa(o,VO,DAY,14)}));
// realised check: actual |moves| 4:00→15:00 vs past 60 — does κ predict the ratio?
{const xs=[],ys=[];R.forEach((o,i)=>{const e=o.t+4*M,a=mean(AR,e,e+11*M),b=mean(AR,e-60*M,e);if(K[i].d&&a===a&&b>0){xs.push(Math.log(K[i].d));ys.push(Math.log(a/b));}});
 const mx=xs.reduce((s,v)=>s+v,0)/xs.length,my=ys.reduce((s,v)=>s+v,0)/ys.length;let sxy=0,sxx=0,syy=0;xs.forEach((x,i)=>{sxy+=(x-mx)*(ys[i]-my);sxx+=(x-mx)**2;syy+=(ys[i]-my)**2;});
 console.log(`κd predicts realised vol ratio (log): corr ${(sxy/Math.sqrt(sxx*syy)).toFixed(3)}, slope ${(sxy/sxx).toFixed(2)}, n ${xs.length}; κd median ${xs.map(Math.exp).sort((a,b)=>a-b)[xs.length>>1].toFixed(2)}`);}
const adj=(pu,k,s=1)=>pu==null||!k?pu:Phi(iPhi(pu)/Math.pow(k,s));
const VAR={};
for(const kk of ['d','w','v'])for(const s of [1,.5]){
 VAR[`gate κ${kk}^${s}`]=R.map((o,i)=>{const a=o.at[240];if(!a||!a.f)return null;const p2=adj(a.pu,K[i][kk],s);const b=rule(a.pu,a);const b2=rule(p2,a);
  return E18[i]&&(!b||b2)?E18[i]:null;});   // keep 18a bet unless it came from the rule and pu' fails it
 VAR[`gate+add κ${kk}^${s}`]=R.map((o,i)=>{const a=o.at[240];if(!a||!a.f)return null;const p2=adj(a.pu,K[i][kk],s);return mk(o,rule(p2,a)||fav9193(o,a,a.pu));});}
const cut=Math.floor(n*.75);
const terc=key=>{const v=K.slice(0,cut).map(k=>k[key]).filter(x=>x).sort((a,b)=>a-b);return[v[Math.floor(v.length/3)],v[Math.floor(v.length*2/3)]];};
const TT={d:terc('d'),w:terc('w'),v:terc('v')};
for(const kk of ['d','w','v']){VAR[`skip κ${kk} high`]=E18.map((e,i)=>e&&K[i][kk]&&K[i][kk]>=TT[kk][1]?null:e);VAR[`skip κ${kk} low`]=E18.map((e,i)=>e&&K[i][kk]&&K[i][kk]<TT[kk][0]?null:e);}
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${J(stat(E18.filter(Boolean)))}; κd ${K.filter(k=>k.d).length} κw ${K.filter(k=>k.w).length} κv ${K.filter(k=>k.v).length}`);
for(const kk of ['d','w','v']){console.log(`\nκ${kk} terciles (older 75%) ${TT[kk].map(x=>x.toFixed(2)).join(' / ')}`);
 for(const[nm,sel]of[['low',x=>x<TT[kk][0]],['mid',x=>x>=TT[kk][0]&&x<TT[kk][1]],['high',x=>x>=TT[kk][1]]]){const b=E18.filter((e,i)=>e&&K[i][kk]&&sel(K[i][kk]));
  const fv=R.map((o,i)=>{const a=o.at[240];if(!a||a.ya==null||a.na==null||!K[i][kk]||!sel(K[i][kk]))return null;const c=a.ya>=a.na?1:0,ask=side(a,c);return ask>=75&&ask<=93?mk(o,{c,ask}):null;}).filter(Boolean);
  console.log(`   ${nm.padEnd(4)} 18a ${J(stat(b))} | fav75–93 ${J(stat(fv))}`);}}
console.log('\nvariants vs 18a: Δ ¢/round whole | quarters | newest 25%; changed bets');
for(const r of Object.keys(VAR)){const A=VAR[r],d=ms(DD(A,E18,0,n));const q=[0,1,2,3].map(i=>{const[a,b]=Qs(i);return f(ms(DD(A,E18,a,b)).m,2);}).join('/');const[a3,b3]=Qs(3),l=ms(DD(A,E18,a3,b3));
 console.log(`   ${r.padEnd(16)} ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) | ${q} | ${f(l.m)}±${l.se.toFixed(3)}; removed ${J(stat(E18.filter((e,i)=>e&&!A[i])))} added ${J(stat(A.filter((e,i)=>e&&!E18[i])))}`);}
const RUL=['none',...Object.keys(VAR)],vr=r=>r==='none'?E18:VAR[r];const pooled=[],picks=[];let tb=0;
for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,a)).m;if(v>bv){bv=v;best=r;}}picks.push(`Q${qq+1} ${best}`);const A=vr(best);pooled.push(...DD(A,E18,a,b));tb+=A.slice(a,b).filter(Boolean).length;}
const p=ms(pooled);console.log(`\nWF (fit older, score next quarter): ${picks.join(', ')} → ${f(p.m)}±${p.se.toFixed(3)} (${(p.m/(p.se||1)).toFixed(1)} SE; ${tb} test bets)`);
let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,cut)).m;if(v>bv){bv=v;best=r;}}
const t=ms(DD(vr(best),E18,cut,n));console.log(`75/25: picked on older 75% "${best}" (${f(bv)}) → newest 25% ${f(t.m)}±${t.se.toFixed(3)}; test bets ${vr(best).slice(cut).filter(Boolean).length}`);
// info vs Kalshi's 4:00 favourite price (75–93): add logit(pu), logit(pu')
const sg=x=>1/(1+Math.exp(-x)),lg=p=>{p=Math.min(.995,Math.max(.005,p));return Math.log(p/(1-p));};
function lr(X,Y,it=500,l2=.01){const d=X[0].length;let w=new Array(d+1).fill(0);for(let k=0;k<it;k++){const g=new Array(d+1).fill(0);for(let j=0;j<X.length;j++){const z=w[0]+X[j].reduce((s,v,q)=>s+v*w[q+1],0),e=sg(z)-Y[j];g[0]+=e;X[j].forEach((v,q)=>g[q+1]+=e*v);}
 for(let q=0;q<=d;q++)w[q]-=.5*(g[q]/X.length+(q?l2*w[q]:0));}return x=>sg(w[0]+x.reduce((s,v,q)=>s+v*w[q+1],0));}
const rows=R.map((o,i)=>{const a=o.at[240];if(!a||a.ya==null||a.na==null||a.pu==null||!K[i].d)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<75||ask>93)return null;
 const pf=c?a.pu:1-a.pu,pf2=c?adj(a.pu,K[i].d):1-adj(a.pu,K[i].d);return{x:[lg(ask/100),lg(pf),Math.log(K[i].d)*lg(ask/100),lg(pf2)],y:o.up===c?1:0,i};}).filter(Boolean);
const tr=rows.filter(r=>r.i<cut),te=rows.filter(r=>r.i>=cut);const ll=(m,sel)=>te.reduce((s,r)=>{const q=Math.min(.999,Math.max(.001,m(sel(r.x))));return s-(r.y?Math.log(q):Math.log(1-q));},0)/te.length;
for(const[nm,sel]of[['price',x=>[x[0]]],['price+read',x=>[x[0],x[1]]],['price+read+κ·price',x=>[x[0],x[1],x[2]]],['price+read′',x=>[x[0],x[3]]]]){const m=lr(tr.map(r=>sel(r.x)),tr.map(r=>r.y));console.log(`info (75–93 fav, ${tr.length}/${te.length}) ${nm.padEnd(20)} log-loss ${ll(m,sel).toFixed(4)}`);}
// weekly forward: 23–01 UTC skip lead
const utc=k=>new Date(R[k].t).getUTCHours(),g=k=>{const h=utc(k);return h===23||h===0;};
const A=E18.map((e,i)=>e&&g(i)?null:e),d=ms(DD(A,E18,0,n));console.log(`\nlead skip 23–01 UTC whole: ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/d.se).toFixed(1)} SE); removed ${J(stat(E18.filter((e,i)=>e&&!A[i])))}`);
const F0=Date.UTC(2026,10,28,23,0);console.log(`   forward since Nov 28 23:00 UTC: ${J(stat(E18.filter((e,i)=>e&&R[i].t>=F0&&g(i))))}; rounds in window ${R.filter((o,i)=>o.t>=F0&&g(i)).length}`);
const T1=Date.UTC(2026,11,1,11,15);console.log(`18a bets since morning data (Dec 1 11:15 UTC): ${J(stat(E18.filter((e,i)=>e&&R[i].t>=T1)))}`);
