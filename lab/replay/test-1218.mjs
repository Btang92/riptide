// Dec 18 morning. (A) OWN-EXCHANGE READ at the 4:00 lock under 18a. The strike is the BRTI 60-second average just before the open, but the replay read compares
// Coinbase's last price with it, so part of the "edge" can be a Coinbase/BRTI gap or a one-second spike. Versions (σ60, time left unchanged):
//   cbβ   Coinbase minus β × its own gap to the strike at the open;  bn  Binance 4:00 price ÷ Binance's own 60-s average before the open (no strike needed);
//   bn10/30/60  same with the last 10/30/60 s averaged;  mix  mean of live and bn distance.  Used as the read itself, or as a second opinion (18a AND the other read clears margin g).
// (B) RESIDUAL MODEL: ridge logistic on top of Kalshi's 4:00 mid, trained on EVERY 60–97¢ favourite (not just 18a's few bets), ridge chosen inside training, 6 expanding folds.
//   Used as its own bet rule (70–93¢) or as a gate on 18a.
// Usage: node lab/replay/test-1218.mjs <win.json from lab/kslag/btcwin.mjs>
import fs from 'fs';import {R,feeP} from './sim.mjs';import {pUp} from './lib.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json')),W=JSON.parse(fs.readFileSync(process.argv[2])),M=6e4;
const f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/n;return{m,n,se:n>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n):0};};
const sh=v=>`${f(v.m)}±${v.se.toFixed(3)} (${(v.m/(v.se||1)).toFixed(1)} SE)`,st=A=>{const b=A.filter(Boolean),v=ms(b.map(x=>x.pnl));return`${v.n} bets ${f(v.m,1)}±${v.se.toFixed(1)}¢ won ${(b.filter(x=>x.won).length/(v.n||1)*100).toFixed(0)}%`;};
function rule(pu,ya,na,m=3){const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=m)return{c,k};const v=ya>=na?1:0,g=v?ya:na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;}
const sg=t=>{const v=[];for(let i=0;i<60;i++){const a=C[t-M-i*M],b=C[t-2*M-i*M];if(a&&b)v.push(Math.log(a[4]/b[4])**2);}return v.length<40?null:Math.sqrt(v.reduce((s,x)=>s+x,0)/v.length/60);};
const X=[];let drop=0;for(const o of R){const a=o.at[240],w=W[o.t/1e3],c0=C[o.t-M],c4=C[o.t+180e3],s=sg(o.t+240e3);if(!a||!a.f||a.ya==null||a.na==null||!w||!c0||!c4||!s){drop++;continue;}
 const S=s*Math.sqrt(660),b=Math.log((c0[1]+c0[2]+c0[3]+c0[4])/4/o.strike),d=Math.log(c4[4]/o.strike);const D={live:d};for(const q of[.5,1])D['cb'+q]=d-q*b;for(const[k,v]of[['bn',w.l],['bn10',w.a10],['bn30',w.a30],['bn60',w.a60]])D[k]=Math.log(v/w.k);D.mix=(d+D.bn)/2;D.mixcb=(D.cb1+D.bn)/2;
 const P={};for(const k in D)P[k]=pUp(Math.exp(D[k]),1,660,s);X.push({o,a,P,b,S,s});}
