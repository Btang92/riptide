// Dec 17 morning (G). TIMING + FRESH QUOTE together, paired on the SAME rounds since Nov 2, everything at REAL fills:
// the app's real calls (4:12–4:45, ~20 s old ask, calibrated or raw read) vs the same 18a rule decided at exactly 4:00 on same-second prices
// (fill = first real buy 1 s / 5 s / 10 s later). No setting is fitted. Split by quarter and by the app's clock era.
import fs from 'fs';import {R} from './sim.mjs';import {fee,ms,f,st,rule} from './test-1215-eve.mjs';
const LT=JSON.parse(fs.readFileSync('lab/data/lock-trades.json')),RT=JSON.parse(fs.readFileSync('lab/data/rest-trades.json')),C=new Map(JSON.parse(fs.readFileSync('lab/data/calls.json')).map(c=>[c.start,c]));
const mk=(k,won)=>k==null?null:{k,won,pnl:(won?100-k:-k)-fee(k)},nx=(T,c,s,w=20)=>{const z=T?.find(t=>t[0]>=s*1e3&&t[0]<(s+w)*1e3&&t[2]===c);return z?(c?z[1]:100-z[1]):null;};
const X=[];let nofill=0;
for(const o of R){const a=o.at[240],c=C.get(o.t);if(!a||!a.f||a.ya==null||!c||!c.winner||c.ya==null||c.na==null||o.t<Date.UTC(2026,10,2,20))continue;const s=(c.ts-c.start)/1e3;if(s<240||s>299)continue;
 if((c.winner==='UP'?1:0)!==(o.up?1:0))continue;
 const z=rule(a.pu,a.ya,a.na),app=(call,p)=>{const u=call==='UP'?1:0,y=rule(u?p:1-p,c.ya,c.na);if(!y)return null;const k=nx(RT[o.t],y.c,1);if(k==null){nofill++;return null;}return{...mk(k,y.c===o.up),c:y.c};};
 const L=[1,5,10].map(w=>{if(!z)return null;const k=nx(LT[o.t],z.c,w);if(k==null){nofill++;return null;}return{...mk(k,z.c===o.up),c:z.c};});
 X.push({t:o.t,s,cal:app(c.call,c.prob),raw:app(c.rawCall,c.rawProb),r1:L[0],r5:L[1],r10:L[2]});}
const n=X.length,d=(A,g,h)=>ms(A.map(x=>(x[g]?.pnl||0)-(x[h]?.pnl||0))),sh=v=>`${f(v.m)}±${v.se.toFixed(3)} ¢/round (${(v.m/(v.se||1)).toFixed(1)} SE)`;
console.log(n,'rounds',new Date(X[0].t).toISOString().slice(0,16),'→',new Date(X[n-1].t).toISOString().slice(0,16),'no fill',nofill);
const P={'all':X,...Object.fromEntries([0,1,2,3].map(q=>['Q'+(q+1),X.slice(Math.floor(n*q/4),Math.floor(n*(q+1)/4))])),'Q2–Q4':X.slice(Math.floor(n/4)),'clock ≤4:20':X.filter(x=>x.s<=260),'4:21–4:40':X.filter(x=>x.s>260&&x.s<=280),'>4:40':X.filter(x=>x.s>280)};
for(const[k,A]of Object.entries(P)){console.log(`\n${k} (${A.length}): app calibrated ${st(A.map(x=>x.cal))} | app raw ${st(A.map(x=>x.raw))} | 4:00 fresh ${st(A.map(x=>x.r1))}`);console.log(`   4:00 fresh − app calibrated ${sh(d(A,'r1','cal'))}; fill +5s ${sh(d(A,'r5','cal'))}; +10s ${sh(d(A,'r10','cal'))}; − app raw ${sh(d(A,'r1','raw'))}`);}
const g=(F)=>X.filter(F);const b=g(x=>x.cal&&x.r1&&x.cal.c===x.r1.c),oa=g(x=>x.cal&&!x.r1),or=g(x=>!x.cal&&x.r1);
console.log(`\nboth bet: app ${st(b.map(x=>x.cal))} vs 4:00 ${st(b.map(x=>x.r1))}\nonly the app bets: ${st(oa.map(x=>x.cal))}\nonly 4:00 bets: ${st(or.map(x=>x.r1))}`);
// (H) SAME CLOCK, MATCHED PRICES: decide on the 4:00 same-second read + ask, but buy when the app really calls (4:12–4:45, real fill). Needs no exact-second timer.
// Clean check: 18a was chosen on replay data up to Nov 18, so rounds from Nov 19 are the fair test for both.
for(const x of X){const o=R.find(r=>r.t===x.t),a=o.at[240],z=rule(a.pu,a.ya,a.na);x.late=z?{...mk(nx(LT[x.t],z.c,x.s-240+1,30)??nx(LT[x.t],z.c,1),z.c===o.up),c:z.c}:null;}
console.log('\n(H)');const T18=Date.UTC(2026,10,19,5);
for(const[k,A]of[['all',X],['Nov 2–18',X.filter(x=>x.t<T18)],['from Nov 19 (after 18a was chosen)',X.filter(x=>x.t>=T18)],['newest 25%',X.slice(Math.floor(n*.75))]])console.log(`${k} (${A.length}): app cal ${st(A.map(x=>x.cal))} | 4:00 prices, bought at the app's moment ${st(A.map(x=>x.late))}: Δ ${sh(d(A,'late','cal'))} | decided and bought at 4:00 ${st(A.map(x=>x.r1))}: Δ ${sh(d(A,'r1','cal'))}`);
