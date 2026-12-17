// Dec 16 evening (D). ENTRY PRICE PAID, REALLY: the server's recorded Kalshi ask vs what buyers actually paid at the moment of the call.
// (D1) how old is the recorded ask: the lag at which real trades match it best. (D2) 18a on real entries re-scored at real fills (first taker BUY of our
// side ≥ L s after the call, +0¢). (D3) FRESH-QUOTE rule: same read, but the rule is applied to the price really trading at the call (last taker buy of
// our side in the 5 s before), filled at the first buy ≥ 1 s later; vs the live rule filled the same way. Variants: both (recorded and fresh must clear),
// fresh only, cap on rise (fresh − recorded ≤ x). Learned blocks off; calibrated read and raw read. Trades: lab/kslag/entrytrades.mjs.
import fs from 'fs';import {fee,ms,f,st} from './test-1215-eve.mjs';
const W=JSON.parse(fs.readFileSync('lab/data/entry-trades.json')),C=JSON.parse(fs.readFileSync('lab/data/calls.json')).sort((a,b)=>a.start-b.start);
const A=C.filter(c=>c.start>=Date.UTC(2026,10,2,20)&&c.winner&&c.ya!=null&&c.na!=null&&(c.ts-c.start)/1e3>=240&&(c.ts-c.start)/1e3<=299&&W[c.start]?.length),n=A.length,iso=t=>new Date(t).toISOString().slice(0,16);
console.log(`${n} calls with real trades ${iso(A[0].start)} → ${iso(A[n-1].start)}`);
const our=(y,up)=>up?y:100-y;
const last=(c,up,t,w=15e3)=>{let z=null;for(const x of W[c.start]){if(x[0]>t)break;if(x[0]>t-w&&x[2]===(up?1:0))z=x;}return z?our(z[1],up):null;};
const next=(c,up,t)=>{const z=W[c.start].find(x=>x[0]>=t&&x[2]===(up?1:0));return z?our(z[1],up):null;};
console.log('\n(D1) |recorded favourite ask − last real buy L seconds before the call|, mean ¢ (and how often equal within 1¢):');
for(const[nm,a,b]of[['all',0,n],['older half',0,n>>1],['newer half',n>>1,n]])console.log('  '+nm.padEnd(11)+[0,2,4,6,8,10,12,15,20,25,30,40].map(L=>{const D=[];for(let i=a;i<b;i++){const c=A[i],up=c.ya>=c.na,r=last(c,up,-L*1e3);if(r!=null)D.push(Math.abs((up?c.ya:c.na)-r));}return`${L}s ${ms(D).m.toFixed(2)} (${(D.filter(v=>v<=1).length/D.length*100).toFixed(0)}%)`;}).join(' · '));
const ok=(k,p,fav)=>k!=null&&((k>=75&&k<=90&&p*100-k-fee(k)>=3)||(k>=91&&k<93.5&&fav));
const mk=(k,won)=>k==null?null:{k,won,pnl:(won?100-k:-k)-fee(k)};
for(const kind of['calibrated','raw']){
 const X=A.map(c=>{const call=kind==='raw'?c.rawCall:c.call,p=kind==='raw'?c.rawProb:c.prob,up=call==='UP',won=call===c.winner,rec=up?c.ya:c.na,fr=last(c,up,0),f0=next(c,up,1000),a=ok(rec,p,rec>=50),b=ok(fr,p,fr>=50);return{c,up,won,rec,fr,f0,a,b,p};});
 const live=X.map(x=>x.a?mk(x.rec,x.won):null),real=X.map(x=>x.a?mk(x.f0??x.rec,x.won):null);
 const gap=X.filter(x=>x.a&&x.f0!=null).map(x=>x.f0-x.rec);
 console.log(`\n(D2) ${kind}: live rule at recorded ask ${st(live)} | at real fills ${st(real)} | real − recorded ${f(ms(gap).m,2)}±${ms(gap).se.toFixed(2)}¢ (median ${[...gap].sort((a,b)=>a-b)[gap.length>>1]})`);
 const all=A.map((c,i)=>X[i]).filter(x=>x.f0!=null&&x.rec>=70&&x.rec<=95);console.log(`     every ${all.length} calls at 70–95¢: real − recorded ${f(ms(all.map(x=>x.f0-x.rec)).m,2)}¢`);
 for(const[l,t]of[['fresh price no more than 1¢ above recorded',x=>x.fr!=null&&x.fr-x.rec<=1],['2–4¢ above',x=>x.fr!=null&&x.fr-x.rec>1&&x.fr-x.rec<=4],['5¢+ above',x=>x.fr!=null&&x.fr-x.rec>4],['2¢+ below',x=>x.fr!=null&&x.fr-x.rec<=-2]])console.log(`     live bets, ${l}: at real fills ${st(X.map((x,i)=>x.a&&t(x)?real[i]:null))}`);
 const V={'live rule, real fills':real,'fresh only':X.map(x=>x.b?mk(x.f0??x.fr,x.won):null),'recorded AND fresh':X.map(x=>x.a&&x.b?mk(x.f0??x.rec,x.won):null)};
 for(const z of[1,3,5])V[`live, rise ≤ ${z}¢`]=X.map(x=>x.a&&x.fr!=null&&x.fr-x.rec<=z?mk(x.f0??x.rec,x.won):null);
 for(const m of[0,1,5]){V[`fresh only, margin ${m}`]=X.map(x=>x.fr!=null&&((x.fr>=75&&x.fr<=90&&x.p*100-x.fr-fee(x.fr)>=m)||(x.fr>=91&&x.fr<93.5))?mk(x.f0??x.fr,x.won):null);}
 const Q=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)],d=(k,a,b)=>{const D=[];for(let i=a;i<b;i++)D.push((V[k][i]?.pnl||0)-(real[i]?.pnl||0));return ms(D);};
 console.log(`(D3) ${kind}, all at real fills:`);for(const k in V){const x=d(k,0,n);console.log(`   ${k.padEnd(24)} ${st(V[k]).padEnd(38)} Δ ${f(x.m)}±${x.se.toFixed(3)} | Q ${[0,1,2,3].map(q=>f(d(k,...Q(q)).m,2)).join('/')} | newest25 ${f(d(k,...Q(3)).m)}±${d(k,...Q(3)).se.toFixed(3)}`);}
 const pool=[],pk=[];let tb=0;for(let q=1;q<4;q++){const[a,b]=Q(q);let best='live rule, real fills',bv=0;for(const k in V){const v=d(k,0,a).m;if(v>bv){bv=v;best=k;}}pk.push(best);for(let i=a;i<b;i++){pool.push((V[best][i]?.pnl||0)-(real[i]?.pnl||0));if(V[best][i])tb++;}}
 const w=ms(pool);console.log(`   WF Q2–Q4: ${pk.join(' → ')}: ${f(w.m)}±${w.se.toFixed(3)} (${(w.m/(w.se||1)).toFixed(1)} SE), ${tb} test bets`);}
