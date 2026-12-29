// Dec 29 eve. PRE-REGISTERED (written and committed before any result was read).
// WHICH ROUNDS TO BET, under live 18a, on the UNTOUCHED /historical/ archive Jun 9 – Sep 19 2026. Same LIVE(), read, offset and σ as test-spread.mjs; hold to settlement; fee 0.07·P·(1−P).
// Open interest (NEXT RUN list, Dec 29 morning: "untested and cheap"):
//   OIH = skip when Kalshi open interest at the 4:00 candle close ÷ median of the same over the previous 96 rounds (≥48 needed) ≥ 2.0  (crowded round)
//   OIL = skip when that ratio ≤ 0.5
//   CHH = skip when churn (contracts traded 0:00–4:00 ÷ OI at 4:00) ÷ its median over the previous 96 rounds ≥ 2.0  (traders in and out = disagreement)
// Kalshi run-up into the lock (Dec 8/9 LEAD #65, never run on the archive; forward check since Dec 8 went against it):
//   RU8  = skip when our side's ask rose > 8¢ from the 2:00 to the 4:00 candle close
//   RL15 = skip when our side's 4:00 ask is > 15¢ above its lowest candle-close ask 1:00–3:00 (archive candles start at 1:00)
// PASS (set now), paired ¢ per archive round vs LIVE: full-archive Δ mean − 1 SE > 0, newest 25% Δ ≥ 0, both halves Δ ≥ 0,
// the filter keeps 150+ bets and removes 30+. Diagnostics only (do not act): LIVE bets by OI-ratio tercile and by ask rise 2:00→4:00.
// Usage: node lab/hist18a/test-oi.mjs   (needs lab/data/hist18a.json with Dec 29 volume + OI columns + lab/data/candles-hist.json)
import fs from 'fs';import {pUp} from '../replay/lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4,feeP=a=>0.07*a*(100-a)/100,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const med=a=>{const s=[...a].sort((p,q)=>p-q),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const H=J('lab/data/hist18a.json'),C=J('lab/data/candles-hist.json');
const typ=t=>{const x=C[t];return x?(x[1]+x[2]+x[3]+x[4])/4:null;};
const quote=(cd,s)=>{const q=cd.find(x=>x[0]===s);if(!q||q[1]==null||q[2]==null)return null;const ya=q[2]*100,na=100-q[1]*100;return(ya<=0||na<=0||ya>=100||na>=100)?null:{ya,na};};
const R=[];for(const t of Object.keys(H.mk).map(Number).sort((a,b)=>a-b)){const m=H.mk[t];if(!m||m.r==null||!m.k)continue;const cd=H.cd[t]||[];
  if(!quote(cd,240))continue;const v=cd.filter(x=>x[0]<=240&&x[3]!=null),q4=cd.find(x=>x[0]===240);
  const vol=v.length?v.reduce((s,x)=>s+x[3],0):null,oi=q4&&q4[4]!=null?q4[4]:null;R.push({t,k:m.k,up:m.r,cd,oi,ch:oi>0&&vol!=null?vol/oi:null});}
