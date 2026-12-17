// Dec 16 evening (C2). Are the exit bids of test-1216-eve2.mjs real? For every tick where any exit rule fires, fetch Kalshi's actual trades from 20 s before
// to 60 s after the server tick. Exit price = first taker SELL of our side ≥ L s after the tick (L = 0 / 3 / 10 s), limit none, no extra slippage;
// fallback (no sell in 60 s) = hold. Also: how far the recorded ask was from the trades in the 5 s BEFORE the tick (staleness).
import fs from 'fs';import {fee,ms,f} from './test-1215-eve.mjs';
const OUT='lab/data/exit-trades-1216.json',sleep=t=>new Promise(r=>setTimeout(r,t)),W=JSON.parse(fs.existsSync(OUT)?fs.readFileSync(OUT):'{}');
const C=JSON.parse(fs.readFileSync('lab/data/calls.json')).sort((a,b)=>a.start-b.start),K=JSON.parse(fs.readFileSync('lab/data/checkpoints.json')),by={};for(const x of K)(by[x.start]??=[]).push(x);
const A=C.filter(c=>c.start>=Date.UTC(2026,10,2,20)&&c.winner&&c.ya!=null&&c.na!=null&&(c.ts-c.start)/1e3>=240&&(c.ts-c.start)/1e3<=299);
const RAW=process.argv[2]==='raw';
for(const c of A){const call=RAW?c.rawCall:c.call,pr=RAW?c.rawProb:c.prob,k=call==='UP'?c.ya:c.na,up=call==='UP';c.e=null;if(!((k>=75&&k<=90&&pr*100-k-fee(k)>=3)||(k>=91&&k<=93&&k===Math.max(c.ya,c.na))))continue;
 const won=call===c.winner;c.e={k,won,pnl:(won?100-k:-k)-fee(k)};c.up=up;c.p0=c.rawCall===call?c.rawProb:1-c.rawProb;
 c.T=(by[c.start]||[]).filter(x=>x.at>c.ts+2e4&&x.pu!=null&&x.ya!=null&&x.na!=null).sort((a,b)=>a.s-b.s).map(x=>({s:x.s,at:x.at,p:up?x.pu:1-x.pu,bid:100-(up?x.na:x.ya)-1}));}
const RU={'read < 0.5':x=>x.p<.5,'read < 0.4':x=>x.p<.4,'bid ≤ entry − 20':(x,c)=>x.bid<=c.e.k-20};for(const m of[0,3,6,10])RU[`bid − fee ≥ read + ${m}`]=x=>x.bid-fee(x.bid)>=x.p*100+m;for(const d of[20,35])RU[`read fell ≥ ${d}`]=(x,c)=>(c.p0-x.p)*100>=d;
const trig=(c,fn)=>c.T.find(x=>x.bid>=1&&fn(x,c));
const need=new Map();for(const c of A)if(c.e)for(const k in RU){const x=trig(c,RU[k]);if(x)need.set(c.ticker+'|'+x.at,[c,x]);}
const todo=[...need].filter(([k])=>!W[k]);console.log(need.size,'exit ticks,',todo.length,'to fetch');
for(const[k,[c,x]]of todo){let cur='',all=[],ok=true;const lo=Math.floor(x.at/1e3)-20,hi=lo+82;for(let p=0;p<20;p++){let d=null;for(let a=0;a<8&&!d;a++){try{const r=await fetch(`https://api.elections.kalshi.com/trade-api/v2/markets/trades?ticker=${c.ticker}&min_ts=${lo}&max_ts=${hi}&limit=1000${cur?'&cursor='+cur:''}`);if(!r.ok)throw 0;d=await r.json();}catch{await sleep(1500*(a+1));}}
  if(!d){ok=false;break;}for(const t of d.trades||[])all.push([Date.parse(t.created_time),Math.round(+t.yes_price_dollars*1000)/10,t.taker_side==='yes'?1:0,+t.count_fp]);cur=d.cursor;if(!cur||!d.trades.length)break;}
 if(ok)W[k]=all.sort((a,b)=>a[0]-b[0]);await sleep(60);}
fs.writeFileSync(OUT,JSON.stringify(W));
const px=(c,x,L)=>{const t=W[c.ticker+'|'+x.at];if(!t)return null;const z=t.find(y=>y[0]>=x.at+L*1e3&&y[2]===(c.up?0:1));return z?(c.up?z[1]:100-z[1]):null;};
{const D=[];for(const[,[c,x]]of need){const t=W[c.ticker+'|'+x.at]||[],z=t.filter(y=>y[0]<=x.at&&y[0]>x.at-5e3&&y[2]===(c.up?0:1)).at(-1);if(z)D.push((x.bid+1)-(c.up?z[1]:100-z[1]));}D.sort((a,b)=>a-b);console.log(`recorded bid − last real sell price just before the tick: n ${D.length}, mean ${f(ms(D).m,2)}±${ms(D).se.toFixed(2)}¢, p10 ${D[D.length*.1|0]} median ${D[D.length>>1]} p90 ${D[D.length*.9|0]}`);}
const n=A.length;for(const k in RU){const row=[];for(const L of['rec',0,3,10]){const D=A.map(c=>{if(!c.e)return 0;const x=trig(c,RU[k]);if(!x)return 0;const b=L==='rec'?x.bid:px(c,x,L);return b==null?0:b-c.e.k-fee(c.e.k)-fee(b)-c.e.pnl;}),m=ms(D),h=ms(D.slice(n>>1));row.push(`${L==='rec'?'recorded−1':'real +'+L+'s'} ${f(m.m)}±${m.se.toFixed(3)} (newer half ${f(h.m,2)})`);}
 const X=A.filter(c=>c.e&&trig(c,RU[k]));const g=X.map(c=>{const x=trig(c,RU[k]),r=px(c,x,3);return r==null?null:r-(x.bid+1);}).filter(v=>v!=null);console.log(`${k.padEnd(24)} ${X.length} exits; Δ¢/round vs hold: ${row.join(' | ')}; real(+3s) − recorded bid ${f(ms(g).m,1)}±${ms(g).se.toFixed(1)}`);}
