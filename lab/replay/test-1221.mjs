// Dec 21 morning. Two families never tested before, at the 4:00 lock next to 18a (live BTC side):
// (A) SAME-CLOCK REPEAT + PRICING DRIFT. Published stock result (Heston, Korajczyk & Sadka 2010): a half-hour's return tends to repeat at the same clock time on later days.
//     Inputs, positive = UP, all known by 4:00: average move (σ units) of the same 15-min clock slot over the last 1/3/5/7/14 days, whole round and 4:00→15:00 only; same weekday 7/14/21 days back;
//     and Kalshi's pricing misses (UP result − 4:00 mid): same slot over the last 3/7 days, and the last 4/8/16/32/96 rounds in a row.
// (B) ROUND-CENT PRICES: does an ask on a multiple of 5¢ (where human limit orders pile up) win more or less than the odd cents? Placebo = the other four remainders.
// (1) log-loss gain over Kalshi's 4:00 mid on unseen folds; (2) skip / 2× 18a bets by causal third among earlier 18a bets, expanding WF Q2–Q4, slid-in-time null; (3) ridge model bets (A only).
// Usage: node lab/replay/test-1221.mjs [nulls=200] [first start ISO] [last start ISO]
import fs from 'fs';import {R,feeP} from './sim.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),C=J('lab/data/candles.json'),M=6e4,DAY=864e5,NULLS=+(process.argv[2]??200),T0=Date.parse(process.argv[3]||'2020-01-01'),T1=Date.parse(process.argv[4]||'2100-01-01');
const f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/n;return{m,n,se:n>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n):0};};
const sh=v=>`${f(v.m)}±${v.se.toFixed(3)} (${(v.m/(v.se||1)).toFixed(1)} SE)`,st=A=>{const b=A.filter(Boolean),v=ms(b.map(x=>x.pnl));return`${v.n} ${f(v.m,1)}±${v.se.toFixed(1)}¢`;};
const r18=a=>{const c=a.pu>=.5?1:0,k=c?a.ya:a.na,p=Math.max(a.pu,1-a.pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=a.ya>=a.na?1:0,g=v?a.ya:a.na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
// history of Kalshi misses: server rounds first, rebuilt rounds on top
const miss={};for(const r of J('lab/data/khist-server.json')){const q=r.cps?.[240];if(q&&q.ya!=null&&q.na!=null&&r.up!=null)miss[r.start]=r.up-(q.ya+100-q.na)/200;}
for(const o of R){const q=o.at[240];if(q&&q.ya!=null&&q.na!=null)miss[o.t]=o.up-(q.ya+100-q.na)/200;}
const mv={},move=u=>{if(u in mv)return mv[u];const a=C[u],b=C[u+3*M],e=C[u+14*M];let v=0,c=0;for(let i=1;i<=60;i++){const x=C[u-i*M],y=C[u-(i+1)*M];if(x&&y){v+=Math.log(x[4]/y[4])**2;c++;}}
 if(!a||!b||!e||c<40||!v)return mv[u]=null;const s=Math.sqrt(v/c),cl=x=>Math.max(-4,Math.min(4,x));return mv[u]=[cl(Math.log(e[4]/a[3])/s/Math.sqrt(15)),cl(Math.log(e[4]/b[4])/s/Math.sqrt(11))];};
const mean=(L,min)=>{const v=L.filter(x=>x!=null);return v.length<min?null:v.reduce((s,x)=>s+x,0)/v.length;},seq=n=>[...Array(n).keys()].map(i=>i+1);
const feat=o=>{const z={};for(const[j,nm]of[[0,'slot'],[1,'slot rest']])for(const d of[1,3,5,7,14])z[`${nm} ${d}d`]=mean(seq(d).map(i=>move(o.t-i*DAY)?.[j]),Math.ceil(d*.6));
 z['same weekday 3w']=mean([7,14,21].map(i=>move(o.t-i*DAY)?.[1]),2);for(const d of[3,7])z[`slot miss ${d}d`]=mean(seq(d).map(i=>miss[o.t-i*DAY]),Math.ceil(d*.6));
 for(const k of[4,8,16,32,96])z[`miss last ${k}`]=mean(seq(k).map(i=>miss[o.t-i*15*M]),Math.ceil(k*.7));return Object.values(z).some(v=>v==null)?null:z;};
const X=R.filter(o=>{const a=o.at[240];if(o.t<T0||o.t>=T1||!(a&&a.f&&a.ya>0&&a.na>0&&a.ya<100&&a.na<100))return false;o.z=feat(o);return o.z;}),n=X.length,iso=t=>new Date(t).toISOString().slice(0,16),q=i=>Math.floor(n*i/4);
const bet=(o,z)=>z?{...z,won:z.c===o.up,pnl:(z.c===o.up?100-z.k:-z.k)-feeP(z.k)}:null,base=X.map(o=>bet(o,r18(o.at[240])));
console.log(n,'rounds',iso(X[0].t),'→',iso(X[n-1].t),'of',R.length,'| 18a',st(base),'| Q',[0,1,2,3].map(i=>st(base.slice(q(i),q(i+1)))).join(' / '));
const cl=p=>Math.min(.99,Math.max(.01,p)),lg=p=>Math.log(cl(p)/(1-cl(p))),sig=z=>1/(1+Math.exp(-z)),ll=(p,y)=>-Math.log(y?cl(p):1-cl(p));
const mid=X.map(o=>(o.at[240].ya+100-o.at[240].na)/200),Y=X.map(o=>o.up),off=mid.map(lg),F=Object.keys(X[0].z),cut=[0,1,2,3,4,5,6].map(j=>Math.floor(n*(.25+.75*j/6))),col=Object.fromEntries(F.map(k=>[k,X.map(o=>o.z[k])]));
function solve(A,b){const k=b.length;A=A.map((r,i)=>[...r,b[i]]);for(let i=0;i<k;i++){let p=i;for(let j=i+1;j<k;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;[A[i],A[p]]=[A[p],A[i]];for(let j=i+1;j<k;j++){const m=A[j][i]/A[i][i];for(let l=i;l<=k;l++)A[j][l]-=m*A[i][l];}}const x=Array(k);for(let i=k-1;i>=0;i--){let s=A[i][k];for(let j=i+1;j<k;j++)s-=A[i][j]*x[j];x[i]=s/A[i][i];}return x;}
function fit(I,V,lam){const K=V.length,mu=V.map(v=>ms(I.map(i=>v[i])).m),sd=V.map((v,j)=>Math.sqrt(ms(I.map(i=>(v[i]-mu[j])**2)).m)||1),z=i=>V.map((v,j)=>Math.max(-4,Math.min(4,(v[i]-mu[j])/sd[j]))),Z=I.map(z);let w=Array(K).fill(0);for(let it=0;it<5;it++){const H=w.map((_,a)=>w.map((_,b)=>a===b?lam:0)),g=w.map(v=>-lam*v);I.forEach((i,r)=>{const x=Z[r],p=sig(off[i]+x.reduce((s,v,j)=>s+v*w[j],0)),e=Y[i]-p,h=p*(1-p);for(let a=0;a<K;a++){g[a]+=x[a]*e;for(let b=0;b<K;b++)H[a][b]+=h*x[a]*x[b];}});const d=solve(H,g);w=w.map((v,j)=>v+d[j]);}return{w,p:i=>sig(off[i]+z(i).reduce((s,v,j)=>s+v*w[j],0))};}
const all=[...Array(n).keys()],oos=(V,lam)=>{const p=Array(n).fill(null);for(let j=0;j<6;j++){const m=fit(all.slice(0,cut[j]),V,lam);for(let i=cut[j];i<cut[j+1];i++)p[i]=m.p(i);}return p;},gain=p=>ms(all.slice(cut[0]).map(i=>ll(mid[i],Y[i])-ll(p[i],Y[i])));
const PN=(A,i)=>(A[i]?.pnl||0)*(A[i]?.w??1),dl=(A,a,b)=>{const d=[];for(let i=a;i<b;i++)d.push(PN(A,i)-PN(base,i));return d;};
function wf(V,cuts){const pool=[],pk=[];let tb=0,ch=0;for(let j=1;j<cuts.length-1;j++){let b=null,bv=0;for(const k in V){const m=ms(dl(V[k],cuts[0],cuts[j])).m;if(m>bv){bv=m;b=k;}}pk.push(b||'18a');const A=b?V[b]:base;for(let i=cuts[j];i<cuts[j+1];i++){pool.push(PN(A,i)-PN(base,i));if(A[i])tb++;if(PN(A,i)!==PN(base,i))ch++;}}return{pk,v:ms(pool),tb,ch,last:ms(pool.slice(-(cuts.at(-1)-cuts.at(-2))))};}
const pw=(L,w)=>console.log(`${L}: ${w.pk.join(' → ')}: ${sh(w.v)} ¢/round, ${w.tb} test bets (${w.ch} changed); newest fold ${sh(w.last)}`);
const tile=g=>{const s=[];return g.map((x,i)=>{if(!base[i])return null;let r=null,lo=0,hi=s.length;while(lo<hi){const m=lo+hi>>1;s[m]<x?lo=m+1:hi=m;}if(s.length>=60)r=lo/s.length<1/3?0:lo/s.length<2/3?1:2;s.splice(lo,0,x);return r;});};
const sgn=X.map(o=>o.at[240].pu>=.5?1:-1),toBet=v=>v.map((x,i)=>x*sgn[i]),C4=[0,1,2,3,4].map(q);
const gates=COL=>{const V={};for(const k of F){const t=tile(toBet(COL[k]));V[k+': skip low']=base.map((z,i)=>t[i]===0?null:z);V[k+': skip high']=base.map((z,i)=>t[i]===2?null:z);V[k+': 2× low']=base.map((z,i)=>z&&t[i]===0?{...z,w:2}:z);V[k+': 2× high']=base.map((z,i)=>z&&t[i]===2?{...z,w:2}:z);}return V;};
const show=(V,a=6)=>{const r=Object.keys(V).map(k=>({k,v:ms(dl(V[k],0,n))})).sort((a,b)=>b.v.m/(b.v.se||1)-a.v.m/(a.v.se||1));console.log(`${r.length} settings, ${r.filter(x=>x.v.m>0).length} positive; best:`);r.slice(0,a).forEach(x=>console.log(`  ${x.k.padEnd(28)} ${sh(x.v)} Q ${[0,1,2,3].map(i=>f(ms(dl(V[x.k],q(i),q(i+1))).m,2)).join('/')} | ${st(V[x.k])}`));return r[0].v.m/(r[0].v.se||1);};
const sdw=1/Math.sqrt(mid.reduce((a,p)=>a+p*(1-p),0));
console.log('\n(A) input: slope over Kalshi per 1 sd | log-loss gain ×1000 unseen | 18a bets by causal third, low/mid/high (signed toward the bet)');
for(const k of F){const m=fit(all,[col[k]],1),g=gain(oos([col[k]],30)),t=tile(toBet(col[k]));console.log(`  ${k.padEnd(16)} ${f(m.w[0])} (${(m.w[0]/sdw).toFixed(1)} SE) | ${f(g.m*1e3,2)}±${(g.se*1e3).toFixed(2)} | ${[0,1,2].map(u=>st(base.filter((z,i)=>t[i]===u))).join(' / ')}`);}
const V=gates(col),best=show(V),w=wf(V,C4);pw('A gates WF Q2–Q4',w);
let h=0,hw=0;for(let j=0;j<NULLS;j++){const s=Math.floor(n*(.05+.9*Math.random())),B=gates(Object.fromEntries(F.map(k=>[k,all.map(i=>col[k][(i+s)%n])])));let mx=-9;for(const k in B){const v=ms(dl(B[k],0,n));mx=Math.max(mx,v.m/(v.se||1));}if(mx>=best)h++;if(wf(B,C4).v.m>=w.v.m)hw++;}
if(NULLS)console.log(`slid-in-time null: best ≥ ours ${(h/NULLS*100).toFixed(0)}%, WF ≥ ours ${(hw/NULLS*100).toFixed(0)}%`);
const W={};for(const lam of[30,300]){const p=oos(F.map(k=>col[k]),lam),g=gain(p);console.log(`ridge λ${lam}, all inputs: log-loss gain ×1000 ${f(g.m*1e3,2)}±${(g.se*1e3).toFixed(2)}`);
 for(const m of[0,1,2,3])for(const lo of[10,60]){const mk=X.map((o,i)=>{if(p[i]==null)return null;for(const c of[1,0]){const k=c?o.at[240].ya:o.at[240].na,e=(c?p[i]:1-p[i])*100;if(k>=lo&&k<=93&&e>=k+feeP(k)+m)return bet(o,{c,k});}return null;}),L=`λ${lam} ${lo}–93¢ m${m}`;W['model alone '+L]=mk.map((z,i)=>i<cut[0]?base[i]:z);W['18a + model '+L]=base.map((z,i)=>z||mk[i]);}}
show(W,3);pw('A model rules WF (folds 2–6)',wf(W,cut));
console.log('\n(B) ask of our side by last digit mod 5: 18a bets | every 60–93¢ favourite | 75–90¢ favourites');
const fav=X.map(o=>{const a=o.at[240],c=a.ya>=a.na?1:0,k=c?a.ya:a.na;return k>=60&&k<=93?bet(o,{c,k}):null;});
for(let r=0;r<5;r++)console.log(`  ${r===0?'×5 ':'+'+r+' '}  ${st(base.filter(z=>z&&z.k%5===r))} | ${st(fav.filter(z=>z&&z.k%5===r))} | ${st(fav.filter(z=>z&&z.k>=75&&z.k<=90&&z.k%5===r))}`);
const VB={};for(let r=0;r<5;r++){VB[`skip mod5=${r}`]=base.map(z=>z&&z.k%5===r?null:z);VB[`2× mod5=${r}`]=base.map(z=>z&&z.k%5===r?{...z,w:2}:z);VB[`add fav 60–93 mod5=${r}`]=base.map((z,i)=>z||(fav[i]&&fav[i].k%5===r?fav[i]:null));}
show(VB,4);pw('B WF Q2–Q4',wf(VB,C4));
