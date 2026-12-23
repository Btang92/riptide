// Final-minute re-test with the calibrated price (Dec 22 eve). Reads rounds.json, sec.json (Binance 1-s closes), compact.json (Kalshi trades per second).
// Settlement-average math with offset = previous round's (expiration value − Binance 60-s average) or median of last 32; vs Kalshi's last trade; bets at the first real taker print within 3 s.
// Usage (in the data folder): node lmcal.mjs [edge¢=2] [prev|m32]
import {readFileSync} from 'fs';
const R=JSON.parse(readFileSync('rounds.json')).sort((a,b)=>a.close-b.close),P=JSON.parse(readFileSync('sec.json')),K=JSON.parse(readFileSync('compact.json'));
const px=s=>{for(let k=0;k<10;k++)if(P[s-k]!=null)return P[s-k];return null;};
const avg=(a,b)=>{let s=0,n=0;for(let x=a;x<b;x++){const v=px(x);if(v){s+=v;n++;}}return n>=50?s/n:null;};
const med=a=>{const b=[...a].sort((x,y)=>x-y);return b.length%2?b[(b.length-1)/2]:(b[b.length/2-1]+b[b.length/2])/2;};
const erf=x=>{const t=1/(1+0.3275911*Math.abs(x)),y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x);return x>=0?y:-y;};
const Phi=z=>0.5*(1+erf(z/Math.SQRT2)),fee=p=>0.07*p*(100-p)/100,ll=(p,u)=>-(u?Math.log(p):Math.log(1-p));
const TAUS=[45,30,15],EDGE=+(process.argv[2]??2),OFF=process.argv[3]||'prev';
const res={};for(const t of TAUS)res[t]={n:0,llM:0,llK:0,bets:0,w:0,pnl:0,sq:0,rep:{1:[],3:[],5:[],10:[]}};const allr={};for(const t of TAUS)allr[t]={n:0,ll:0};
const offs=[];let used=0;
for(const r of R){const C=r.close/1000,a=avg(C-60,C);if(a==null)continue;
 const off=offs.length<32?null:(OFF==='prev'?offs.at(-1):med(offs.slice(-32)));offs.push(r.exp-a);if(off==null)continue;
 const rets=[];for(let s=C-149;s<=C-60;s++){const x=px(s-1),y=px(s);if(x&&y)rets.push(Math.log(y/x));}if(rets.length<60)continue;
 const sig=Math.sqrt(rets.reduce((q,x)=>q+x*x,0)/rets.length),k=K[r.t];if(k)used++;
 for(const tau of TAUS){const now=C-tau;let known=0,kn=0;for(let s=C-60;s<now-1;s++){const v=px(s);if(v){known+=v+off;kn++;}}   // 1-s kline at s holds info to s+1: use only up to now
  const S=px(now-1);if(!S||kn<60-tau-6)continue;const rem=60-kn,mean=(known+rem*(S+off))/60,sd=(S*sig)*Math.sqrt(rem*(rem+1)*(2*rem+1)/6)/60;
  const pM=Math.min(.999,Math.max(.001,Phi((mean-r.strike)/Math.max(sd,.01))));allr[tau].n++;allr[tau].ll+=ll(pM,r.up);
  if(!k)continue;const row=k.s[now-(C-60)];if(!row||row[0]==null||row[1]>15)continue;
  const pK=Math.min(.99,Math.max(.01,row[0]/100)),x=res[tau];x.n++;x.llM+=ll(pM,r.up);x.llK+=ll(pK,r.up);
  const tryBet=(side,ask)=>{if(ask==null||ask>=99.5)return;const e=(side?pM:1-pM)*100-ask-fee(ask);if(e<EDGE)return;
   const win=side===(r.up===1),v=(win?100-ask:-ask)-fee(ask);x.bets++;if(win)x.w++;x.pnl+=v;x.sq+=v*v;
   for(const d of [1,3,5,10]){const q=k.s[now-(C-60)+3+d];if(q&&q[0]!=null)x.rep[d].push((side?q[0]:100-q[0])-ask);}};
  tryBet(true,row[2]);tryBet(false,row[3]!=null?100-row[3]:null);}}
console.log(`offset=${OFF} edge≥${EDGE}¢; rounds with Kalshi trades: ${used}`);
for(const t of TAUS)console.log(`  math-only log-loss at ${t}s left, all ${allr[t].n} rounds: ${(allr[t].ll/allr[t].n).toFixed(3)}`);
for(const tau of TAUS){const x=res[tau],m=x.pnl/Math.max(1,x.bets),sd=Math.sqrt(Math.max(0,x.sq/Math.max(1,x.bets)-m*m))/Math.sqrt(Math.max(1,x.bets));
 console.log(`${tau}s | n ${x.n} | log-loss math ${(x.llM/x.n).toFixed(3)} vs Kalshi last trade ${(x.llK/x.n).toFixed(3)} | bets ${x.bets} won ${(x.w/Math.max(1,x.bets)*100).toFixed(0)}% ${m>=0?'+':''}${m.toFixed(1)}±${sd.toFixed(1)}¢/ct | Kalshi our-side move after the fill: `+Object.entries(x.rep).map(([d,v])=>`+${d}s ${v.length?(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1):'—'}`).join(' '));}
