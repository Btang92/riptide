// Every Kalshi trade 3:50–5:05 of each rebuilt round where the 4:00 read clears (or nearly clears: 73–93¢, read >= ask - 1) the live rule.
// Usage (repo root): node lab/kslag/locktrades.mjs out.json [workers=6]   out: start → [[ms after 4:00, yes¢, takerYes, contracts], …]
import fs from 'fs';import {et} from '../replay/lib.mjs';
const OUT=process.argv[2],W=+(process.argv[3]||6),sleep=t=>new Promise(r=>setTimeout(r,t)),o=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT)):{};
const MO=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],pad=n=>String(n).padStart(2,'0');
const ticker=t=>{const p=et(t+900000);return `KXBTC15M-${pad(p.y%100)}${MO[p.mo-1]}${pad(p.d)}${pad(p.h)}${pad(p.mi)}-${pad(p.mi)}`;};
const L=JSON.parse(fs.readFileSync('lab/data/rounds.json')).filter(r=>{const a=r.at[240];if(!a||a.pu==null||a.ya==null||a.na==null||o[r.t])return false;const k=a.pu>=.5?a.ya:a.na;return k>=73&&k<=93&&(k>=91||Math.max(a.pu,1-a.pu)*100-k>=-1);}).reverse();
console.log(L.length,'to fetch');let i=0,n=0,bad=0;
async function w(){while(i<L.length){const r=L[i++],lk=r.t+24e4;let cur='',all=[],ok=true;
 for(let p=0;p<25;p++){let d=null;for(let a=0;a<8&&!d;a++){try{const q=await fetch(`https://api.elections.kalshi.com/trade-api/v2/markets/trades?ticker=${ticker(r.t)}&min_ts=${lk/1e3-10}&max_ts=${lk/1e3+65}&limit=1000${cur?'&cursor='+cur:''}`);if(!q.ok)throw 0;d=await q.json();}catch{await sleep(1200*(a+1));}}
  if(!d){ok=false;break;}all.push(...(d.trades||[]));cur=d.cursor;if(!cur||!d.trades.length)break;}
 if(!ok){bad++;continue;}const M=new Map();for(const t of all.sort((a,b)=>a.created_time<b.created_time?-1:1)){const ms=Math.floor((Date.parse(t.created_time)-lk)/250)*250,y=Math.round(+t.yes_price_dollars*1000)/10,s=t.taker_side==='yes'?1:0,k=ms+'|'+y+'|'+s;M.set(k,(M.get(k)||0)+ +t.count_fp);}
 o[r.t]=[...M].map(([k,v])=>[...k.split('|').map(Number),Math.round(v)]);if(++n%100===0){fs.writeFileSync(OUT,JSON.stringify(o));console.log(n,bad);}await sleep(50);}}
await Promise.all(Array.from({length:W},w));fs.writeFileSync(OUT,JSON.stringify(o));console.log('done',Object.keys(o).length,'bad',bad);
