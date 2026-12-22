// Dec 22. PRE-REGISTERED out-of-sample run of the frozen favtouch.mjs rule on Kalshi's /historical/ archive, Jun 9 – Sep 19 2026
// (never looked at; Sep 20 – Oct 19 left out on purpose). Rule exactly as favtouch.mjs: FIRST TOUCH at the 5:00/6:00/7:00/8:00 minute close
// where the favourite's ask (yes ask, or 1 − yes bid for NO; sub-cent candle closes) is 96.0–98.0¢; fill = first favourite-side TAKER print
// 1–10 s later at ≤ 98.0¢; one entry per round. Pass mark is computed from the fills' prices ONLY, before any outcome is read:
// pass = largest loss count with Poisson-binomial P(≤ L) < 0.05 under break-even loss chances 1 − (fill + fee)/100; drop = ≥ break-even expectation.
// Usage (repo root): node lab/kslag/favtouch-hist.mjs [from=2026-06-09] [to=2026-09-19] [rps=8]   cache: lab/data/favhist.json
import fs from 'fs';import {et} from '../replay/lib.mjs';
const FROM=Date.parse((process.argv[2]||'2026-06-09')+'T00:00:00Z'),TO=Date.parse((process.argv[3]||'2026-09-19')+'T23:59:59Z'),RPS=+(process.argv[4]||8),B='https://api.elections.kalshi.com/trade-api/v2',CF='lab/data/favhist.json';
const C=fs.existsSync(CF)?JSON.parse(fs.readFileSync(CF)):{mk:{},cd:{},tr:{}},save=()=>fs.writeFileSync(CF,JSON.stringify(C)),sleep=t=>new Promise(r=>setTimeout(r,t));
let last=0;const get=async u=>{for(let a=0;a<14;a++){const w=Math.max(0,last+1000/RPS-Date.now());last=Date.now()+w;if(w)await sleep(w);try{const r=await fetch(B+u);if(r.status===429){await sleep(Math.min(60000,3000*2**a));continue;}if(r.status===404)return null;if(!r.ok)throw r.status;return await r.json();}catch(e){await sleep(1500*(a+1));}}throw new Error('failed '+u);};
const MO=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],pad=n=>String(n).padStart(2,'0');
const ticker=t=>{const p=et(t+900000);return `KXBTC15M-${pad(p.y%100)}${MO[p.mo-1]}${pad(p.d)}${pad(p.h)}${pad(p.mi)}-${pad(p.mi)}`;};
const opens=[];for(let t=Math.ceil(FROM/9e5)*9e5;t+9e5<=TO;t+=9e5)opens.push(t);
// 1) minute candles 0–8:00 for every round (404 = no market), 2) result only for signal rounds
async function pool(items,fn,n=6){let i=0,done=0;await Promise.all(Array.from({length:n},async()=>{while(i<items.length){const x=items[i++];await fn(x);if(++done%500===0){save();console.log(done,'/',items.length);}}}));save();}
const live=opens;
await pool(live.filter(t=>!(t in C.cd)),async t=>{const d=await get(`/historical/markets/${ticker(t)}/candlesticks?start_ts=${t/1e3}&end_ts=${t/1e3+480}&period_interval=1`);
 C.cd[t]=(d&&d.candlesticks||[]).map(c=>[c.end_period_ts-t/1e3,c.yes_bid?.close!=null?+c.yes_bid.close:null,c.yes_ask?.close!=null?+c.yes_ask.close:null]);});
// signals (frozen rule)
const sig=[];for(const t of live){const c=C.cd[t]||[];for(const s of[300,360,420,480]){const x=c.find(q=>q[0]===s);if(!x||x[1]==null||x[2]==null)continue;const ya=x[2]*100,na=100-x[1]*100,fav=ya>=na?1:0,k=fav?ya:na;
 if(k>=96-1e-9&&k<=98+1e-9){sig.push({t,s,fav,k});break;}}}
console.log('signals',sig.length);
await pool(sig.map(x=>x.t).filter(t=>!(t in C.mk)),async t=>{const d=await get(`/historical/markets/${ticker(t)}`);const m=d&&d.market;C.mk[t]=m&&m.result?{r:m.result==='yes'?1:m.result==='no'?0:null,k:m.floor_strike}:null;});
console.log('markets',Object.values(C.mk).filter(Boolean).length,'of',opens.length);
for(const x of sig)x.up=C.mk[x.t]?.r??null;
for(let i=sig.length-1;i>=0;i--)if(sig[i].up==null)sig.splice(i,1);console.log('signals with result',sig.length);

