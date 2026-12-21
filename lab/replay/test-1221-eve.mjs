// Dec 21 evening. Two families never tested before, at the 4:00 lock next to 18a (live BTC side):
// (A) COINBASE PREMIUM: Coinbase BTC-USD vs Binance BTCUSDT × Coinbase USDT-USD (US spot demand vs offshore), in bps.
//     Inputs, positive = Coinbase richer (US buying, read as UP): level minus 24-h mean, 15-min mean minus 24-h mean, change over 1/5/15/60 min, change since the open.
// (B) BTC–ETH COUPLING (unsigned): correlation of 1-min returns over the last 60 min, and minus its 24-h value; BTC's own move since the open net of ETH (beta from the last 24 h), in σ units (signed).
// (1) log-loss gain over Kalshi's 4:00 mid on unseen folds; (2) skip / 2× 18a bets by causal third among earlier 18a bets, expanding WF Q2–Q4, slid-in-time null;
// (3) ridge model bets; (4) untouched holdout: server Kalshi history before the rebuilt rounds (Sep 20–Oct 17), read recomputed from Coinbase candles.
// Data: lab/data/candles.json (lab/replay/candles.mjs), lab/data/alts.json (lab/book/fetch.mjs 2026-09-19 <yesterday>), lab/usdt/minutes.json (lab/usdt/fetch.mjs).
// Usage: node lab/replay/test-1221-eve.mjs [nulls=200]
import fs from 'fs';import {R,feeP} from './sim.mjs';import {pUp} from './lib.mjs';import {C,feat,UNS} from './premfeat.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4,DAY=864e5,NULLS=+(process.argv[2]??200);

