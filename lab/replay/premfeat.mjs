// Coinbase premium + BTC–ETH coupling inputs at the 4:00 lock (used by test-1221-eve.mjs and test-1221-eveb.mjs).
import fs from 'fs';const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4;
export const C=J('lab/data/candles.json'),AL=J('lab/data/alts.json'),U=J('lab/usdt/minutes.json'),BN=AL.BTCUSDT,EN=AL.ETHUSDT;
const ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/n;return{m,n};};
const usd=u=>{for(let i=0;i<5;i++){const v=U[u-i*M];if(v)return v;}return null;};
const PR={},prem=u=>{if(u in PR)return PR[u];const c=C[u],b=BN[u],x=usd(u);return PR[u]=c&&b&&x?Math.log(c[4]/(b*x))*1e4:null;};
const pmean=(u,k,min)=>{let s=0,c=0;for(let i=0;i<k;i++){const v=prem(u-i*M);if(v!=null){s+=v;c++;}}return c<min?null:s/c;};
const r1=(S,u)=>{const a=S[u],b=S[u-M];return a&&b?Math.log(a/b):null;};
const coup=(u,k)=>{const x=[],y=[];for(let i=0;i<k;i++){const a=r1(BN,u-i*M),b=r1(EN,u-i*M);if(a!=null&&b!=null){x.push(a);y.push(b);}}if(x.length<k*.7)return null;const mx=ms(x).m,my=ms(y).m;let sxy=0,sxx=0,syy=0;for(let i=0;i<x.length;i++){sxy+=(x[i]-mx)*(y[i]-my);sxx+=(x[i]-mx)**2;syy+=(y[i]-my)**2;}return{r:sxy/Math.sqrt(sxx*syy||1),beta:sxy/(syy||1),sx:Math.sqrt(sxx/x.length)};};
export const UNS=new Set(['corr ETH 60m','corr 60m − 24h']);
export const feat=t=>{const u=t+180e3,p=prem(u),m24=pmean(u,1440,1000),z={};if(p==null||m24==null)return null;
 z['prem − 24h']=p-m24;const m15=pmean(u,15,10);if(m15==null)return null;z['prem 15m − 24h']=m15-m24;
 for(const k of[1,5,15,60]){const q=prem(u-k*M);if(q==null)return null;z[`prem chg ${k}m`]=p-q;}const q0=prem(t-M);if(q0==null)return null;z['prem since open']=p-q0;
 const c60=coup(u,60),c24=coup(u,1440);if(!c60||!c24)return null;z['corr ETH 60m']=c60.r;z['corr 60m − 24h']=c60.r-c24.r;
 const b=BN[u],b0=BN[t-M],e=EN[u],e0=EN[t-M];if(!b||!b0||!e||!e0)return null;z['BTC net of ETH']=(Math.log(b/b0)-c24.beta*Math.log(e/e0))/(c24.sx*2);return z;};
