// Dec 18. Compact forward checks on rebuilt rounds (fixed rules, nothing fitted): 18a replay since key dates; small run-up; $500 level; 23–01 UTC; Coinbase 3-min flow; fixed dip-buy.
import fs from 'fs';import {R,feeP} from './sim.mjs';import {pUp} from './lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),C=J('lab/data/candles.json'),K=J('lab/data/kxfull.json'),FL=J('lab/flowdata/minutes.json').m,M=6e4,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const st=A=>{const n=A.length;if(!n)return'0 bets';const m=A.reduce((s,x)=>s+x.pnl,0)/n,se=n>1?Math.sqrt(A.reduce((s,x)=>s+(x.pnl-m)**2,0)/(n-1)/n):0;return`${n} bets ${Math.round(A.filter(x=>x.won).length/n*100)}% ${f(m)}±${se.toFixed(1)}`;};
const r18=a=>{if(!a||!a.f||a.ya==null||a.na==null)return null;const c=a.pu>=.5?1:0,k=c?a.ya:a.na,p=Math.max(a.pu,1-a.pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=a.ya>=a.na?1:0,g=v?a.ya:a.na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
const sg=t=>{const v=[];for(let i=0;i<60;i++){const a=C[t-M-i*M],b=C[t-2*M-i*M];if(a&&b)v.push(Math.log(a[4]/b[4])**2);}return v.length<40?null:Math.sqrt(v.reduce((s,x)=>s+x,0)/v.length/60);};
const B=R.map(o=>{const a=o.at[240],z=r18(a);if(!z)return null;const won=z.c===o.up,e=o.at[120],ru=e?z.k-(z.c?e.ya:e.na):null,sp=C[o.t+180e3][4],lo=Math.min(sp,o.strike),hi=Math.max(sp,o.strike);let b=0,s=0,m=0;for(let i=1;i<4;i++){const x=FL[(o.t+i*M)/1e3];if(x){b+=x[0];s+=x[1];m++;}}
 const L=z.k-10;let dip=null;for(const x of K[o.t]||[]){if(x[0]<=240||x[0]>480||x[4]==null)continue;const w=C[o.t+(x[0]-120)*1e3],q=sg(o.t+(x[0]-60)*1e3);if(!w||!q)continue;let p=pUp(w[4],o.strike,960-x[0],q)*100;if(!z.c)p=100-p;const l=z.c?x[4]:100-x[5];if(l<=L-1&&p>=L+.0175*L*(100-L)/100+8){dip={won,pnl:(won?100-L:-L)-.0175*L*(100-L)/100};break;}}
 return{t:o.t,...z,won,pnl:(won?100-z.k:-z.k)-feeP(z.k),ru,lvl:Math.floor(hi/500)>Math.floor(lo/500),u:new Date(o.t+9e5).getUTCHours(),imb:m===3?(z.c?1:-1)*(b-s)/(b+s):null,dip};}).filter(Boolean);
const s=t=>B.filter(x=>x.t>=Date.parse(t));console.log('all',st(B));for(const d of['2026-11-29T00:00Z','2026-12-06T23:15Z','2026-12-11T12:00Z','2026-12-17T12:00Z','2026-12-17T23:15Z'])console.log('since',d,st(s(d)));
let A=s('2026-12-08T12:00Z');console.log('run-up ≤8',st(A.filter(x=>x.ru!=null&&x.ru<=8)),'| >8',st(A.filter(x=>x.ru>8)));
A=s('2026-12-10T12:00Z');console.log('$500 between',st(A.filter(x=>x.lvl)),'| none',st(A.filter(x=>!x.lvl)));
A=s('2026-12-06T23:15Z');console.log('settles 23–01 UTC hours',st(A.filter(x=>x.u===23||x.u===0)),'| rest',st(A.filter(x=>!(x.u===23||x.u===0))));
A=s('2026-12-11T12:00Z');console.log('flow3 <0',st(A.filter(x=>x.imb!=null&&x.imb<0)),'| ≥0',st(A.filter(x=>x.imb!=null&&x.imb>=0)),'| none',st(A.filter(x=>x.imb==null)));
console.log('dip −10¢ all',st(B.filter(x=>x.dip).map(x=>x.dip)),'| forward',st(s('2026-12-17T23:15Z').filter(x=>x.dip).map(x=>x.dip)));
