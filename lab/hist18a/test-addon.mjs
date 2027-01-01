// Jan 1 2027 evening. PRE-REGISTERED (written and committed before any result was read; downloads still running).
// UPPER-BAND ADD-ON under 18a at the 4:00 lock, on ONE Kalshi /historical/ timeline Mar 1 – Nov 26 2026
// (span A Mar 1–Jun 8, B Jun 9–Sep 19, C Sep 20–Nov 26; Kalshi's own 1-min YES bid/ask candle closes, Coinbase 1-min read).
// LIVE 18a: side = read's side; bet if its ask is 75–90¢ and read − ask − fee ≥ 3; else bet the Kalshi favourite at 91–93¢
// when the read agrees with it. Hold to settlement. Fee 0.07·P·(1−P). Read = same code as test-second-c.mjs.
// Variants (only the add-on changes):
//   W94  agreeing-favourite add-on widened to 91–94¢
//   W95  agreeing-favourite add-on widened to 91–95¢
//   N92  add-on narrowed to 91–92¢
//   E93  91–93¢ add-on needs the full edge test (read − ask − fee ≥ 3) instead of mere agreement
//   E95  one edge-gated band 75–95¢ (read − ask − fee ≥ 3), no agreement-only add-on
// PASS (set now; 5 variants so the bar is 2 SE): pooled Δ ¢/round vs LIVE mean − 2·SE > 0, newest 25% Δ ≥ 0,
// both halves Δ ≥ 0, every span's Δ ≥ −1 SE, and 150+ changed bets (added + removed). If several pass, propose the largest Δ.
// Diagnostics only (do not act): X0 = no add-on at all; agreeing 4:00 favourites by ask cent 91…96 per span (won%, ¢/ct);
// the 75–90 edge-band bets per span.
// Usage: node lab/hist18a/test-addon.mjs   (needs lab/data/h1..h6.json from dlp.mjs Mar 1–Nov 26 endSec 300, lab/data/candles-hist.json Feb 27–Nov 28)
import fs from 'fs';import {pUp} from '../replay/lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4,feeP=a=>0.07*a*(100-a)/100,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const med=a=>{const s=[...a].sort((p,q)=>p-q),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const H={mk:{},cd:{}};for(const n of['h1','h2','h3','h4','h5','h6']){const x=J(`lab/data/${n}.json`);Object.assign(H.mk,x.mk);Object.assign(H.cd,x.cd);}
const C=J('lab/data/candles-hist.json');
const typ=t=>{const x=C[t];return x?(x[1]+x[2]+x[3]+x[4])/4:null;};
const quote=(cd,s)=>{const q=cd.find(x=>x[0]===s);if(!q||q[1]==null||q[2]==null)return null;const ya=q[2]*100,na=100-q[1]*100;return(ya<=0||na<=0||ya>=100||na>=100)?null:{ya,na};};
const R=[];for(const t of Object.keys(H.mk).map(Number).sort((a,b)=>a-b)){const m=H.mk[t];if(!m||m.r==null||!m.k)continue;const cd=H.cd[t]||[];
  if(!quote(cd,240))continue;R.push({t,k:m.k,up:m.r,cd});}
const samp=new Map();for(const o of R){const v=typ(o.t-M);if(v!=null&&Math.abs(v-o.k)<150)samp.set(o.t,v-o.k);}const allT=[...samp.keys()].sort((a,b)=>a-b);
const off=t=>{const out=[];let lo=0,hi=allT.length;while(lo<hi){const m=(lo+hi)>>1;if(allT[m]<t)lo=m+1;else hi=m;}for(let i=lo-1;i>=0&&out.length<32;i--){if(t-allT[i]>32*9e5*3)break;out.push(samp.get(allT[i]));}return out.length>=8?med(out):0;};
const sig=(t,s)=>{const prev=[];for(let i=60;i>=0;i--){const x=C[t+s*1e3-M-i*M];if(x)prev.push(x[4]);}if(prev.length<40)return null;let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return Math.sqrt(v/(prev.length-1)/60);};
// rule factory: band [lo,hi] edge-gated; add-on [alo,ahi] agreement-only (ahi<alo = none); edgeAdd = add-on needs edge too
const rule=(hi,alo,ahi,edgeAdd=false)=>(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=hi&&p-k-feeP(k)>=3)return{c,k,a:0};
  const v=ya>=na?1:0,g=v?ya:na;if(g>=alo&&g<=ahi&&v===c&&(!edgeAdd||p-g-feeP(g)>=3))return{c:v,k:g,a:1};return null;};