const n=X.length,q=i=>Math.floor(n*i/4),iso=t=>new Date(t).toISOString().slice(0,16);
console.log(n,'rounds',iso(X[0].o.t),'→',iso(X[n-1].o.t),'dropped',drop);
const bet=(x,z)=>z?{...z,won:z.c===x.o.up,pnl:(z.c===x.o.up?100-z.k:-z.k)-feeP(z.k)}:null;
const base=X.map(x=>bet(x,rule(x.a.pu,x.a.ya,x.a.na)));console.log('18a',st(base),'| by quarter',[0,1,2,3].map(i=>st(base.slice(q(i),q(i+1)))).join(' / '));
console.log('Coinbase−strike gap at open, bps: mean',f(ms(X.map(x=>x.b*1e4)).m,2),'sd',(ms(X.map(x=>x.b*1e4)).se*Math.sqrt(n)).toFixed(2),'| as share of σ·√660: mean |gap|',ms(X.map(x=>Math.abs(x.b/x.S))).m.toFixed(3));
const cl=p=>Math.min(.995,Math.max(.005,p)),ll=(p,y)=>-Math.log(y?cl(p):1-cl(p)),mid=x=>(x.a.ya+100-x.a.na)/200;
console.log('log-loss Kalshi',ms(X.map(x=>ll(mid(x),x.o.up))).m.toFixed(4));for(const k in X[0].P){const v=ms(X.map(x=>ll(x.P[k],x.o.up)-ll(x.P.live,x.o.up)));console.log(`   ${k.padEnd(6)} ${ms(X.map(x=>ll(x.P[k],x.o.up))).m.toFixed(4)} vs live ${f(v.m,5)}±${v.se.toFixed(5)} | newest 25% ${f(ms(X.slice(q(3)).map(x=>ll(x.P[k],x.o.up)-ll(x.P.live,x.o.up))).m,5)}`);}
const dl=(A,a,b)=>{const d=[];for(let i=a;i<b;i++)d.push((A[i]?.pnl||0)-(base[i]?.pnl||0));return d;};
function rep(T,V,wf=true){console.log('\n'+T);const K=Object.keys(V);for(const k of K)console.log(`   ${k.padEnd(24)} ${st(V[k]).padEnd(36)} Δ ${sh(ms(dl(V[k],0,n)))} | Q ${[0,1,2,3].map(i=>f(ms(dl(V[k],q(i),q(i+1))).m,2)).join('/')}`);
 if(!wf)return;const pool=[],pk=[];let tb=0;for(let i=1;i<4;i++){let b=null,bv=0;for(const k of K){const m=ms(dl(V[k],0,q(i))).m;if(m>bv){bv=m;b=k;}}pk.push(b||'18a');const A=b?V[b]:base;pool.push(...dl(A,q(i),q(i+1)));tb+=A.slice(q(i),q(i+1)).filter(Boolean).length;}console.log(`   WF: ${pk.join(' → ')}: ${sh(ms(pool))} ¢/round, ${tb} test bets`);}
const V={};for(const k in X[0].P)if(k!=='live'){V['read = '+k]=X.map(x=>bet(x,rule(x.P[k],x.a.ya,x.a.na)));for(const g of[-3,0,3])V[`18a AND ${k} ≥ +${g}`]=X.map((x,i)=>{const z=base[i];if(!z)return null;const p=(z.c?x.P[k]:1-x.P[k])*100;return p-z.k-feeP(z.k)>=g?z:null;});}
rep('(A) other reads',V);
// where do they differ: only live bets / only bn bets
for(const k of['cb1','bn','mix']){const A=V['read = '+k];console.log(`   ${k}: both ${st(base.map((z,i)=>z&&A[i]?z:null))} | only 18a ${st(base.map((z,i)=>z&&!A[i]?z:null))} | only ${k} ${st(A.map((z,i)=>z&&!base[i]?z:null))}`);}
// (B)
const lg=p=>Math.log(p/(1-p)),sig=z=>1/(1+Math.exp(-z)),cp=v=>Math.max(-4,Math.min(4,isFinite(v)?v:0));
const F=X.map(x=>{const v=x.a.ya>=x.a.na?1:0,k=v?x.a.ya:x.a.na,s=v?1:-1;if(k<60||k>97)return null;const m=v?mid(x):1-mid(x),z=p=>cp(s*lg(cl(p))),g=x.a.f,at=x.o.at,m2=at[120]&&at[120].ya!=null?(v?(at[120].ya+100-at[120].na)/200:1-(at[120].ya+100-at[120].na)/200):m,m3=at[180]&&at[180].ya!=null?(v?(at[180].ya+100-at[180].na)/200:1-(at[180].ya+100-at[180].na)/200):m;
 const L=lg(m);return{L,k,v,y:v===x.o.up?1:0,F:[z(x.P.live)-L,z(x.P.bn)-L,z(x.P.cb1)-L,(z(x.P.bn)-z(x.P.bn30)),cp(s*x.b/x.S),L-lg(cl(m2)),L-lg(cl(m3)),s*g[1],s*g[2],g[3],g[4],g[5],g[6],g[7],s,Math.log(x.s*1e5),L,...(x.a.fi||Array(7).fill(0)).map((u,i)=>i===5?u:s*u)]};});
