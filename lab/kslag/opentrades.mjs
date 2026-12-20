// Every Kalshi trade 0:05–0:36 after the open of each rebuilt round (opening-seconds test, Dec 19 eve).
// Usage (repo root): node lab/kslag/opentrades.mjs out.json [workers=6]   out: start → [[ms after the open, yes¢, takerYes, contracts], …]; tickers come from lab/data/kx.json
import fs from 'fs';const OUT=process.argv[2],W=+(process.argv[3]||6),sleep=t=>new Promise(r=>setTimeout(r,t)),o=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT)):{};
const L=Object.entries(JSON.parse(fs.readFileSync('lab/data/kx.json'))).filter(([,r])=>r.yes!=null&&!o[r.open*1e3]).sort((a,b)=>a[1].open%1800-b[1].open%1800||b[1].open-a[1].open);
console.log(L.length,'to fetch');let i=0,n=0,bad=0;
async function w(){while(i<L.length){const[tk,r]=L[i++];let cur='',all=[],ok=true;
 for(let p=0;p<12;p++){let d=null;for(let a=0;a<8&&!d;a++){try{const q=await fetch(`https://api.elections.kalshi.com/trade-api/v2/markets/trades?ticker=${tk}&min_ts=${r.open+5}&max_ts=${r.open+36}&limit=1000${cur?'&cursor='+cur:''}`);if(!q.ok)throw 0;d=await q.json();if(!d.trades)throw 0;}catch{d=null;await sleep(1200*(a+1));}}
  if(!d){ok=false;break;}all.push(...d.trades);cur=d.cursor;if(!cur||!d.trades.length)break;}
 if(!ok){bad++;continue;}const M=new Map();for(const t of all.sort((a,b)=>a.created_time<b.created_time?-1:1)){const ms=Math.floor((Date.parse(t.created_time)-r.open*1e3)/250)*250,y=Math.round(+t.yes_price_dollars*1000)/10,s=t.taker_side==='yes'?1:0,k=ms+'|'+y+'|'+s;M.set(k,(M.get(k)||0)+ +t.count_fp);}
 o[r.open*1e3]=[...M].map(([k,v])=>[...k.split('|').map(Number),Math.round(v)]);if(++n%200===0){fs.writeFileSync(OUT,JSON.stringify(o));console.log(n,bad,new Date().toISOString().slice(11,19));}await sleep(60);}}
await Promise.all(Array.from({length:W},w));fs.writeFileSync(OUT,JSON.stringify(o));console.log('done',Object.keys(o).length,'bad',bad);
