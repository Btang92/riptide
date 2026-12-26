// Dec 26 morning. PRE-REGISTERED (committed before any result was read) CHRISTMAS / THIN-MARKET recheck under 18a at the 4:00 lock.
// Question: do thin holiday markets need their own handling (sit out)? Rebuilt rounds from Kalshi's API (kx.json → khist/kxfull → rounds.json).
// Thin measure, causal: log( volume over the last 24 h ÷ median of the same 24-h clock span over each of the previous 14 days ).
//   H1: skip 18a bets when Coinbase BTC-USD 24-h log ratio < −0.30 (volume below ~74% of normal).
//   H2: skip 18a bets when Kalshi KXBTC15M 24-h log ratio < −0.30.
// Fixed thresholds, nothing fitted. PASS = Δ vs live 18a > 2 SE (¢/round, all scored rounds), older AND newer half Δ ≥ 0, 150+ live bets.
// Also reported (descriptive, not a test): 18a by week, Christmas window Dec 24 12:00 ET → Dec 26 12:00 ET, Dec 19 12:00 UTC → now.
import fs from 'fs';import {R,feeP} from './sim.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),C=J('lab/data/candles.json'),KX=J('lab/data/kxfull.json'),M=6e4,H=36e5,D=24*H;
const f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/n;return{m,n,se:n>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n):0};};
const st=A=>{const b=A.filter(Boolean),v=ms(b.map(x=>x.pnl));return`${v.n} bets ${(b.filter(x=>x.won).length/(v.n||1)*100).toFixed(0)}% ${f(v.m,1)}±${v.se.toFixed(1)}¢/ct`;};
const r18=a=>{if(!a||!a.f||a.ya==null||a.na==null||a.ya>=100||a.na>=100)return null;const c=a.pu>=.5?1:0,k=c?a.ya:a.na,p=Math.max(a.pu,1-a.pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=a.ya>=a.na?1:0,g=v?a.ya:a.na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
const ct=Object.keys(C).map(Number).sort((a,b)=>a-b),cv=new Map();{let c=0;for(const t of ct){cv.set(t,c);c+=C[t][5]||0;}}
const sumC=(a,b)=>{if(!cv.has(a)||!cv.has(b))return null;return cv.get(b)-cv.get(a);};
const kV=new Map(Object.entries(KX).map(([t,c])=>[+t,c.reduce((s,x)=>s+(x[3]||0),0)])),sumK=(a,b)=>{let s=0,c=0;for(let t=a;t<b;t+=9e5){const v=kV.get(t);if(v){s+=v;c++;}}return c>=(b-a)/9e5*.8?s:null;};
const med=a=>{const s=a.filter(x=>x>0).sort((x,y)=>x-y);return s.length>=10?s[s.length>>1]:null;},rel=(fn,t)=>{const x=fn(t-D,t),m=med([...Array(14).keys()].map(d=>fn(t-D-(d+1)*D,t-(d+1)*D)));return x&&m?Math.log(x/m):null;};
const X=R.map(o=>{const z=r18(o.at[240]);const won=z?z.c===o.up:null;return{t:o.t,z:z?{...z,won,pnl:(won?100-z.k:-z.k)-feeP(z.k)}:null,cb:rel(sumC,o.t),kx:rel(sumK,o.t)};}).filter(x=>x.cb!=null&&x.kx!=null);
const n=X.length,iso=t=>new Date(t).toISOString().slice(0,16);console.log(`scored rounds ${n} (${iso(X[0].t)} → ${iso(X[n-1].t)} UTC), 18a ${st(X.map(x=>x.z))}`);
const rule=g=>X.map(x=>g(x)?null:x.z),dl=(A,a,b)=>ms(X.slice(a,b).map((x,i)=>(A[a+i]?.pnl||0)-(x.z?.pnl||0)));
for(const[nm,g]of[['H1 skip Coinbase-thin',x=>x.cb<-.3],['H2 skip Kalshi-thin',x=>x.kx<-.3]]){const A=rule(g),w=dl(A,0,n),a=dl(A,0,n>>1),b=dl(A,n>>1,n),sk=X.filter(g);
 console.log(`${nm}: removes ${st(sk.map(x=>x.z))} | Δ ${f(w.m)}±${w.se.toFixed(3)} ¢/round (${(w.m/(w.se||1)).toFixed(1)} SE); older ${f(a.m)} newer ${f(b.m)} | thin rounds ${sk.length} → ${w.m>2*w.se&&a.m>=0&&b.m>=0&&X.filter(x=>x.z).length>=150?'PASS':'FAIL'}`);}
const wk=[];for(let t=Date.parse('2026-11-22T00:00Z');t<X[n-1].t;t+=7*D)wk.push(t);
console.log('by week (Sun 00 UTC):');for(const t of wk){const S=X.filter(x=>x.t>=t&&x.t<t+7*D);console.log(`  ${iso(t).slice(0,10)} ${st(S.map(x=>x.z))} | median Coinbase rel ${f(S.map(x=>x.cb).sort((a,b)=>a-b)[S.length>>1]||0,2)} Kalshi rel ${f(S.map(x=>x.kx).sort((a,b)=>a-b)[S.length>>1]||0,2)}`);}
const win=(a,b,l)=>{const S=X.filter(x=>x.t>=Date.parse(a)&&x.t<Date.parse(b));console.log(`  ${l}: ${st(S.map(x=>x.z))}, rounds ${S.length}, median Coinbase rel ${f(S.map(x=>x.cb).sort((p,q)=>p-q)[S.length>>1]||0,2)}`);};
win('2026-12-24T17:00Z','2026-12-26T17:00Z','Christmas Dec 24 12 ET → Dec 26 12 ET');win('2026-12-19T12:00Z','2027-01-01T00:00Z','since Dec 19 12:00 UTC');win('2026-11-26T05:00Z','2026-11-30T05:00Z','Thanksgiving Nov 26–29 ET');
win('2026-11-22T00:00Z','2027-01-01T00:00Z','since Nov 22');win('2026-12-17T23:15Z','2027-01-01T00:00Z','since Dec 17 23:15');
