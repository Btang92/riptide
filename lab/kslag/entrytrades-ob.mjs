// Dec 26 eve: same as entrytrades.mjs but only order-book-era calls (quoteSrc=orderbook).
// Kalshi trades around the app's REAL call moment: ~42 s before to ~23 s after calls.json ts, for calls since Nov 2 with a favourite ask of 68–96¢.
// Usage (repo root): node lab/kslag/entrytrades.mjs out.json [workers=4]   out: start → [[ms − ts, yes¢, takerYes, contracts], …] (trades merged per 0.25 s + price + side)
import fs from 'fs';const OUT=process.argv[2],W=+(process.argv[3]||4),sleep=t=>new Promise(r=>setTimeout(r,t)),o=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT)):{};
// bets under the live rule (raw or calibrated read) are fetched first
const hot=c=>[[c.call,c.prob],[c.rawCall,c.rawProb]].some(([s,p])=>{const k=s==="UP"?c.ya:c.na;return k>=75&&k<=93&&p*100-k>=1;})?1:0;
const L=JSON.parse(fs.readFileSync('lab/data/calls.json')).filter(c=>{const s=(c.ts-c.start)/1e3,m=Math.max(c.ya??0,c.na??0);return c.quoteSrc==="orderbook"&&c.start>=Date.UTC(2026,10,2,20)&&c.winner&&c.ya!=null&&c.na!=null&&s>=240&&s<=299&&m>=68&&m<=96&&!o[c.start];}).sort((a,b)=>hot(b)-hot(a)||b.start-a.start);
console.log(L.length,'to fetch');let i=0,n=0,bad=0;
async function w(){while(i<L.length){const c=L[i++];let cur='',all=[],ok=true;const lo=Math.floor(c.ts/1e3)-42,hi=lo+66;
 for(let p=0;p<25;p++){let d=null;for(let a=0;a<8&&!d;a++){try{const r=await fetch(`https://api.elections.kalshi.com/trade-api/v2/markets/trades?ticker=${c.ticker}&min_ts=${lo}&max_ts=${hi}&limit=1000${cur?'&cursor='+cur:''}`);if(!r.ok)throw 0;d=await r.json();}catch{await sleep(1200*(a+1));}}
  if(!d){ok=false;break;}all.push(...(d.trades||[]));cur=d.cursor;if(!cur||!d.trades.length)break;}
 if(!ok){bad++;continue;}const M=new Map();for(const t of all.sort((a,b)=>a.created_time<b.created_time?-1:1)){const ms=Math.floor((Date.parse(t.created_time)-c.ts)/250)*250,y=Math.round(+t.yes_price_dollars*1000)/10,s=t.taker_side==='yes'?1:0,k=ms+'|'+y+'|'+s;M.set(k,(M.get(k)||0)+ +t.count_fp);}
 o[c.start]=[...M].map(([k,v])=>[...k.split('|').map(Number),Math.round(v)]);if(++n%100===0){fs.writeFileSync(OUT,JSON.stringify(o));console.log(n,bad,new Date().toISOString().slice(11,19));}await sleep(50);}}
await Promise.all(Array.from({length:W},w));fs.writeFileSync(OUT,JSON.stringify(o));console.log('done',Object.keys(o).length,'bad',bad);
