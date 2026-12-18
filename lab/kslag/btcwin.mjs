// Binance spot BTCUSDT 1-second closes averaged over windows around every 15-minute round open and the 4:00 lock (data.binance.vision daily 1s klines).
// Usage (repo root): node lab/kslag/btcwin.mjs <tmpdir> <days>   → <tmpdir>/win.json  {openSec: {k: avg60 s before open, l: last at 4:00, a10, a30, a60: averages of the last 10/30/60 s before 4:00}}
import fs from 'fs';import {execFileSync,spawn} from 'node:child_process';import {createInterface} from 'node:readline';
const DIR=process.argv[2],N=+(process.argv[3]||71),OUT=DIR+'/win.json',W=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT)):{};
const acc={};const put=(s,p)=>{const m=s%900;if(m>=840){const g=acc[s-m+900]??={};(g.k??=[]).push(p);}if(m>=180&&m<240){const g=acc[s-m]??={};(g.s??=[]).push([m,p]);}};
for(let i=N;i>=1;i--){const day=new Date(Date.now()-i*864e5).toISOString().slice(0,10),zip=`${DIR}/${day}.zip`;
  try{execFileSync('curl',['-sS','--fail','-m','300','-o',zip,`https://data.binance.vision/data/spot/daily/klines/BTCUSDT/1s/BTCUSDT-1s-${day}.zip`]);}catch{console.log(day,'n/a');continue;}
  const p=spawn('unzip',['-p',zip]);let n=0;for await(const line of createInterface({input:p.stdout})){const f=line.split(',');let ts=+f[0];if(!(ts>0))continue;if(ts>1e14)ts=Math.floor(ts/1000);put(Math.floor(ts/1000),+f[4]);n++;}
  fs.unlinkSync(zip);if(i%10===0)console.log(day,n);}
const av=a=>a.reduce((s,x)=>s+x,0)/a.length;
for(const[o,g]of Object.entries(acc)){if(!g.k||!g.s||g.k.length<50||g.s.length<50)continue;const b=n=>av(g.s.filter(x=>x[0]>=240-n).map(x=>x[1]));W[o]={k:av(g.k),l:g.s.at(-1)[1],a10:b(10),a30:b(30),a60:b(60)};}
fs.writeFileSync(OUT,JSON.stringify(W));console.log('windows',Object.keys(W).length);