const V={LIVE:rule(90,91,93),W94:rule(90,91,94),W95:rule(90,91,95),N92:rule(90,91,92),E93:rule(90,91,93,true),E95:rule(95,99,0),X0:rule(90,99,0)};
const rows=[];for(const o of R){const q=quote(o.cd,240),cm=C[o.t+240e3-M],sg=sig(o.t,240);if(!q||!cm||!sg)continue;const pu=pUp(cm[4]-off(o.t),o.k,660,sg);
  const r={t:o.t,sp:o.t<Date.parse('2026-06-09')?'A':o.t<Date.parse('2026-09-20')?'B':'C',pu,q,up:o.up};
  for(const n in V){const z=V[n](pu,q.ya,q.na);r[n]=z?{won:z.c===o.up,k:z.k,a:z.a,pnl:(z.c===o.up?100-z.k:-z.k)-feeP(z.k)}:null;}rows.push(r);}
const st=a=>{const b=a.filter(Boolean),N=b.length;if(!N)return"0 bets";const m=b.reduce((s,x)=>s+x.pnl,0)/N,se=Math.sqrt(b.reduce((s,x)=>s+(x.pnl-m)**2,0)/Math.max(1,N-1)/N);return`${N} bets ${Math.round(b.filter(x=>x.won).length/N*100)}% @${(b.reduce((s,x)=>s+x.k,0)/N).toFixed(1)}¢ ${f(m)}±${se.toFixed(1)}¢/ct`;};
const dlt=(rs,n)=>{const d=rs.map(r=>(r[n]?.pnl||0)-(r.LIVE?.pnl||0)),N=d.length,m=d.reduce((x,y)=>x+y,0)/N,se=Math.sqrt(d.reduce((x,y)=>x+(y-m)**2,0)/(N-1)/N);return{m,se,N};};
const q4=Math.floor(rows.length*.75),h=rows.length>>1,parts={all:rows,newest25:rows.slice(q4),half1:rows.slice(0,h),half2:rows.slice(h),A:rows.filter(r=>r.sp==='A'),B:rows.filter(r=>r.sp==='B'),C:rows.filter(r=>r.sp==='C')};
console.log(`rounds ${rows.length} ${new Date(rows[0].t).toISOString().slice(0,10)} → ${new Date(rows.at(-1).t).toISOString().slice(0,10)} (A ${parts.A.length}, B ${parts.B.length}, C ${parts.C.length})`);
console.log("LIVE".padEnd(6)+st(rows.map(r=>r.LIVE))+` | A ${st(parts.A.map(r=>r.LIVE))} | B ${st(parts.B.map(r=>r.LIVE))} | C ${st(parts.C.map(r=>r.LIVE))}`);
let best=null;
for(const n of['W94','W95','N92','E93','E95','X0']){const D={};for(const p in parts)D[p]=dlt(parts[p],n);
  const ch=rows.filter(r=>JSON.stringify(r[n])!==JSON.stringify(r.LIVE)).length;
  const pass=n!=='X0'&&D.all.m-2*D.all.se>0&&D.newest25.m>=0&&D.half1.m>=0&&D.half2.m>=0&&['A','B','C'].every(s=>D[s].m>=-D[s].se)&&ch>=150;
  if(pass&&(!best||D.all.m>best.m))best={n,m:D.all.m};
  console.log(`${n.padEnd(6)}${st(rows.map(r=>r[n])).padEnd(34)} changed ${ch}  `+Object.entries(D).map(([p,d])=>`${p} ${f(d.m,3)}±${d.se.toFixed(3)}`).join(' ')+(n==='X0'?'  (diagnostic)':pass?'  → PASS':'  → FAIL'));
  const add=rows.filter(r=>r[n]&&JSON.stringify(r[n])!==JSON.stringify(r.LIVE)).map(r=>r[n]),rem=rows.filter(r=>r.LIVE&&JSON.stringify(r[n])!==JSON.stringify(r.LIVE)).map(r=>r.LIVE);
  console.log(`       new bets ${st(add)} | LIVE bets dropped/replaced ${st(rem)}`);}
console.log(best?`PROPOSE ${best.n}`:'no proposal');
console.log('Diagnostics (do not act): agreeing 4:00 favourites by ask cent');
for(let c=91;c<=96;c++){const sel=s=>rows.filter(r=>(!s||r.sp===s)).map(r=>{const v=r.q.ya>=r.q.na?1:0,g=v?r.q.ya:r.q.na,cc=r.pu>=.5?1:0;if(Math.round(g)!==c||v!==cc)return null;return{won:v===r.up,k:g,pnl:(v===r.up?100-g:-g)-feeP(g)};});
  console.log(`  ${c}¢ all ${st(sel())} | A ${st(sel('A'))} | B ${st(sel('B'))} | C ${st(sel('C'))}`);}
for(const s of['A','B','C'])console.log(`  span ${s} 75–90 band bets ${st(parts[s].map(r=>r.LIVE&&!r.LIVE.a?r.LIVE:null))} | 91–93 add-on ${st(parts[s].map(r=>r.LIVE&&r.LIVE.a?r.LIVE:null))}`);