const ratio=(i,key)=>{const prev=[];for(let j=i-1;j>=0&&prev.length<96;j--){if(R[i].t-R[j].t>96*9e5*2)break;if(R[j][key]!=null)prev.push(R[j][key]);}return prev.length>=48&&R[i][key]!=null&&med(prev)>0?R[i][key]/med(prev):null;};
for(let i=0;i<R.length;i++){R[i].oir=ratio(i,'oi');R[i].chr=ratio(i,'ch');}
const samp=new Map();for(const o of R){const v=typ(o.t-M);if(v!=null&&Math.abs(v-o.k)<150)samp.set(o.t,v-o.k);}const allT=[...samp.keys()].sort((a,b)=>a-b);
const off=t=>{const out=[];let lo=0,hi=allT.length;while(lo<hi){const m=(lo+hi)>>1;if(allT[m]<t)lo=m+1;else hi=m;}for(let i=lo-1;i>=0&&out.length<32;i--){if(t-allT[i]>32*9e5*3)break;out.push(samp.get(allT[i]));}return out.length>=8?med(out):0;};
const sig=(t,s)=>{const prev=[];for(let i=60;i>=0;i--){const x=C[t+s*1e3-M-i*M];if(x)prev.push(x[4]);}if(prev.length<40)return null;let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return Math.sqrt(v/(prev.length-1)/60);};
const LIVE=(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=ya>=na?1:0,g=v?ya:na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
const side=(q,c)=>q?(c?q.ya:q.na):null;
const bet=o=>{const q=quote(o.cd,240),cm=C[o.t+240e3-M],sg=sig(o.t,240);if(!q||!cm||!sg)return null;const z=LIVE(pUp(cm[4]-off(o.t),o.k,660,sg),q.ya,q.na);if(!z)return null;
  const won=z.c===o.up,a2=side(quote(o.cd,120),z.c),lows=[60,120,180].map(s=>side(quote(o.cd,s),z.c)).filter(x=>x!=null);
  return{won,k:z.k,oir:o.oir,chr:o.chr,rise:a2==null?null:z.k-a2,fromLow:lows.length?z.k-Math.min(...lows):null,pnl:(won?100-z.k:-z.k)-feeP(z.k)};};
const rows=R.filter(o=>C[o.t+240e3-M]&&sig(o.t,240)).map(o=>{const L=bet(o);return{t:o.t,L,
  OIH:L&&L.oir!=null&&L.oir>=2?null:L, OIL:L&&L.oir!=null&&L.oir<=0.5?null:L, CHH:L&&L.chr!=null&&L.chr>=2?null:L,
  RU8:L&&L.rise!=null&&L.rise>8?null:L, RL15:L&&L.fromLow!=null&&L.fromLow>15?null:L};});
const st=a=>{const b=a.filter(Boolean),N=b.length;if(!N)return"0 bets";const m=b.reduce((s,x)=>s+x.pnl,0)/N,se=Math.sqrt(b.reduce((s,x)=>s+(x.pnl-m)**2,0)/Math.max(1,N-1)/N);return`${N} bets ${Math.round(b.filter(x=>x.won).length/N*100)}% @${(b.reduce((s,x)=>s+x.k,0)/N).toFixed(1)}¢ ${f(m)}±${se.toFixed(1)}¢/ct`;};
const dlt=(rs,n)=>{const d=rs.map(r=>(r[n]?.pnl||0)-(r.L?.pnl||0)),N=d.length,m=d.reduce((x,y)=>x+y,0)/N,se=Math.sqrt(d.reduce((x,y)=>x+(y-m)**2,0)/(N-1)/N);return{m,se};};
const q=Math.floor(rows.length*.75),h=rows.length>>1,parts={all:rows,newest25:rows.slice(q),half1:rows.slice(0,h),half2:rows.slice(h)};
const Lb=rows.map(r=>r.L).filter(Boolean);
console.log(`archive rounds ${rows.length} ${new Date(rows[0].t).toISOString().slice(0,10)} → ${new Date(rows.at(-1).t).toISOString().slice(0,10)}; LIVE bets with OI ratio ${Lb.filter(x=>x.oir!=null).length}, churn ratio ${Lb.filter(x=>x.chr!=null).length}, 2:00 ask ${Lb.filter(x=>x.rise!=null).length}`);
console.log("LIVE 4:00".padEnd(12)+st(rows.map(r=>r.L)));
for(const n of ["OIH","OIL","CHH","RU8","RL15"]){const kept=rows.filter(r=>r[n]).length,rem=rows.filter(r=>r.L&&!r[n]);let line=n.padEnd(12)+st(rows.map(r=>r[n])).padEnd(40)+` removed ${st(rem.map(r=>r.L))} |`;const D={};
  for(const p in parts){D[p]=dlt(parts[p],n);line+=` ${p} Δ ${f(D[p].m,3)}±${D[p].se.toFixed(3)}`;}
  line+=(D.all.m-D.all.se>0&&D.newest25.m>=0&&D.half1.m>=0&&D.half2.m>=0&&kept>=150&&rem.length>=30)?"  → PASS":"  → FAIL";console.log(line);}
console.log("Diagnostics (do not act):");
const terc=(key,lab)=>{const vs=Lb.filter(x=>x[key]!=null).map(x=>x[key]).sort((a,b)=>a-b),t1=vs[Math.floor(vs.length/3)],t2=vs[Math.floor(vs.length*2/3)];
  for(const [l,fn] of [[`${lab} <${t1?.toFixed(2)}`,x=>x[key]<t1],[`${lab} mid`,x=>x[key]>=t1&&x[key]<t2],[`${lab} ≥${t2?.toFixed(2)}`,x=>x[key]>=t2]])console.log("  "+l.padEnd(20)+st(Lb.filter(x=>x[key]!=null&&fn(x))));};
terc('oir','OI ratio');terc('chr','churn ratio');
for(const [l,fn] of [["rise ≤0¢",x=>x.rise<=0],["rise 1–8¢",x=>x.rise>0&&x.rise<=8],["rise >8¢",x=>x.rise>8]])console.log("  "+l.padEnd(20)+st(Lb.filter(x=>x.rise!=null&&fn(x))));
