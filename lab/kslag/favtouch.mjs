// Dec 22 (outside-review follow-up). Strong favourites at REAL Kalshi trade prints, one entry per round, rule fixed in advance:
// FIRST TOUCH: the first minute close at 5:00/6:00/7:00/8:00 where the favourite's ask (sub-cent, from dlpar2 raw minute quotes) is in the band.
// Bands: 93.0–95.9 (placebo below), 96.0–98.0 (the lead), 98.1–99.5 (above). Signal at that minute close (T).
// Fill = first favourite-side TAKER print 1–10 s after T at ≤ limit (98.0¢ for the lead band; signal ask + 1¢ for the others); misses are logged with their outcome.
// Test = exact Poisson-binomial on losses vs each entry's break-even loss chance 1 − (fill + slip + fee)/100, at slip 0 / 0.5 / 1¢.
// Also: how often a print at or below the quoted ask exists within 3 s (are the quotes hittable?), and losses by day.
// Usage (repo root): node lab/kslag/favtouch.mjs [kx.json=lab/data/kx.json] [trades cache=lab/data/favtouch-trades.json] [workers=8]
import fs from 'fs';import {et} from '../replay/lib.mjs';
const KX=process.argv[2]||'lab/data/kx.json',OUT=process.argv[3]||'lab/data/favtouch-trades.json',W=+(process.argv[4]||8),sleep=t=>new Promise(r=>setTimeout(r,t));
const kx=JSON.parse(fs.readFileSync(KX)),T=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT)):{};
const MO=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],pad=n=>String(n).padStart(2,'0');
const ticker=t=>{const p=et(t+900000);return `KXBTC15M-${pad(p.y%100)}${MO[p.mo-1]}${pad(p.d)}${pad(p.h)}${pad(p.mi)}-${pad(p.mi)}`;};
const BANDS=[['93.0–95.9',93,95.95,null],['96.0–98.0',96,98.0,98.0],['98.1–99.5',98.05,99.5,null]];
const sig=[];for(const r of Object.values(kx)){if(r.yes==null||!r.c||!r.c.length)continue;const open=r.open*1000,c=[...r.c].sort((a,b)=>a[0]-b[0]);
 for(const[nm,lo,hi,lim]of BANDS)for(const s of[300,360,420,480]){const x=c.find(q=>q[0]-r.open===s);if(!x||x[1]==null||x[2]==null)continue;const ya=x[2]*100,na=100-x[1]*100,fav=ya>=na?1:0,k=fav?ya:na;
  if(k>=lo-1e-9&&k<=hi+1e-9){sig.push({t:open,s,band:nm,fav,k:Math.round(k*10)/10,lim:lim??Math.round(k*10)/10+1,up:r.yes});break;}}}
const need=[...new Set(sig.map(x=>x.t+'|'+x.s))].filter(k=>!T[k]);console.log(sig.length,'signals,',need.length,'trade windows to fetch');
let i=0,n=0,bad=0;async function w(){while(i<need.length){const key=need[i++],[t,s]=key.split('|').map(Number),T0=t/1e3+s;let cur='',all=[],ok=true;
 for(let p=0;p<10;p++){let d=null;for(let a=0;a<8&&!d;a++){try{const q=await fetch(`https://api.elections.kalshi.com/trade-api/v2/markets/trades?ticker=${ticker(t)}&min_ts=${T0-5}&max_ts=${T0+31}&limit=1000${cur?'&cursor='+cur:''}`);if(!q.ok)throw 0;d=await q.json();}catch{await sleep(1200*(a+1));}}
  if(!d){ok=false;break;}all.push(...(d.trades||[]));cur=d.cursor;if(!cur||!d.trades.length)break;}
 if(!ok){bad++;continue;}T[key]=all.map(x=>[Date.parse(x.created_time)-T0*1e3,Math.round(+x.yes_price_dollars*1000)/10,x.taker_side==='yes'?1:0,Math.round(+x.count_fp)]).sort((a,b)=>a[0]-b[0]);
 if(++n%200===0){fs.writeFileSync(OUT,JSON.stringify(T));console.log(n,bad);}await sleep(40);}}
await Promise.all(Array.from({length:W},w));fs.writeFileSync(OUT,JSON.stringify(T));if(need.length)console.log('fetched',n,'bad',bad);
const fee=p=>0.07*p*(100-p)/100;
// P(L ≤ obs) for independent Bernoulli(p_i) losses
const pb=(P,obs)=>{let d=[1];for(const p of P){const e=Array(d.length+1).fill(0);d.forEach((v,j)=>{e[j]+=v*(1-p);e[j+1]+=v*p;});d=e;}return d.slice(0,obs+1).reduce((a,b)=>a+b,0);};
const day=t=>new Date(t).toISOString().slice(0,10);
for(const[nm]of BANDS){const L=sig.filter(x=>x.band===nm);let hit3=0;const F=[],miss=[];
 for(const x of L){const tr=T[x.t+'|'+x.s];if(!tr)continue;const px=p=>x.fav?p[1]:100-p[1],mine=tr.filter(p=>p[2]===x.fav);
  if(mine.some(p=>p[0]>=0&&p[0]<=3000&&px(p)<=x.k+1e-9))hit3++;const f=mine.find(p=>p[0]>=1000&&p[0]<=10000&&px(p)<=x.lim+1e-9);
  if(f)F.push({...x,fill:px(f),won:x.fav===x.up?1:0});else miss.push({...x,won:x.fav===x.up?1:0});}
 const n=F.length,loss=F.filter(x=>!x.won).length,ms=L.filter(x=>T[x.t+'|'+x.s]).length;
 console.log(`\n${nm}¢ first touch 5:00–8:00: ${L.length} rounds (by minute ${[300,360,420,480].map(s=>L.filter(x=>x.s===s).length).join('/')}); quoted ask hit by a print ≤ it within 3 s: ${(hit3/ms*100).toFixed(0)}%`);
 console.log(`  filled ${n} at avg ${(F.reduce((a,x)=>a+x.fill,0)/n).toFixed(2)}¢ (quote avg ${(F.reduce((a,x)=>a+x.k,0)/n).toFixed(2)}¢), lost ${loss}; missed ${miss.length}, of which lost ${miss.filter(x=>!x.won).length}`);
 for(const sl of[0,.5,1]){const P=F.map(x=>Math.max(0,1-(x.fill+sl+fee(x.fill+sl))/100)),ex=P.reduce((a,b)=>a+b,0),net=F.reduce((a,x)=>a+(x.won?100-x.fill-sl:-(x.fill+sl))-fee(x.fill+sl),0)/n;
  console.log(`  slip ${sl}¢: break-even losses ${ex.toFixed(1)} vs ${loss} lost → P(this few by chance) ${pb(P,loss).toFixed(4)}; net ${net>=0?'+':''}${net.toFixed(2)}¢/contract`);}
 const ld={};for(const x of F)if(!x.won)ld[day(x.t)]=(ld[day(x.t)]||0)+1;console.log('  losses by day:',JSON.stringify(ld));
 const h=Math.floor(n/2),half=A=>{const l=A.filter(x=>!x.won).length,e=A.reduce((a,x)=>a+1-(x.fill+fee(x.fill))/100,0);return`${A.length} entries lost ${l} vs break-even ${e.toFixed(1)}`;};console.log(`  older half ${half(F.slice(0,h))} | newer half ${half(F.slice(h))}`);}
