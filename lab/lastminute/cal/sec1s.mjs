// Binance spot BTCUSDT 1s closes for the last 150 s of every 15-min slot, N days back → sec.json
import fs from 'fs';import {execFileSync,spawn} from 'node:child_process';import {createInterface} from 'node:readline';
const N=+process.argv[2]||15,OUT='sec.json',P=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT)):{};
for(let i=N;i>=1;i--){const day=new Date(Date.now()-i*864e5).toISOString().slice(0,10),zip=`k${day}.zip`;
 try{execFileSync('curl',['-sS','--fail','-m','300','-o',zip,`https://data.binance.vision/data/spot/daily/klines/BTCUSDT/1s/BTCUSDT-1s-${day}.zip`]);}catch{console.log(day,'n/a');continue;}
 const p=spawn('unzip',['-p',zip]);let n=0;for await(const line of createInterface({input:p.stdout})){const f=line.split(',');let ts=+f[0];if(!(ts>0))continue;if(ts>1e14)ts=Math.floor(ts/1000);const s=Math.floor(ts/1000);if(s%900>=750){P[s]=+f[4];n++;}}
 fs.unlinkSync(zip);console.log(day,n);}
fs.writeFileSync(OUT,JSON.stringify(P));console.log(Object.keys(P).length,'seconds');
