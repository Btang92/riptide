// Dec 16 morning (A2). HOLDOUT for the wide band found in test-1216.mjs A: rounds BEFORE Nov 2 20:00 UTC (no late-tick entries there), raw read,
// at 4:00 and 5:00 minute closes (real entry ~4:45 sits between). Settings fixed in advance from the search; nothing is re-picked here.
import fs from 'fs';import {R} from './sim.mjs';import {pUp} from './lib.mjs';import {st,pr,fee} from './test-1215-eve.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json')),SV=JSON.parse(fs.readFileSync('lab/data/khist-server.json')),T=Date.UTC(2026,10,2,20);
const CF={live:[75,90,3,1],'60–90 m1 +91–93':[60,90,1,1],'60–92 m1':[60,92,1,0],'60–92 m3':[60,92,3,0],'78–90 m0 +91–93':[78,90,0,1],'82–90 m0 +91–93':[82,90,0,1]};
const g=(pu,ya,na,[lo,hi,m,add])=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=lo&&k<=hi&&p-k-fee(k)>=m)return{c,k};const fv=ya>=na?1:0,q=fv?ya:na;return add&&q>=91&&q<=93&&fv===c?{c,k:q}:null;};
const mk=(up,z)=>z?{...z,won:z.c===up,pnl:(z.c===up?100-z.k:-z.k)-fee(z.k)}:null;
const t0=R[0].t,X=[];
for(const o of SV)if(o.start<t0){const r={t:o.start,e:{}};for(const s of [240,300]){const q=o.cps?.[s],w=o.start+s*1000-6e4;if(!q||q.ya==null||q.na==null||!C[w])continue;const p=[];for(let i=60;i>=0;i--){const x=C[w-i*6e4];if(x)p.push(x[4]);}if(p.length<40)continue;let v=0;for(let i=1;i<p.length;i++)v+=Math.log(p[i]/p[i-1])**2;const pu=pUp(C[w][4],o.strike,900-s,Math.sqrt(v/(p.length-1)/60));r.e[s]={};for(const k in CF)r.e[s][k]=mk(o.up,g(pu,q.ya,q.na,CF[k]));}if(r.e[240]&&r.e[300])X.push(r);}
const n1=X.length;for(const o of R){const r={t:o.t,e:{}};for(const s of [240,300]){const a=o.at[s];if(!a||!a.f)continue;r.e[s]={};for(const k in CF)r.e[s][k]=mk(o.up,g(a.pu,a.ya,a.na,CF[k]));}if(r.e[240]&&r.e[300])X.push(r);}
for(const[nm,A]of[['HOLDOUT Sep 20–Nov 2',X.filter(o=>o.t<T)],[' part 1 (server history)',X.slice(0,n1)],[' part 2 (rebuilt to Nov 2)',X.slice(n1).filter(o=>o.t<T)],['search period Nov 2– (replay)',X.filter(o=>o.t>=T)]])for(const s of [240,300]){console.log(`\n${nm}, ${s/60}:00, ${A.length} rounds: live ${st(A.map(o=>o.e[s].live))}`);
 for(const k in CF)if(k!=='live')console.log(`   ${k.padEnd(18)} ${st(A.map(o=>o.e[s][k]))} | vs live ${pr(A,o=>o.e[s][k],o=>o.e[s].live)} | added bets ${st(A.map(o=>o.e[s][k]&&!o.e[s].live?o.e[s][k]:null))}`);}