const f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/n;return{m,n,se:n>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n):0};};
const sh=v=>`${f(v.m)}±${v.se.toFixed(3)} (${(v.m/(v.se||1)).toFixed(1)} SE)`,st=A=>{const b=A.filter(Boolean),v=ms(b.map(x=>x.pnl));return`${v.n} ${f(v.m,1)}±${v.se.toFixed(1)}¢`;};
const r18=a=>{const c=a.pu>=.5?1:0,k=c?a.ya:a.na,p=Math.max(a.pu,1-a.pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=a.ya>=a.na?1:0,g=v?a.ya:a.na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
// premium series per minute (minute-open key, close prices)
const X=R.filter(o=>{const a=o.at[240];if(!(a&&a.f&&a.ya>0&&a.na>0&&a.ya<100&&a.na<100))return false;o.z=feat(o.t);return o.z;}),n=X.length,iso=t=>new Date(t).toISOString().slice(0,16),q=i=>Math.floor(n*i/4);
const bet=(o,z)=>z?{...z,won:z.c===o.up,pnl:(z.c===o.up?100-z.k:-z.k)-feeP(z.k)}:null,base=X.map(o=>bet(o,r18(o.at[240])));
console.log(n,'rounds',iso(X[0].t),'→',iso(X[n-1].t),'of',R.length,'| 18a',st(base),'| Q',[0,1,2,3].map(i=>st(base.slice(q(i),q(i+1)))).join(' / '));
const cl=p=>Math.min(.99,Math.max(.01,p)),lg=p=>Math.log(cl(p)/(1-cl(p))),sig=z=>1/(1+Math.exp(-z)),ll=(p,y)=>-Math.log(y?cl(p):1-cl(p));
const mid=X.map(o=>(o.at[240].ya+100-o.at[240].na)/200),Y=X.map(o=>o.up),off=mid.map(lg),F=Object.keys(X[0].z),cut=[0,1,2,3,4,5,6].map(j=>Math.floor(n*(.25+.75*j/6))),col=Object.fromEntries(F.map(k=>[k,X.map(o=>o.z[k])]));
// unsigned inputs enter the probability model as interactions with the favourite's log-odds direction (they can only sharpen or soften the price)
const colM=Object.fromEntries(F.map(k=>[k,UNS.has(k)?X.map((o,i)=>o.z[k]*off[i]):col[k]]));
function solve(A,b){const k=b.length;A=A.map((r,i)=>[...r,b[i]]);for(let i=0;i<k;i++){let p=i;for(let j=i+1;j<k;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;[A[i],A[p]]=[A[p],A[i]];for(let j=i+1;j<k;j++){const m=A[j][i]/A[i][i];for(let l=i;l<=k;l++)A[j][l]-=m*A[i][l];}}const x=Array(k);for(let i=k-1;i>=0;i--){let s=A[i][k];for(let j=i+1;j<k;j++)s-=A[i][j]*x[j];x[i]=s/A[i][i];}return x;}
function fit(I,V,lam){const K=V.length,mu=V.map(v=>ms(I.map(i=>v[i])).m),sd=V.map((v,j)=>Math.sqrt(ms(I.map(i=>(v[i]-mu[j])**2)).m)||1),z=i=>V.map((v,j)=>Math.max(-4,Math.min(4,(v[i]-mu[j])/sd[j]))),Z=I.map(z);let w=Array(K).fill(0);for(let it=0;it<5;it++){const H=w.map((_,a)=>w.map((_,b)=>a===b?lam:0)),g=w.map(v=>-lam*v);I.forEach((i,r)=>{const x=Z[r],p=sig(off[i]+x.reduce((s,v,j)=>s+v*w[j],0)),e=Y[i]-p,h=p*(1-p);for(let a=0;a<K;a++){g[a]+=x[a]*e;for(let b=0;b<K;b++)H[a][b]+=h*x[a]*x[b];}});const d=solve(H,g);w=w.map((v,j)=>v+d[j]);}return{w,mu,sd,p:i=>sig(off[i]+z(i).reduce((s,v,j)=>s+v*w[j],0))};}
const all=[...Array(n).keys()],oos=(V,lam)=>{const p=Array(n).fill(null);for(let j=0;j<6;j++){const m=fit(all.slice(0,cut[j]),V,lam);for(let i=cut[j];i<cut[j+1];i++)p[i]=m.p(i);}return p;},gain=p=>ms(all.slice(cut[0]).map(i=>ll(mid[i],Y[i])-ll(p[i],Y[i])));
const PN=(A,i)=>(A[i]?.pnl||0)*(A[i]?.w??1),dl=(A,a,b)=>{const d=[];for(let i=a;i<b;i++)d.push(PN(A,i)-PN(base,i));return d;};
function wf(V,cuts){const pool=[],pk=[];let tb=0,ch=0;for(let j=1;j<cuts.length-1;j++){let b=null,bv=0;for(const k in V){const m=ms(dl(V[k],cuts[0],cuts[j])).m;if(m>bv){bv=m;b=k;}}pk.push(b||'18a');const A=b?V[b]:base;for(let i=cuts[j];i<cuts[j+1];i++){pool.push(PN(A,i)-PN(base,i));if(A[i])tb++;if(PN(A,i)!==PN(base,i))ch++;}}return{pk,v:ms(pool),tb,ch,last:ms(pool.slice(-(cuts.at(-1)-cuts.at(-2))))};}
const pw=(L,w)=>console.log(`${L}: ${w.pk.join(' → ')}: ${sh(w.v)} ¢/round, ${w.tb} test bets (${w.ch} changed); newest fold ${sh(w.last)}`);
const tile=g=>{const s=[];return g.map((x,i)=>{if(!base[i])return null;let r=null,lo=0,hi=s.length;while(lo<hi){const m=lo+hi>>1;s[m]<x?lo=m+1:hi=m;}if(s.length>=60)r=lo/s.length<1/3?0:lo/s.length<2/3?1:2;s.splice(lo,0,x);return r;});};
const sgn=X.map(o=>o.at[240].pu>=.5?1:-1),toBet=(k,v)=>UNS.has(k)?v:v.map((x,i)=>x*sgn[i]),C4=[0,1,2,3,4].map(q);
const gates=COL=>{const V={};for(const k of F){const t=tile(toBet(k,COL[k]));V[k+': skip low']=base.map((z,i)=>t[i]===0?null:z);V[k+': skip high']=base.map((z,i)=>t[i]===2?null:z);V[k+': 2× low']=base.map((z,i)=>z&&t[i]===0?{...z,w:2}:z);V[k+': 2× high']=base.map((z,i)=>z&&t[i]===2?{...z,w:2}:z);}return V;};
const show=(V,a=6)=>{const r=Object.keys(V).map(k=>({k,v:ms(dl(V[k],0,n))})).sort((a,b)=>b.v.m/(b.v.se||1)-a.v.m/(a.v.se||1));console.log(`${r.length} settings, ${r.filter(x=>x.v.m>0).length} positive; best:`);r.slice(0,a).forEach(x=>console.log(`  ${x.k.padEnd(28)} ${sh(x.v)} Q ${[0,1,2,3].map(i=>f(ms(dl(V[x.k],q(i),q(i+1))).m,2)).join('/')} | ${st(V[x.k])}`));return r;};
const sdw=1/Math.sqrt(mid.reduce((a,p)=>a+p*(1-p),0));
console.log('\ninput: mean, sd | slope over Kalshi per 1 sd | log-loss gain ×1000 unseen | 18a bets by causal third, low/mid/high (signed toward the bet unless unsigned)');
for(const k of F){const v=ms(col[k]),sd=Math.sqrt(ms(col[k].map(x=>(x-v.m)**2)).m),m=fit(all,[colM[k]],1),g=gain(oos([colM[k]],30)),t=tile(toBet(k,col[k]));console.log(`  ${k.padEnd(16)} ${f(v.m,2)}, ${sd.toFixed(2)} | ${f(m.w[0])} (${(m.w[0]/sdw).toFixed(1)} SE) | ${f(g.m*1e3,2)}±${(g.se*1e3).toFixed(2)} | ${[0,1,2].map(u=>st(base.filter((z,i)=>t[i]===u))).join(' / ')}`);}
const V=gates(col),rk=show(V),best=rk[0].v.m/(rk[0].v.se||1),w=wf(V,C4);pw('gates WF Q2–Q4',w);
let h=0,hw=0;for(let j=0;j<NULLS;j++){const s=Math.floor(n*(.05+.9*Math.random())),B=gates(Object.fromEntries(F.map(k=>[k,all.map(i=>col[k][(i+s)%n])])));let mx=-9;for(const k in B){const v=ms(dl(B[k],0,n));mx=Math.max(mx,v.m/(v.se||1));}if(mx>=best)h++;if(wf(B,C4).v.m>=w.v.m)hw++;}
if(NULLS)console.log(`slid-in-time null: best ≥ ours ${(h/NULLS*100).toFixed(0)}%, WF ≥ ours ${(hw/NULLS*100).toFixed(0)}%`);
const W={};for(const lam of[30,300]){const p=oos(F.map(k=>colM[k]),lam),g=gain(p);console.log(`ridge λ${lam}, all inputs: log-loss gain ×1000 ${f(g.m*1e3,2)}±${(g.se*1e3).toFixed(2)}`);
 for(const m of[0,1,2,3])for(const lo of[10,60]){const mk=X.map((o,i)=>{if(p[i]==null)return null;for(const c of[1,0]){const k=c?o.at[240].ya:o.at[240].na,e=(c?p[i]:1-p[i])*100;if(k>=lo&&k<=93&&e>=k+feeP(k)+m)return bet(o,{c,k});}return null;}),L=`λ${lam} ${lo}–93¢ m${m}`;W['model alone '+L]=mk.map((z,i)=>i<cut[0]?base[i]:z);W['18a + model '+L]=base.map((z,i)=>z||mk[i]);}}
show(W,3);pw('model rules WF (folds 2–6)',wf(W,cut));
// untouched holdout: server rounds before the rebuilt span; the 6 best gates fixed as found above
const read=(t,strike)=>{const c=C[t+180e3];if(!c)return null;let v=0,k=0;for(let i=0;i<60;i++){const a=C[t+180e3-i*M],b=C[t+180e3-(i+1)*M];if(a&&b){v+=Math.log(a[4]/b[4])**2;k++;}}return k<40?null:pUp(c[4],strike,660,Math.sqrt(v/k/60));};
const H=J('lab/data/khist-server.json').filter(r=>r.start<R[0].t&&r.cps?.[240]&&r.up!=null).map(r=>{const q=r.cps[240];if(!(q.ya>0&&q.na>0&&q.ya<100&&q.na<100))return null;const pu=read(r.start,r.strike),z=pu==null?null:feat(r.start);if(!z)return null;const a={ya:q.ya,na:q.na,pu};return{t:r.start,up:r.up,a,z,b:bet({up:r.up},r18(a))};}).filter(Boolean);
console.log(`\nUNTOUCHED ${H.length} rounds ${iso(H[0].t)} → ${iso(H.at(-1).t)} | 18a ${st(H.map(o=>o.b))}`);
const thirds=k=>{const v=toBet(k,col[k]).filter((x,i)=>base[i]).sort((a,b)=>a-b);return[v[Math.floor(v.length/3)],v[Math.floor(2*v.length/3)]];};
for(const x of rk.slice(0,6)){const[k,rule]=x.k.split(': '),[t1,t2]=thirds(k),tt=v=>v<t1?0:v<t2?1:2,d=H.filter(o=>o.b).map(o=>{const v=(UNS.has(k)?1:(o.a.pu>=.5?1:-1))*o.z[k],g=tt(v),hit=(rule.endsWith('low')&&g===0)||(rule.endsWith('high')&&g===2);return!hit?0:rule.startsWith('skip')?-o.b.pnl:o.b.pnl;});
 console.log(`  ${x.k.padEnd(28)} searched ${sh(ms(dl(V[x.k],0,n)))} | untouched Δ per 18a bet ${sh(ms(d))}`);}
for(const k of F){const[t1,t2]=thirds(k),L=[0,1,2].map(g=>H.filter(o=>{if(!o.b)return false;const v=(UNS.has(k)?1:(o.a.pu>=.5?1:-1))*o.z[k];return(v<t1?0:v<t2?1:2)===g;}).map(o=>o.b));console.log(`  thirds ${k.padEnd(16)} ${L.map(st).join(' / ')}`);}
