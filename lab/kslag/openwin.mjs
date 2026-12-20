// Binance spot BTCUSDT 1-second closes around every 15-minute round OPEN (opening-seconds test, Dec 19 eve). data.binance.vision daily 1s klines.
// Usage (repo root): node lab/kslag/openwin.mjs <tmpdir> <days>   → <tmpdir>/openwin.json  {openSec: [avg of the 60 s before the open, {s: last close at or before open+s}]} for s = 5,10,15,20,30
import fs from 'fs';import {execFileSync,spawn} from 'node:child_process';import {createInterface} from 'node:readline';
const DIR=process.argv[2],N=+(process.argv[3]||71),OUT=DIR+'/openwin.json',W=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT)):{},S=[5,10,15,20,30],acc={};
for(let i=N;i>=1;i--){const day=new Date(Date.now()-i*864e5).toISOString().slice(0,10),zip=`${DIR}/${day}.zip`;
  try{execFileSync('curl',['-sS','--fail','-m','300','-o',zip,`https://data.binance.vision/data/spot/daily/klines/BTCUSDT/1s/BTCUSDT-1s-${day}.zip`],{stdio:'pipe'});}catch{console.log(day,'n/a');continue;}
  const p=spawn('unzip',['-p',zip]);for await(const line of createInterface({input:p.stdout})){const f=line.split(',');let ts=+f[0];if(!(ts>0))continue;if(ts>1e14)ts=Math.floor(ts/1000);const s=Math.floor(ts/1000),m=s%900,c=+f[4];
    if(m>=840){const g=acc[s-m+900]??={k:[],q:{}};g.k.push(c);}else if(m<30){const g=acc[s-m]??={k:[],q:{}};g.q[m]=c;}}
  fs.unlinkSync(zip);}
for(const[o,g]of Object.entries(acc)){if(g.k.length<50||Object.keys(g.q).length<25)continue;const q={};for(const s of S)for(let u=s-1;u>=0;u--)if(g.q[u]!=null){q[s]=g.q[u];break;}W[o]=[+(g.k.reduce((a,b)=>a+b,0)/g.k.length).toFixed(2),q];}
fs.writeFileSync(OUT,JSON.stringify(W));console.log('windows',Object.keys(W).length);
