// Binance public files (data.binance.vision, next-day): BTCUSDT futures order-book depth (a snapshot every ~30 s: BTC resting within 0.2/1/2/3/4/5% of price, bids and asks)
// and 1-minute spot closes for a basket of alts. → lab/data/depth.json {sec: [bid.2,bid1,bid2,bid5,ask.2,ask1,ask2,ask5]}, lab/data/alts.json {sym:{minuteMs:close}}
// Usage: node lab/book/fetch.mjs <from YYYY-MM-DD> <to YYYY-MM-DD>   (needs `unzip`)
import fs from 'fs';import {execFileSync} from 'child_process';import os from 'os';import path from 'path';
const [A,B]=process.argv.slice(2),D=864e5,T=fs.mkdtempSync(path.join(os.tmpdir(),'bk-')),H='https://data.binance.vision/data/';
const SY=['BTCUSDT','ETHUSDT','SOLUSDT','XRPUSDT','DOGEUSDT','BNBUSDT','ADAUSDT','AVAXUSDT','LINKUSDT','LTCUSDT','SUIUSDT','PAXGUSDT','EURUSDT'];
const rd=(f,d)=>fs.existsSync(f)?JSON.parse(fs.readFileSync(f)):d,dep=rd('lab/data/depth.json',{}),alt=rd('lab/data/alts.json',{}),done=rd('lab/data/book-done.json',{}),jobs=[];
for(let t=Date.parse(A);t<=Date.parse(B);t+=D){const d=new Date(t).toISOString().slice(0,10);jobs.push(['depth',d,`futures/um/daily/bookDepth/BTCUSDT/BTCUSDT-bookDepth-${d}.zip`]);for(const s of SY)jobs.push([s,d,`spot/daily/klines/${s}/1m/${s}-1m-${d}.zip`]);}
const IX={'-0.20':0,'-1.00':1,'-2.00':2,'-5.00':3,'0.20':4,'1.00':5,'2.00':6,'5.00':7};let i=0,bad=[];
async function w(id){while(i<jobs.length){const [k,d,u]=jobs[i++];if(done[k+d])continue;let b=null;for(let a=0;a<4&&!b;a++){try{const r=await fetch(H+u);if(r.status===404)break;if(!r.ok)throw 0;b=Buffer.from(await r.arrayBuffer());}catch(e){await new Promise(s=>setTimeout(s,1500*(a+1)));}}
 if(!b){bad.push(k+d);continue;}const z=path.join(T,id+'.zip');fs.writeFileSync(z,b);const L=execFileSync('unzip',['-p',z],{maxBuffer:3e8}).toString().split('\n');
 if(k==='depth')for(const l of L){const [ts,p,q]=l.split(','),j=IX[p];if(j==null)continue;(dep[Date.parse(ts.replace(' ','T')+'Z')/1e3]??=Array(8).fill(null))[j]=+(+q).toFixed(1);}
 else{const o=alt[k]??={};for(const l of L){const x=l.split(',');if(!(+x[0]>0))continue;let t=+x[0];if(t>1e14)t/=1e3;o[t]=+x[4];}}done[k+d]=1;}}
await Promise.all([...Array(10)].map((_,j)=>w(j)));fs.writeFileSync('lab/data/depth.json',JSON.stringify(dep));fs.writeFileSync('lab/data/alts.json',JSON.stringify(alt));fs.writeFileSync('lab/data/book-done.json',JSON.stringify(done));
console.log('depth snapshots',Object.keys(dep).length,Object.entries(alt).map(([s,o])=>s+' '+Object.keys(o).length).join(', '),'missing',bad.join(' '));
