// Dec 23 eve. PRE-REGISTERED out-of-sample check of the LIVE bet rule (18a BTC side, with and without the 22a price calibration)
// on Kalshi's /historical/ archive Jun 9 – Sep 19 2026 — rounds no BTC rule was ever chosen on. Nothing is fitted here.
// Decision at the 4:00 minute close (candle close asks, sub-cent), read = live pUp from Coinbase 1-min (spot, σ of last 60 moves, 660 s left).
// 18a: our side's ask 75–90¢ and read ≥ ask + fee + 3, else favourite 91–93¢ when the read agrees. Fee 0.07·P·(1−P).
// Baselines (does the read add anything?): every 75–90¢ favourite at 4:00; same + 91–93¢ favourites.
// Pass mark set before looking: 18a (LIVE32) ¢/contract > 0 with mean − 1 SE > 0 and 150+ bets; and 18a − favourite baseline on the SAME rounds reported.
// Usage: node lab/hist18a/test.mjs   (needs lab/data/hist18a.json from dl.mjs and lab/data/candles-hist.json from cb.mjs)
import fs from 'fs';import {pUp,et} from '../replay/lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),H=J('lab/data/hist18a.json'),C=J('lab/data/candles-hist.json'),M=6e4,feeP=a=>0.07*a*(100-a)/100,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const typ=t=>{const x=C[t];return x?(x[1]+x[2]+x[3]+x[4])/4:null;},med=a=>{const s=[...a].sort((p,q)=>p-q),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const T=Object.keys(H.mk).map(Number).filter(t=>H.mk[t]&&H.mk[t].r!=null&&H.mk[t].k).sort((a,b)=>a-b);
const samp=new Map();for(const t of T){const v=typ(t-M);if(v!=null&&Math.abs(v-H.mk[t].k)<150)samp.set(t,v-H.mk[t].k);}const allT=[...samp.keys()];
const hist=(t,n)=>{const out=[];let lo=0,hi=allT.length;while(lo<hi){const m=(lo+hi)>>1;if(allT[m]<t)lo=m+1;else hi=m;}for(let i=lo-1;i>=0&&out.length<n;i--){if(t-allT[i]>n*9e5*3)break;out.push(samp.get(allT[i]));}return out;};
const off32=t=>{const h=hist(t,32);return h.length>=8?med(h):0;};
const sig=t=>{const prev=[];for(let i=60;i>=0;i--){const x=C[t+240e3-M-i*M];if(x)prev.push(x[4]);}if(prev.length<40)return null;let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return Math.sqrt(v/(prev.length-1)/60);};
const r18=(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k,part:'band'};const v=ya>=na?1:0,g=v?ya:na;return g>=91&&g<=93&&v===c?{c:v,k:g,part:'add'}:null;};
const rows=[];let noq=0,nocb=0;
for(const t of T){const q=(H.cd[t]||[]).find(x=>x[0]===240);if(!q||q[1]==null||q[2]==null){noq++;continue;}const ya=q[2]*100,na=100-q[1]*100;if(ya<=0||na<=0||ya>=100||na>=100){noq++;continue;}
 const cm=C[t+240e3-M],sg=sig(t);if(!cm||!sg){nocb++;continue;}const k=H.mk[t].k,up=H.mk[t].r,spot=cm[4];
 const pr=pUp(spot,k,660,sg),pc=pUp(spot-off32(t),k,660,sg),fav=ya>=na?1:0,fk=fav?ya:na;
 const pay=z=>z?{pnl:(z.c===up?100-z.k:-z.k)-feeP(z.k),won:z.c===up,k:z.k,part:z.part}:null;
 rows.push({t,up,raw:pay(r18(pr,ya,na)),cal:pay(r18(pc,ya,na)),fav:pay(fk>=75&&fk<=90?{c:fav,k:fk}:null),fav2:pay(fk>=75&&fk<=93?{c:fav,k:fk}:null),pr,pc,fk,side:fav});}
console.log(`rounds ${rows.length} (${new Date(rows[0].t).toISOString().slice(0,10)} → ${new Date(rows.at(-1).t).toISOString().slice(0,10)}); no 4:00 quote ${noq}, no candles ${nocb}`);
const st=(A,k,flt=()=>true)=>{const b=A.map(r=>r[k]).filter(x=>x&&flt(x)),n=b.length;if(!n)return'0 bets';const m=b.reduce((s,x)=>s+x.pnl,0)/n,se=Math.sqrt(b.reduce((s,x)=>s+(x.pnl-m)**2,0)/Math.max(1,n-1)/n);return`${n} bets ${Math.round(b.filter(x=>x.won).length/n*100)}% @${(b.reduce((s,x)=>s+x.k,0)/n).toFixed(1)}¢ ${f(m)}±${se.toFixed(1)}¢/ct`;};
const pr=(A,a,b)=>{const d=A.map(r=>(r[a]?.pnl||0)-(r[b]?.pnl||0)),n=d.length,m=d.reduce((x,y)=>x+y,0)/n,se=Math.sqrt(d.reduce((x,y)=>x+(y-m)**2,0)/(n-1)/n);return`${f(m,3)}±${se.toFixed(3)} ¢/round`;};
console.log('\n18a LIVE (22a calibration):',st(rows,'cal'),'| band part',st(rows,'cal',x=>x.part==='band'),'| 91–93 add-on',st(rows,'cal',x=>x.part==='add'));
console.log('18a raw (no calibration):  ',st(rows,'raw'),'| band part',st(rows,'raw',x=>x.part==='band'),'| add-on',st(rows,'raw',x=>x.part==='add'));
console.log('every 75–90¢ favourite:    ',st(rows,'fav'));console.log('every 75–93¢ favourite:    ',st(rows,'fav2'));
console.log('paired: cal − raw',pr(rows,'cal','raw'),'| cal − none',pr(rows,'cal','zz'),'| fav − none',pr(rows,'fav','zz'));
// does the read add, inside the same 75–90 favourite rounds? 18a band bets vs favourite rounds it skips
const inb=rows.filter(r=>r.fav);console.log(`\ninside 75–90¢ favourite rounds (${inb.length}): 18a bets the favourite ${st(inb.filter(r=>r.cal&&r.cal.part==='band'),'fav')} | skipped favourites ${st(inb.filter(r=>!(r.cal&&r.cal.part==='band')),'fav')}`);
const ll=(A,k)=>A.reduce((s,r)=>{const q=Math.min(1-1e-6,Math.max(1e-6,r[k]));return s-(r.up?Math.log(q):Math.log(1-q));},0)/A.length;
console.log('log-loss at 4:00: read cal',ll(rows,'pc').toFixed(4),'raw',ll(rows,'pr').toFixed(4));
const mon={};for(const r of rows){const k=new Date(r.t).toISOString().slice(0,7);(mon[k]??=[]).push(r);}for(const k in mon)console.log(' ',k,'18a',st(mon[k],'cal'),'| fav 75–90',st(mon[k],'fav'));
const hb={};for(const r of rows){const h=et(r.t).h,b=h<12?'00–12 ET':'12–24 ET';(hb[b]??=[]).push(r);}for(const k in hb)console.log(' ',k,'18a',st(hb[k],'cal'));
fs.writeFileSync('lab/data/hist18a-rows.json',JSON.stringify(rows));
