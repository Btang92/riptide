// Dec 17 evening. RESTING ORDERS AFTER THE 4:00 ENTRY under 18a (live BTC side), per-minute Kalshi trade highs/lows (lab/data/kxfull.json), 4:00–15:00.
// Earlier exit tests only looked at checkpoints up to 10:00 and sold at the bid; earlier limit tests only replaced the entry (1–5¢ under the ask).
// (A) RESTING TAKE-PROFIT (aimed at late flips after 10:00): a sell order at X¢ (90–99) left from 5:00 until 14:00 or the close.
// (B) RESTING DIP-BUY (aimed at calls that turn by 3:00–5:00 and come back): +1 contract at entry −5…−40¢, left until 6:00/8:00/10:00;
//     unattended, or cancelled at any minute mark where the app's read (Coinbase close at that mark) no longer gives limit + fee + 0/3/8.
//     Same for a wider set: every 75–90¢ favourite at 4:00, and the stake-neutral form (½ at 4:00 + ½ resting).
// Fill = a trade at least 1¢ THROUGH the limit (certain); "touch" fills are printed as the optimistic bound. Maker fee 0.0175·P·(1−P) (¼ of taker); 0 as a bound.
import fs from 'fs';import {R,feeP} from './sim.mjs';import {pUp} from './lib.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json')),K=JSON.parse(fs.readFileSync('lab/data/kxfull.json'));
const f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),M=6e4;
const ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/n;return{m,n,se:n>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n):0};};
const sh=v=>`${f(v.m)}±${v.se.toFixed(3)} (${(v.m/(v.se||1)).toFixed(1)} SE)`,c1=v=>`${f(v.m,1)}±${v.se.toFixed(1)}`;
const mf=(p,k=.0175)=>k*p*(100-p)/100;
function r18(a){if(!a||!a.f||a.ya==null||a.na==null)return null;const c=a.pu>=.5?1:0,k=c?a.ya:a.na,p=Math.max(a.pu,1-a.pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=a.ya>=a.na?1:0,g=v?a.ya:a.na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;}
function fav(a){if(!a||a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,k=c?a.ya:a.na;return k>=75&&k<=90?{c,k}:null;}
function sg(t){const v=[];for(let i=0;i<60;i++){const a=C[t-M-i*M],b=C[t-2*M-i*M];if(a&&b)v.push(Math.log(a[4]/b[4])**2);}return v.length<40?null:Math.sqrt(v.reduce((s,x)=>s+x,0)/v.length/60);}
// minutes after entry: {e end s, lo, hi (our side ¢), p = read at the START of that minute}
const path=(o,z)=>{const k=K[o.t];if(!k)return null;const P=[];for(const x of k){if(x[0]<=240||x[0]>900)continue;const s0=x[0]-60,w=C[o.t+s0*1e3-M],sig=sg(o.t+s0*1e3);let p=w&&sig?pUp(w[4],o.strike,900-s0,sig)*100:null;if(p!=null&&!z.c)p=100-p;
  const has=x[4]!=null&&x[5]!=null;P.push({e:x[0],lo:has?(z.c?x[4]:100-x[5]):null,hi:has?(z.c?x[5]:100-x[4]):null,p});}return P;};
const ent=g=>R.map(o=>{const z=g(o.at[240]);if(!z)return null;const P=path(o,z);if(!P||P.length<9)return null;const won=z.c===o.up;return{...z,o,won,P,pnl:(won?100-z.k:-z.k)-feeP(z.k)};});
const n=R.length,q=i=>Math.floor(n*i/4);
console.log(n,'rounds',new Date(R[0].t).toISOString().slice(0,16),'→',new Date(R[n-1].t).toISOString().slice(0,16));
// each variant → array per round {d: ¢ change vs base, x: leg}
function tp(E,X,end,thru){return E.map(e=>{if(!e||X<=e.k)return null;const m=e.P.find(x=>x.e>300&&x.e<=end&&x.hi!=null&&x.hi>=X+thru);if(!m)return null;return{d:X-e.k-feeP(e.k)-mf(X)-e.pnl,won:e.won,z:X};});}
function dip(E,D,end,mg,thru){return E.map(e=>{if(!e)return null;const L=e.k-D;if(L<2)return null;const m=e.P.find(x=>x.e<=end&&x.lo!=null&&x.lo<=L-thru&&(mg==null||(x.p!=null&&x.p>=L+mf(L)+mg)));if(!m)return null;return{d:(e.won?100-L:-L)-mf(L),won:e.won,z:L};});}
function half(E,A){return E.map((e,i)=>{if(!e)return null;const a=A[i];return{d:-e.pnl/2+(a?a.d/2:0),won:e.won,z:a?a.z:0};});}
const dd=(V,a,b)=>V.slice(a,b).map(x=>x?x.d:0);
function report(T,V){console.log('\n'+T);const keys=Object.keys(V);
 const rows=keys.map(k=>{const A=V[k].v,L=A.filter(Boolean),w=ms(dd(A,0,n));return{k,w,L,q:[0,1,2,3].map(i=>f(ms(dd(A,q(i),q(i+1))).m,2)).join('/'),t:V[k].t};}).sort((a,b)=>b.w.m/(b.w.se||1)-a.w.m/(a.w.se||1));
 console.log(`   ${keys.length} settings, ${rows.filter(r=>r.w.m>0).length} positive`);
 for(const r of rows.slice(0,8).concat(rows.slice(-2)))console.log(`   ${r.k.padEnd(34)} ${sh(r.w)} | Q ${r.q} | ${r.L.length} fills ${c1(ms(r.L.map(x=>x.d)))}¢ each, won ${(r.L.filter(x=>x.won).length/r.L.length*100).toFixed(1)}% at ${ms(r.L.map(x=>x.z)).m.toFixed(1)}¢ | touch ${sh(ms(dd(r.t,0,n)))}`);
 const pool=[],pk=[];let tb=0;for(let i=1;i<4;i++){let b=null,bv=0;for(const k of keys){const m=ms(dd(V[k].v,0,q(i))).m;if(m>bv){bv=m;b=k;}}pk.push(`Q${i+1} ${b||'none'}`);const A=b?V[b].v:R.map(()=>null);pool.push(...dd(A,q(i),q(i+1)));tb+=A.slice(q(i),q(i+1)).filter(Boolean).length;}
 const p=ms(pool);console.log(`   WF: ${pk.join(', ')} → ${sh(p)} ¢/round, ${tb} changed test bets`);return p;}
for(const[nm,g]of[['18a bets',r18],['every 75–90¢ favourite',fav]]){const E=ent(g),B=E.filter(Boolean);console.log(`\n===== ${nm}: ${B.length} bets, ${(B.filter(e=>e.won).length/B.length*100).toFixed(1)}% won at ${ms(B.map(e=>e.k)).m.toFixed(1)}¢, ${c1(ms(B.map(e=>e.pnl)))}¢/ct; by quarter ${[0,1,2,3].map(i=>c1(ms(E.slice(q(i),q(i+1)).filter(Boolean).map(e=>e.pnl)))).join(' / ')}`);
 const A={},D={},H={};for(const X of[90,92,94,95,96,97,98,99])for(const end of[840,900])A[`sell ${X}¢ until ${end/60}:00`]={v:tp(E,X,end,1),t:tp(E,X,end,0)};
 for(const d of[5,10,15,20,30,40])for(const end of[360,480,600])for(const m of[null,0,3,8]){const k=`−${d}¢ until ${end/60}:00 ${m==null?'unattended':'read ≥ +'+m}`;D[k]={v:dip(E,d,end,m,1),t:dip(E,d,end,m,0)};if(d<=15)H['½+½ '+k]={v:half(E,D[k].v),t:half(E,D[k].t)};}
 report('(A) resting take-profit, Δ ¢/round vs holding',A);report('(B) resting dip-buy, extra contract (Δ = its own profit)',D);report('(B2) stake-neutral ½ at 4:00 + ½ resting dip',H);
 // late flips: how high did losing bets trade after 10:00?
 const Ls=B.filter(e=>!e.won),hi=e=>Math.max(...e.P.filter(x=>x.e>600&&x.hi!=null).map(x=>x.hi),0);console.log(`   losers ${Ls.length}: traded ≥90¢ after 10:00 ${Ls.filter(e=>hi(e)>=90).length}, ≥95 ${Ls.filter(e=>hi(e)>=95).length}, ≥98 ${Ls.filter(e=>hi(e)>=98).length}`);}