function fit(T,l){const d=T[0].F.length,N=T.length,mu=Array(d).fill(0),sd=Array(d).fill(0);for(const t of T)t.F.forEach((u,i)=>mu[i]+=u/N);for(const t of T)t.F.forEach((u,i)=>sd[i]+=(u-mu[i])**2/N);for(let i=0;i<d;i++)sd[i]=Math.sqrt(sd[i])||1;const Z=T.map(t=>t.F.map((u,i)=>(u-mu[i])/sd[i])),w=Array(d+1).fill(0);
 for(let it=0;it<300;it++){const g=Array(d+1).fill(0);for(let j=0;j<N;j++){let u=T[j].L+w[0];const z=Z[j];for(let i=0;i<d;i++)u+=w[i+1]*z[i];const e=sig(u)-T[j].y;g[0]+=e;for(let i=0;i<d;i++)g[i+1]+=e*z[i];}w[0]-=.8*(g[0]+l*w[0])/N;for(let i=1;i<=d;i++)w[i]-=.8*(g[i]+l*w[i])/N;}
 return t=>{let u=t.L+w[0];t.F.forEach((y,i)=>u+=w[i+1]*(y-mu[i])/sd[i]);return sig(u);};}
const st0=Math.floor(n*.25),pm=Array(n).fill(null),ls=[];for(let j=0;j<6;j++){const a=Math.floor(st0+(n-st0)*j/6),b=Math.floor(st0+(n-st0)*(j+1)/6),T=F.slice(0,a).filter(Boolean),c=Math.floor(T.length*.75);let bl=1e9,bs=1e9;for(const l of[30,100,300,1000,3000,10000,1e6]){const m=fit(T.slice(0,c),l),s=ms(T.slice(c).map(t=>ll(m(t),t.y))).m;if(s<bs){bs=s;bl=l;}}ls.push(bl);const m=fit(T,bl);for(let i=a;i<b;i++)if(F[i])pm[i]=m(F[i]);}
const I=[...Array(n).keys()].filter(i=>pm[i]!=null);console.log('\n(B) residual model, ridge picks',ls.join(','),'| test favourites',I.length,'log-loss gain vs Kalshi mid',sh(ms(I.map(i=>ll(sig(F[i].L),F[i].y)-ll(pm[i],F[i].y)))).replace(/\+0\.000/,'+0.000'),' ×1000:',f(ms(I.map(i=>ll(sig(F[i].L),F[i].y)-ll(pm[i],F[i].y))).m*1e3,2));
const E=i=>pm[i]*100-F[i].k-feeP(F[i].k),V2={};const bm=(z,i)=>i>=st0?z:null;const B2=base.map(bm);
for(const g of[0,1,2,3])V2[`model 70–93¢ ≥ +${g}`]=X.map((x,i)=>pm[i]!=null&&F[i].k>=70&&F[i].k<=93&&E(i)>=g?bet(x,{c:F[i].v,k:F[i].k}):null);for(const g of[-3,-2,-1,0,1])V2[`18a AND model ≥ +${g}`]=base.map((z,i)=>z&&pm[i]!=null&&F[i].v===z.c&&E(i)>=g?z:null);
console.log('   18a on the same test rounds',st(B2));for(const k in V2){const d=[];for(let i=st0;i<n;i++)d.push((V2[k][i]?.pnl||0)-(base[i]?.pnl||0));const L=d.length;console.log(`   ${k.padEnd(24)} ${st(V2[k]).padEnd(36)} Δ ${sh(ms(d))} | thirds ${[0,1,2].map(i=>f(ms(d.slice(Math.floor(L*i/3),Math.floor(L*(i+1)/3))).m,2)).join('/')}`);}
