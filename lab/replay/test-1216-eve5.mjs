// Dec 16 evening (C3). HOLDOUT for the two exits that survived real trades in test-1216-eve3.mjs (stop at entry −20¢; read < 0.4), rules fixed in advance:
// rebuilt minute closes, 18a raw read entering at 4:00 and at 5:00, checks at every later checkpoint to 10:00, bid −1¢, exit fee. Minute closes of BTC and
// Kalshi are taken at the same second, so the stale-quote problem does not apply here.
import fs from 'fs';import {R} from './sim.mjs';import {pUp} from './lib.mjs';import {fee,ms,f,st,rule} from './test-1215-eve.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json')),SV=JSON.parse(fs.readFileSync('lab/data/khist-server.json')),S=[240,300,360,420,480,600],t0=R[0].t,X=[];
for(const o of SV)if(o.start<t0){const at={};for(const s of S){const q=o.cps?.[s],w=o.start+s*1e3-6e4;if(!q||q.ya==null||q.na==null||!C[w])continue;const p=[];for(let i=60;i>=0;i--){const x=C[w-i*6e4];if(x)p.push(x[4]);}if(p.length<40)continue;let v=0;for(let i=1;i<p.length;i++)v+=Math.log(p[i]/p[i-1])**2;at[s]={ya:q.ya,na:q.na,pu:pUp(C[w][4],o.strike,900-s,Math.sqrt(v/(p.length-1)/60))};}X.push({t:o.start,up:o.up,at});}
X.sort((a,b)=>a.t-b.t);const n1=X.length;X.push(...R);const T=Date.UTC(2026,10,2,20);
const RU={'stop entry −20':(x,e)=>x.bid<=e.k-20,'read < 0.4':x=>x.p<.4,'read < 0.5':x=>x.p<.5,'bid − fee ≥ read + 3':x=>x.bid-fee(x.bid)>=x.p*100+3,'read fell ≥ 20':(x,e)=>(e.p0-x.p)*100>=20};
for(const s0 of[240,300])for(const[nm,A]of[['HOLDOUT Sep 20–Nov 2',X.filter(o=>o.t<T)],['Nov 2– (same weeks as the real-tick test)',X.filter(o=>o.t>=T)]]){
 const E=A.map(o=>{const a=o.at[s0],z=a&&rule(a.pu,a.ya,a.na);if(!z)return null;const won=z.c===o.up;return{...z,won,p0:z.c?a.pu:1-a.pu,pnl:(won?100-z.k:-z.k)-fee(z.k),T:S.filter(s=>s>s0&&o.at[s]?.ya!=null&&o.at[s]?.na!=null).map(s=>{const b=o.at[s];return{p:z.c?b.pu:1-b.pu,bid:100-(z.c?b.na:b.ya)-1};})};});
 console.log(`\n${nm}, entry ${s0/60}:00, ${A.length} rounds: hold ${st(E)}`);
 for(const k in RU){const ex=[];const D=E.map(e=>{const x=e&&e.T.find(x=>x.bid>=1&&RU[k](x,e));if(!x)return 0;const d=x.bid-e.k-fee(e.k)-fee(x.bid)-e.pnl;ex.push([d,e.won]);return d;});const m=ms(D);console.log(`   ${k.padEnd(22)} ${f(m.m)}±${m.se.toFixed(3)} ¢/round (${(m.m/(m.se||1)).toFixed(1)} SE), ${ex.length} exits, ${ex.filter(v=>v[1]).length} would have won, ${f(ms(ex.map(v=>v[0])).m,1)}¢ per exit`);}}
