// Dec 23 eve. Coinbase BTC-USD 1-min candles for the untouched Kalshi /historical/ span → lab/data/candles-hist.json (same shape as candles.json).
// Usage: node lab/hist18a/cb.mjs [from=2026-06-08] [to=2026-09-21]
import fs from 'fs';
const from=Date.parse((process.argv[2]||'2026-06-08')+'T00:00:00Z'),to=Date.parse((process.argv[3]||'2026-09-21')+'T00:00:00Z'),step=300*60000,M={},iso=t=>new Date(t).toISOString();
const jobs=[];for(let t=from;t<to;t+=step)jobs.push(t);let i=0;
await Promise.all(Array.from({length:4},async()=>{while(i<jobs.length){const t=jobs[i++];for(let tr=0;tr<6;tr++){try{
 const r=await fetch(`https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=60&start=${iso(t)}&end=${iso(Math.min(t+step,to))}`,{headers:{'User-Agent':'riptide-lab'}});
 if(!r.ok)throw new Error(r.status);for(const x of await r.json())M[x[0]*1000]=x;break;}catch(e){await new Promise(s=>setTimeout(s,1500*(tr+1)));if(tr==5)console.log('fail',iso(t),e.message);}}}}));
fs.writeFileSync('lab/data/candles-hist.json',JSON.stringify(M));console.log(Object.keys(M).length,'minutes');
