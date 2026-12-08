// Converts dlpar.mjs output into lab/data/khist.json (same shape as the server's Kalshi history: start, strike, up, cps{s:{ya,na}})
// plus lab/data/kxmin.json (start → per-minute [end offset s, yes bid ¢, yes ask ¢, contracts]). Checkpoint s = last quote of the minute ending at open+s.
import fs from 'fs';
const kx=JSON.parse(fs.readFileSync(process.argv[2]||'lab/data/kx.json'));const S=[120,180,240,300,360,420,480,600];const kh=[],mins={};let bad=0;
for(const r of Object.values(kx)){if(r.yes==null||!r.c||!r.c.length){bad++;continue;}const st=r.open*1000;
 const c=r.c.map(x=>[x[0]-r.open,x[1]!=null?Math.round(x[1]*100):null,x[2]!=null?Math.round(x[2]*100):null,x[3]]).sort((a,b)=>a[0]-b[0]);mins[st]=c;
 const cps={};for(const s of S){let q=null;for(const x of c)if(x[0]<=s&&x[1]!=null&&x[2]!=null)q=x;if(!q||s-q[0]>120)continue;if(q[2]<=0||q[2]>=100||q[1]<=0)continue;cps[s]={ya:q[2],na:100-q[1]};}
 kh.push({start:st,strike:r.strike,up:r.yes,cps});}
kh.sort((a,b)=>a.start-b.start);fs.writeFileSync('lab/data/khist.json',JSON.stringify(kh));fs.writeFileSync('lab/data/kxmin.json',JSON.stringify(mins));
console.log(kh.length,'rounds',bad,'skipped',new Date(kh[0].start).toISOString(),'→',new Date(kh.at(-1).start).toISOString());