await pool(sig.filter(x=>!(x.t in C.tr)),async x=>{const T0=x.t/1e3+x.s;let cur='',all=[];for(let p=0;p<10;p++){const d=await get(`/historical/trades?ticker=${ticker(x.t)}&min_ts=${T0-5}&max_ts=${T0+31}&limit=1000${cur?'&cursor='+cur:''}`);if(!d)break;all.push(...(d.trades||[]));cur=d.cursor;if(!cur||!(d.trades||[]).length)break;}
 C.tr[x.t]=all.map(q=>[Date.parse(q.created_time)-T0*1e3,Math.round(+q.yes_price_dollars*1000)/10,q.taker_side==='yes'?1:0,Math.round(+q.count_fp)]).sort((a,b)=>a[0]-b[0]);});
const fee=p=>0.07*p*(100-p)/100,pbd=P=>{let d=[1];for(const p of P){const e=Array(d.length+1).fill(0);d.forEach((v,j)=>{e[j]+=v*(1-p);e[j+1]+=v*p;});d=e;}return d;};
const F=[],miss=[];let hit3=0,withTr=0;for(const x of sig){const tr=C.tr[x.t];if(!tr)continue;withTr++;const px=p=>x.fav?p[1]:100-p[1],mine=tr.filter(p=>p[2]===x.fav);
 if(mine.some(p=>p[0]>=0&&p[0]<=3000&&px(p)<=x.k+1e-9))hit3++;const f=mine.find(p=>p[0]>=1000&&p[0]<=10000&&px(p)<=98+1e-9);if(f)F.push({...x,fill:px(f)});else miss.push(x);}
// pass mark from prices only
const mark=sl=>{const P=F.map(x=>Math.max(0,1-(x.fill+sl+fee(x.fill+sl))/100)),d=pbd(P);let cum=0,L=-1;for(let j=0;j<d.length;j++){cum+=d[j];if(cum<0.05)L=j;else break;}return{L,ex:P.reduce((a,b)=>a+b,0),d};};
const m0=mark(0),m5=mark(.5);
console.log(`\nPRE-SET (prices only): ${F.length} fills at avg ${(F.reduce((a,x)=>a+x.fill,0)/F.length).toFixed(2)}¢ (quote ${(F.reduce((a,x)=>a+x.k,0)/F.length).toFixed(2)}); ${miss.length} misses; quotes hit within 3 s ${(hit3/withTr*100).toFixed(0)}%`);
console.log(`  PASS if losses ≤ ${m0.L} (≤ ${m5.L} also survives +0.5¢); break-even expectation ${m0.ex.toFixed(1)} → DROP if losses ≥ ${Math.ceil(m0.ex)}`);
const loss=F.filter(x=>x.fav!==x.up).length,net=sl=>F.reduce((a,x)=>a+(x.fav===x.up?100-x.fill-sl:-(x.fill+sl))-fee(x.fill+sl),0)/F.length;
const pv=(m,l)=>m.d.slice(0,l+1).reduce((a,b)=>a+b,0);
console.log(`\nOUTCOME: lost ${loss} of ${F.length} → ${loss<=m0.L?'PASS':loss>=Math.ceil(m0.ex)?'DROP':'UNPROVEN (keep collecting, no rule change)'}; P(this few by luck) ${pv(m0,loss).toFixed(4)} (+0.5¢: ${pv(m5,loss).toFixed(4)})`);
console.log(`  net ¢/contract: ${[0,.5,1].map(s=>`slip ${s}: ${net(s)>=0?'+':''}${net(s).toFixed(2)}`).join(' | ')}; misses lost ${miss.filter(x=>x.fav!==x.up).length} of ${miss.length}`);
const mon={};for(const x of F){const k=new Date(x.t).toISOString().slice(0,7);(mon[k]??={n:0,l:0,e:0});mon[k].n++;mon[k].l+=x.fav!==x.up;mon[k].e+=1-(x.fill+fee(x.fill))/100;}console.log('  by month:',Object.entries(mon).map(([k,v])=>`${k} ${v.n} fills lost ${v.l} vs ${v.e.toFixed(1)}`).join(' | '));
