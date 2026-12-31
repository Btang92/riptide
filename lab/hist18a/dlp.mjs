// Dec 31: same as dl.mjs but the cache file can be set with env HCF, so several downloaders can run in parallel on separate files (merge afterwards).
// Dec 23 eve. Kalshi /historical/ KXBTC15M rounds Jun 9 – Sep 19 2026 (never used by the lab's BTC model tests):
// per round: strike (floor_strike), result, and 1-minute YES bid/ask candle closes 1:00–5:00. Cache: lab/data/hist18a.json {mk:{t:{k,r}}, cd:{t:[[s,bid$,ask$],...]}}
// Dec 29: candle rows also carry [.., volume, open_interest] (indexes 3, 4) for the per-round activity test.
// Usage (repo root): node lab/hist18a/dl.mjs [from=2026-06-09] [to=2026-09-19] [rps=6] [endSec=300]   (Dec 27 eve: endSec 840 keeps candles to 14:00 for exit tests)
import fs from 'fs';import {et} from '../replay/lib.mjs';
const FROM=Date.parse((process.argv[2]||'2026-06-09')+'T00:00:00Z'),TO=Date.parse((process.argv[3]||'2026-09-19')+'T23:59:59Z'),RPS=+(process.argv[4]||6),END=+(process.argv[5]||300),B='https://api.elections.kalshi.com/trade-api/v2',CF=process.env.HCF||'lab/data/hist18a.json';
const C=fs.existsSync(CF)?JSON.parse(fs.readFileSync(CF)):{mk:{},cd:{}},save=()=>fs.writeFileSync(CF,JSON.stringify(C)),sleep=t=>new Promise(r=>setTimeout(r,t));
let last=0;const get=async u=>{for(let a=0;a<14;a++){const w=Math.max(0,last+1000/RPS-Date.now());last=Date.now()+w;if(w)await sleep(w);try{const r=await fetch(B+u);if(r.status===429){await sleep(Math.min(60000,3000*2**a));continue;}if(r.status===404)return null;if(!r.ok)throw r.status;return await r.json();}catch(e){await sleep(1500*(a+1));}}throw new Error('failed '+u);};
const MO=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],pad=n=>String(n).padStart(2,'0');
const ticker=t=>{const p=et(t+900000);return `KXBTC15M-${pad(p.y%100)}${MO[p.mo-1]}${pad(p.d)}${pad(p.h)}${pad(p.mi)}-${pad(p.mi)}`;};
const opens=[];for(let t=Math.ceil(FROM/9e5)*9e5;t+9e5<=TO;t+=9e5)opens.push(t);
async function pool(items,fn,n=6){let i=0,done=0;await Promise.all(Array.from({length:n},async()=>{while(i<items.length){const x=items[i++];await fn(x);if(++done%500===0){save();console.log(done,'/',items.length,new Date().toISOString());}}}));save();}
await pool(opens.filter(t=>!(t in C.mk)),async t=>{const d=await get(`/historical/markets/${ticker(t)}`);const m=d&&d.market;C.mk[t]=m&&m.result?{r:m.result==='yes'?1:m.result==='no'?0:null,k:m.floor_strike}:null;});
console.log('markets',Object.values(C.mk).filter(Boolean).length,'of',opens.length);
await pool(opens.filter(t=>C.mk[t]&&!(t in C.cd)),async t=>{const d=await get(`/historical/markets/${ticker(t)}/candlesticks?start_ts=${t/1e3}&end_ts=${t/1e3+END}&period_interval=1`);
 C.cd[t]=(d&&d.candlesticks||[]).map(c=>[c.end_period_ts-t/1e3,c.yes_bid?.close!=null?+c.yes_bid.close:null,c.yes_ask?.close!=null?+c.yes_ask.close:null,c.volume!=null?+c.volume:c.volume_fp!=null?+c.volume_fp:null,c.open_interest!=null?+c.open_interest:c.open_interest_fp!=null?+c.open_interest_fp:null]);});
console.log('candles',Object.keys(C.cd).length);
