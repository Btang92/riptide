// Shrinks kt.json to what the final-minute test needs: per round, Kalshi trades from 60 s before close (price, taker side) at 1-s resolution:
// for every second s in [C-60, C): last trade yes price ≤ s, first YES-taker and first NO-taker price in (s, s+3].
import {readFileSync,writeFileSync,existsSync} from 'fs';
const T=JSON.parse(readFileSync(process.argv[2]||'kt.json')),R=JSON.parse(readFileSync('rounds.json')),OUT=process.argv[3]||'compact.json';
const O=existsSync(OUT)?JSON.parse(readFileSync(OUT)):{};
for(const r of R){const tr=T[r.t];if(!tr||O[r.t])continue;const ts=[...tr].sort((a,b)=>a[0]-b[0]),C=r.close/1000,row={c:C,k:r.strike,u:r.up,e:r.exp,s:[]};
 for(let s=C-60;s<C;s++){const l=ts.filter(t=>t[0]<=s*1000).at(-1),nx=ts.filter(t=>t[0]>s*1000&&t[0]<=(s+3)*1000);const y=nx.find(t=>t[2]===1),n=nx.find(t=>t[2]===0);
  row.s.push([l?Math.round(l[1]*10)/10:null,l?Math.round(s-l[0]/1000):null,y?Math.round(y[1]*10)/10:null,n?Math.round(n[1]*10)/10:null]);}
 O[r.t]=row;}
writeFileSync(OUT,JSON.stringify(O));console.log(Object.keys(O).length,'rounds',JSON.stringify(O).length,'bytes');
