// Dec 15 eve (A3): the same tick question on rebuilt minute closes (Kalshi + Coinbase). 5:00 ≈ the live 4:45 tick, 6:00 ≈ the next tick (5:45), 4:00 = what research assumes.
// HOLDOUT = rounds before Nov 2 20:00 UTC, where the server-tick data (test-1215-eve2) has nothing. Also the server's older history before Oct 9.
import fs from 'fs';import {R} from './sim.mjs';import {O,st,pr,ms,fee,f,rule} from './test-1215-eve.mjs';
const S=[180,240,300,360,420,480],mk=(o,r)=>r?{...r,won:r.c===o.up,pnl:(r.c===o.up?100-r.k:-r.k)-fee(r.k)}:null;
const A=R.map(o=>{const e={};for(const s of S){const a=o.at[s];if(!a||!a.f){return null;}e[s]=mk(o,rule(a.pu,a.ya,a.na));}return{t:o.t,e,o};}).filter(Boolean);
const T=Date.UTC(2026,10,2,20),show=(nm,X)=>{console.log(`\n${nm}: ${X.length} rounds`);for(const s of S)console.log(`   ${s/60}:00 ${st(X.map(o=>o.e[s]))} | vs 5:00 ${pr(X,o=>o.e[s],o=>o.e[300])} | vs 4:00 ${pr(X,o=>o.e[s],o=>o.e[240])}`);};
show('rebuilt, all',A);show('HOLDOUT before Nov 2',A.filter(o=>o.t<T));show('Nov 2 –',A.filter(o=>o.t>=T));show('Nov 15 –',A.filter(o=>o.t>=Date.UTC(2026,10,15)));
const L=new Map(O.map(o=>[o.t,o])),P=A.filter(o=>o.t>=Date.UTC(2026,10,15)&&L.get(o.t)?.e[240]!==undefined&&L.get(o.t)?.e[300]!==undefined);
console.log(`\nsame rounds since Nov 15 (${P.length}): replay 4:00 ${st(P.map(o=>o.e[240]))}; server tick ~4:40 ${st(P.map(o=>L.get(o.t).e[240]))}; replay 5:00 ${st(P.map(o=>o.e[300]))}; server tick ~5:40 ${st(P.map(o=>L.get(o.t).e[300]))}; replay 6:00 ${st(P.map(o=>o.e[360]))}`);
console.log('   server ~4:40 vs replay 4:00',pr(P,o=>L.get(o.t).e[240],o=>o.e[240]),'; vs replay 5:00',pr(P,o=>L.get(o.t).e[240],o=>o.e[300]),'; server ~5:40 vs replay 4:00',pr(P,o=>L.get(o.t).e[300],o=>o.e[240]));
{let a=[0,0],b=[0,0];for(const o of P){const q=L.get(o.t);const x=o.o.at[240];}}
const SV=JSON.parse(fs.readFileSync('lab/data/khist-server.json'));const C=JSON.parse(fs.readFileSync('lab/data/candles.json'));
import {pUp} from './lib.mjs';const t0=R[0].t,H=[];for(const o of SV){if(o.start>=t0)continue;const e={};let ok=1;for(const s of S){const q=o.cps[s],w=o.start+s*1000-6e4,cm=C[w];if(!q||q.ya==null||q.na==null||!cm){ok=0;break;}const p=[];for(let i=60;i>=0;i--){const x=C[w-i*6e4];if(x)p.push(x[4]);}if(p.length<40){ok=0;break;}let v=0;for(let i=1;i<p.length;i++)v+=Math.log(p[i]/p[i-1])**2;e[s]=mk(o,rule(pUp(cm[4],o.strike,900-s,Math.sqrt(v/(p.length-1)/60)),q.ya,q.na));}if(ok)H.push({t:o.start,e});}
show('HOLDOUT 2: server history before the rebuild (Sep 20 –)',H);show('both holdouts',[...H,...A.filter(o=>o.t<T)]);
