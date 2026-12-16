// Dec 15 eve (A). LIVE CHECK TIMING: the server's checks run at a fixed second of each minute, not on the minute. "4:00" calls landed at ~4:12 until
// Nov 14, ~4:36 from then, ~4:45 since Dec 12. The replay assumes 4:00. Here the 18a rule is run on the server's OWN checkpoints (its read,
// its Kalshi asks, its real clock) at the tick before (cp 180 = 3:12/3:36/3:45), the live tick (cp 240) and the tick after (cp 300),
// and on its recorded calls (rawProb, and prob = after calibration). Paired ¢/round on rounds that have all ticks.
import fs from 'fs';
const D='lab/data/',calls=JSON.parse(fs.readFileSync(D+'calls.json')),cps=JSON.parse(fs.readFileSync(D+'checkpoints.json'));
const fee=a=>.07*a*(100-a)/100,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d);
const ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/n;return{m,n,se:n>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n):0};};
export const rule=(pu,ya,na)=>{if(pu==null||ya==null||na==null)return null;const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=90&&p-k-fee(k)>=3)return{c,k};const fv=ya>=na?1:0,g=fv?ya:na;return g>=91&&g<=93&&fv===c?{c:fv,k:g}:null;};
const B={};for(const x of cps)(B[x.start]??={})[x.s]=x;
const O=[];for(const c of calls){if(!c.winner)continue;const b=B[c.start];if(!b)continue;const up=c.winner==='UP'?1:0;
 const mk=z=>z?{...z,won:z.c===up,pnl:(z.c===up?100-z.k:-z.k)-fee(z.k)}:null;const o={t:c.start,up,T:{},e:{}};
 for(const s of [120,180,240,300,360])if(b[s]&&b[s].ya!=null&&b[s].na!=null&&b[s].pu!=null){o.T[s]=(b[s].at-c.start)/1000;o.e[s]=mk(rule(b[s].pu,b[s].ya,b[s].na));}
 const up1=(x,p)=>x==='UP'?p:1-p;o.ct=(c.ts-c.start)/1000;o.raw=mk(rule(up1(c.rawCall,c.rawProb),c.ya,c.na));o.adj=mk(rule(up1(c.call,c.prob),c.ya,c.na));O.push(o);}
O.sort((a,b)=>a.t-b.t);
const st=A=>{const X=A.filter(Boolean),m=ms(X.map(e=>e.pnl));return m.n?`${m.n} bets ${(X.filter(e=>e.won).length/m.n*100).toFixed(0)}% at ${(X.reduce((s,e)=>s+e.k,0)/m.n).toFixed(1)}¢ ${f(m.m,1)}±${m.se.toFixed(1)}`:'0 bets';};
const pr=(A,g,h)=>{const d=ms(A.map(o=>(g(o)?.pnl||0)-(h(o)?.pnl||0)));return`${f(d.m)}±${d.se.toFixed(3)} ¢/round (${(d.m/(d.se||1)).toFixed(1)} SE)`;};
const ERA={'Nov 2–Nov 14 (tick :12)':[Date.UTC(2026,10,2,20),Date.UTC(2026,10,13)],'Nov 15–Dec 11 (tick :36)':[Date.UTC(2026,10,15),Date.UTC(2026,11,11)],'Dec 12– (tick :45)':[Date.UTC(2026,11,12),9e15],'Nov 15– (ticks :36/:45)':[Date.UTC(2026,10,15),9e15],'  older half of that':[Date.UTC(2026,10,15),Date.UTC(2026,10,30,12)],'  newer half of that':[Date.UTC(2026,10,30,12),9e15]};
if(process.argv[1].endsWith('test-1215-eve.mjs'))for(const[k,[a,b]]of Object.entries(ERA)){const A=O.filter(o=>o.t>=a&&o.t<b&&[180,240,300].every(s=>s in o.e));const md=s=>{const v=A.map(o=>o.T[s]).sort((x,y)=>x-y);return v[v.length>>1]?.toFixed(0);};
 console.log(`\n${k}: ${A.length} rounds; tick times ${[120,180,240,300].map(md).join('/')} s`);
 for(const s of [120,180,240,300])console.log(`   18a at cp ${s} (${md(s)} s): ${st(A.map(o=>o.e[s]))} | vs live tick ${pr(A,o=>o.e[s],o=>o.e[240])}`);
 console.log(`   recorded calls raw ${st(A.map(o=>o.raw))}; calibrated (what the app decides on) ${st(A.map(o=>o.adj))} | adj vs raw ${pr(A,o=>o.adj,o=>o.raw)}`);}
export {O,st,pr,ms,fee,f};
