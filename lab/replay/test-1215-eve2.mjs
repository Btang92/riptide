// Dec 15 eve (A2): which server tick should make the call? Walk-forward on the server's own checkpoints (real clock, real asks, its own read).
// Two decision reads: raw, and "app" = calibrated the way the live app does it (causal: last recorded prob−rawProb for the same 5-pt bin × momentum).
import fs from 'fs';import {O,st,pr,ms,fee,f,rule} from './test-1215-eve.mjs';
const calls=JSON.parse(fs.readFileSync('lab/data/calls.json')).sort((a,b)=>a.start-b.start),cps=JSON.parse(fs.readFileSync('lab/data/checkpoints.json'));
const B={};for(const x of cps)(B[x.start]??={})[x.s]=x;
const tab={},byT=new Map(O.map(o=>[o.t,o]));let chk=[0,0];
for(const c of calls){const o=byT.get(c.start);if(o){o.a={};for(const s of [120,180,240,300,360]){const b=B[c.start][s];if(!b||b.pu==null||b.ya==null||b.na==null)continue;
   const p=Math.max(b.pu,1-b.pu),d=tab[Math.min(19,Math.floor(p*20))]??0,q=Math.max(.5,p+d),pu=b.pu>=.5?q:1-q;const r=rule(pu,b.ya,b.na);o.a[s]=r?{...r,won:r.c===o.up,pnl:(r.c===o.up?100-r.k:-r.k)-fee(r.k)}:null;}
   chk[0]+=(!!o.a[240]===!!o.adj);chk[1]++;}
 if(!c.flipped&&c.rawProb!=null)tab[Math.min(19,Math.floor(c.rawProb*20))]=c.prob-c.rawProb;}
console.log('calibration rebuild: same bet/no-bet as recorded at the live tick',(chk[0]/chk[1]).toFixed(3));
const T0=Date.UTC(2026,10,2,20);
for(const[nm,k]of [['raw read','e'],['app read (calibrated)','a']])for(const[era,t0]of [['since Nov 2',T0],['since Nov 15',Date.UTC(2026,10,15)]]){
 const A=O.filter(o=>o.t>=t0&&[120,180,240,300,360].every(s=>s in o[k]));console.log(`\n${nm}, ${era}: ${A.length} rounds`);
 const n=A.length,Q=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)],V=[120,180,240,300,360];
 for(const s of V)console.log(`   cp ${s}: ${st(A.map(o=>o[k][s]))} | ${pr(A,o=>o[k][s],o=>o[k][240])} | quarters ${[0,1,2,3].map(i=>f(ms(A.slice(...Q(i)).map(o=>(o[k][s]?.pnl||0)-(o[k][240]?.pnl||0))).m,2)).join('/')}`);
 const P=[],pk=[],tb=[];for(let q=1;q<4;q++){const[a,b]=Q(q);let best=240,bv=-1e9;for(const s of V){const m=ms(A.slice(0,a).map(o=>o[k][s]?.pnl||0)).m;if(m>bv){bv=m;best=s;}}pk.push(best);for(const o of A.slice(a,b)){P.push((o[k][best]?.pnl||0)-(o[k][240]?.pnl||0));tb.push(o[k][best]);}}
 const p=ms(P);console.log(`   WF picks ${pk.join('/')} → ${f(p.m)}±${p.se.toFixed(3)} (${(p.m/p.se).toFixed(1)} SE), test bets ${st(tb)}`);}
