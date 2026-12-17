// Dec 16 evening (C). EXITS ON THE APP'S REAL TICKS, aimed at "turned against by 5:00–10:00" losses. Earlier exit tests assumed on-the-minute entries and
// checks; here entry = recorded ~4:12–4:45 call (calibrated read, 18a rule, learned blocks off), checks = the server's own ticks after it (5:xx … 10:xx),
// bid = 100 − other side's recorded ask − 1¢ slippage, exit fee paid. Rules: read turned below th; bid fell x¢ below entry; market pays more than the
// read (bid − fee ≥ read + m); read fell ≥ d points since the call; take profit; confirmations (two ticks in a row).
import fs from 'fs';import {fee} from './test-1215-eve.mjs';import {report} from './test-1216-eve.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/calls.json')).sort((a,b)=>a.start-b.start),K=JSON.parse(fs.readFileSync('lab/data/checkpoints.json'));
const by={};for(const x of K)(by[x.start]??=[]).push(x);
const A=C.filter(c=>c.start>=Date.UTC(2026,10,2,20)&&c.winner&&c.ya!=null&&c.na!=null&&(c.ts-c.start)/1e3>=240&&(c.ts-c.start)/1e3<=299);
for(const c of A){const k=c.call==='UP'?c.ya:c.na,up=c.call==='UP';c.e=null;if(!((k>=75&&k<=90&&c.prob*100-k-fee(k)>=3)||(k>=91&&k<=93&&k===Math.max(c.ya,c.na))))continue;
 const won=c.call===c.winner;c.e={k,won,pnl:(won?100-k:-k)-fee(k)};c.p0=c.rawCall===c.call?c.rawProb:1-c.rawProb;
 c.T=(by[c.start]||[]).filter(x=>x.at>c.ts+2e4&&x.pu!=null&&x.ya!=null&&x.na!=null).sort((a,b)=>a.s-b.s).map(x=>({s:x.s,p:up?x.pu:1-x.pu,bid:100-(up?x.na:x.ya)-1}));}
const ex=(fn,two=0)=>c=>{if(!c.e)return null;let run=0;for(const x of c.T){if(fn(x,c)){if(++run>two&&x.bid>=1)return{...c.e,pnl:x.bid-c.e.k-fee(c.e.k)-fee(x.bid),ex:1};}else run=0;}return c.e;};
const V={'hold (live)':c=>c.e};for(const t of[.5,.4,.3,.2])V[`read < ${t}`]=ex(x=>x.p<t);for(const t of[.5,.4])V[`read < ${t}, twice`]=ex(x=>x.p<t,1);
for(const d of[10,20,30,40])V[`bid ≤ entry − ${d}`]=ex((x,c)=>x.bid<=c.e.k-d);for(const m of[0,3,6,10])V[`bid − fee ≥ read + ${m}`]=ex(x=>x.bid-fee(x.bid)>=x.p*100+m);
for(const d of[20,35])V[`read fell ≥ ${d}`]=ex((x,c)=>(c.p0-x.p)*100>=d);for(const t of[95,97])V[`take profit ${t}`]=ex(x=>x.bid>=t);
const E=report('(C) exits on real ticks',V,'hold (live)',A);
for(const k in E){const X=E[k].filter(e=>e?.ex);if(X.length){const h=E['hold (live)'];let s=0;E[k].forEach((e,i)=>{if(e?.ex)s+=e.pnl-h[i].pnl;});console.log(`    ${k.padEnd(26)} ${X.length} exits, ${X.filter(e=>e.won).length} of them would have won, ${(s/X.length).toFixed(1)}¢ per exit vs holding`);}}
