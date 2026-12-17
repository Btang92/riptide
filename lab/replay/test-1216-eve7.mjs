// Dec 16 evening (D5). Open leads picked on recorded (stale) asks, re-scored at real fills: learned blocks on/off; wider band 70–92¢ (trades were only
// fetched for favourites ≥68¢, so the 60–69¢ part of the morning's 60–92 watch is not covered).
import fs from 'fs';import {fee,ms,f,st} from './test-1215-eve.mjs';
const W=JSON.parse(fs.readFileSync('lab/data/entry-trades.json')),A=JSON.parse(fs.readFileSync('lab/data/calls.json')).sort((a,b)=>a.start-b.start).filter(c=>W[c.start]?.length&&c.winner);
const E=(c,lo,hi,m,add)=>{const up=c.call==='UP',k=up?c.ya:c.na;if(!((k>=lo&&k<=hi&&c.prob*100-k-fee(k)>=m)||(add&&k>=91&&k<=93&&k>=Math.max(c.ya,c.na))))return null;const z=W[c.start].find(x=>x[0]>=1000&&x[2]===(up?1:0)),r=z?(up?z[1]:100-z[1]):k,won=c.call===c.winner,y=v=>({k:v,won,pnl:(won?100-v:-v)-fee(v)});return{rec:y(k),real:y(r)};};
const blk=c=>/learned block/.test(c.skipWhy||'');const live=A.map(c=>E(c,75,90,3,1));
const show=(n,X)=>console.log(`${n.padEnd(34)} recorded ${st(X.map(e=>e?.rec))} | real ${st(X.map(e=>e?.real))}`);
show('live rule, kept by blocks',live.map((e,i)=>blk(A[i])?null:e));show('live rule, removed by blocks',live.map((e,i)=>blk(A[i])?e:null));
const D=ms(live.map((e,i)=>e&&blk(A[i])?e.real.pnl:0));console.log(`   blocks off vs on at real fills ${f(D.m)}±${D.se.toFixed(3)} ¢/round over ${A.length} rounds`);
for(const[n,a]of[['70–92 m1',[70,92,1,0]],['70–92 m3',[70,92,3,0]]]){const X=A.map(c=>E(c,...a));show(n,X);show('   added vs live',X.map((e,i)=>live[i]?null:e));const d=ms(X.map((e,i)=>(e?.real.pnl||0)-(live[i]?.real.pnl||0)));console.log(`   vs live at real fills ${f(d.m)}±${d.se.toFixed(3)}`);}
