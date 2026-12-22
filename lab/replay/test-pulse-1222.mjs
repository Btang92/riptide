// Dec 22: is the app's composite price (median of Coinbase + 5 exchanges) biased vs Kalshi's settlement, and which price makes the better read?
// Per round: composite − Coinbase at each server checkpoint (checkpoints.json px, Coinbase 1-min candle interpolated) vs Kalshi's next strike (= this round's settlement, BRTI 60-s avg) − Coinbase's last minute.
// Read at each checkpoint with the same σ (last 60 Coinbase 1-min moves): composite / Coinbase / composite − trailing offset / Coinbase − trailing offset, scored on the result.
// Usage: node lab/replay/test-pulse-1222.mjs
import fs from 'fs';import {pUp} from './lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),c=J('lab/data/checkpoints.json'),k=J('lab/data/kx.json'),C=J('lab/data/candles.json'),M=6e4;
const med=a=>{a=[...a].sort((x,y)=>x-y);return a.length?a[a.length>>1]:null};
const K={};for(const r of Object.values(k))K[r.open*1000]=r;
const cbAt=t=>{const m=Math.floor(t/M)*M,y=C[m];return y?y[3]:null;}; // open of the current minute = last price known for sure at t (no peeking at the close)
const sig=t=>{const m=Math.floor(t/M)*M-M;let v=0,n=0;for(let i=0;i<60;i++){const a=C[m-i*M],b=C[m-(i+1)*M];if(a&&b){v+=Math.log(a[4]/b[4])**2;n++;}}return n<40?null:Math.sqrt(v/n/60);};
const byR={};for(const x of c){if(!x.px||!x.strike)continue;(byR[x.start]??=[]).push(x);}
const S=Object.keys(byR).map(Number).sort((a,b)=>a-b).filter(s=>K[s]&&K[s+9e5]&&C[s+9e5-M]);
// offsets known BEFORE round s: rounds that settled before s opened
const off={comp:[],cb:[]},R=[];
for(const s of S){const L=byR[s],nx=K[s+9e5],y=C[s+9e5-M],kal=nx.strike-(y[1]+y[2]+y[3]+y[4])/4,d=med(L.map(x=>x.px-cbAt(x.at)).filter(v=>v!=null));
 R.push({s,L,up:K[s].yes,oc:med(off.comp.slice(-32))??0,ob:med(off.cb.slice(-32))??0});off.comp.push(d-kal);off.cb.push(-kal);}
const ll=(p,y)=>-Math.log(Math.min(.999,Math.max(.001,y?p:1-p)));
console.log(R.length,'rounds',new Date(R[0].s).toISOString().slice(0,10),'→',new Date(R.at(-1).s).toISOString().slice(0,10));
for(const cs of[240,300,480,600]){const A={comp:[],cb:[],compAdj:[],cbAdj:[]};
 for(const r of R.slice(32)){const x=r.L.find(q=>q.s===cs);if(!x)continue;const cb=cbAt(x.at),sg=sig(x.at);if(cb==null||!sg)continue;const left=(r.s+9e5-x.at)/1e3;
  const P={comp:x.px,cb,compAdj:x.px-r.oc,cbAdj:cb-r.ob};for(const n in P)A[n].push([pUp(P[n],x.strike,left,sg),r.up]);}
 const sc=a=>{const l=a.reduce((s,[p,y])=>s+ll(p,y),0)/a.length,acc=a.filter(([p,y])=>(p>=.5)===!!y).length/a.length;return`ll ${l.toFixed(4)} acc ${(acc*100).toFixed(1)}%`;};
 const dif=(a,b)=>{const d=a.map(([p,y],i)=>ll(b[i][0],y)-ll(p,y)),m=d.reduce((s,v)=>s+v,0)/d.length,se=Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length);return`${(m*1e3).toFixed(2)}±${(se*1e3).toFixed(2)}`;};
 console.log(`${cs/60}:00 n=${A.comp.length} | composite ${sc(A.comp)} | Coinbase ${sc(A.cb)} | composite−offset ${sc(A.compAdj)} | Coinbase−offset ${sc(A.cbAdj)} | gain ×1000 vs composite: Coinbase ${dif(A.cb,A.comp)}, comp−off ${dif(A.compAdj,A.comp)}, CB−off ${dif(A.cbAdj,A.comp)}`);}
// 18a bet rule at the server's 4:00 checkpoint with its recorded asks (same asks both ways, so the difference is fair), composite vs composite − trailing offset (window W rounds)
const feeP=a=>0.07*a*(100-a)/100,r18=(pu,ya,na)=>{const c=pu>=.5?1:0,kk=c?ya:na,p=Math.max(pu,1-pu)*100;if(kk>=75&&kk<=90&&p-kk-feeP(kk)>=3)return{c,k:kk};const v=ya>=na?1:0,g=v?ya:na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
const ms=d=>{const n=d.length,m=d.reduce((s,v)=>s+v,0)/n;return{m,se:Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n),n};};
for(const W of[16,32,96]){const off2=[],base=[],adj=[],ch=[];let nb=0,na=0;
 for(const s of S){const L=byR[s],nx=K[s+9e5],y=C[s+9e5-M],kal=nx.strike-(y[1]+y[2]+y[3]+y[4])/4,d=med(L.map(x=>x.px-cbAt(x.at)).filter(v=>v!=null)),o=off2.length>=W?med(off2.slice(-W)):null;off2.push(d-kal);if(o==null)continue;
  const x=L.find(q=>q.s===240);if(!x||!(x.ya>0&&x.na>0&&x.ya<100&&x.na<100))continue;const sg=sig(x.at);if(!sg)continue;const left=(s+9e5-x.at)/1e3,up=K[s].yes;
  const pnl=b=>b?(b.c===up?100-b.k:-b.k)-feeP(b.k):0,b0=r18(pUp(x.px,x.strike,left,sg),x.ya,x.na),b1=r18(pUp(x.px-o,x.strike,left,sg),x.ya,x.na);
  if(b0)nb++;if(b1)na++;base.push(pnl(b0));adj.push(pnl(b1));if(!!b0!==!!b1||(b0&&b1&&b0.c!==b1.c))ch.push(pnl(b1)-pnl(b0));}
 const d=ms(adj.map((v,i)=>v-base[i]));console.log(`18a at 4:00, offset window ${W}: composite ${nb} bets, corrected ${na} bets, ${ch.length} changed; Δ ${d.m.toFixed(3)}±${d.se.toFixed(3)} ¢/round; changed bets Δ ${ms(ch).m.toFixed(1)}¢ each; newest 25% Δ ${ms(adj.slice(-Math.floor(adj.length/4)).map((v,i,a)=>v-base[base.length-a.length+i])).m.toFixed(3)}`);}
