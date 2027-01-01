// Jan 1 2027 morning. PRE-REGISTERED (written and committed before any result was read; downloads still running).
// SECOND-CHANCE 5:00 (S5) under 18a on Kalshi /historical/ span C = Sep 20 – Nov 26 2026 (archive cutoff moved to Nov 27).
// Identical rule and read to test-second.mjs (spans B Jun 9–Sep 19: Δ +0.082±0.067; A Mar 1–Jun 8: Δ +0.088±0.049, both PASS):
// if the LIVE 18a decision at the 4:00 candle close makes no bet, run the same LIVE rule at the 5:00 close (600 s left) and bet
// if it clears. Hold to settlement. Fee 0.07·P·(1−P). Read = Coinbase 1-min close minus 32-gap median offset, σ of last 60 moves.
// Caveat written now: this period overlaps the REBUILT Oct 20–Dec 28 rounds where the add-on was flat (−0.4±1.5, 537 bets);
// here prices are Kalshi's own 1-min candles, not rebuilt snapshots, so it is a cleaner but not untouched look.
// PASS for span C (same bar as A and B): Δ mean − 1 SE > 0, newest 25% Δ ≥ 0, both halves Δ ≥ 0, 150+ add-on bets.
// PROPOSE (set now) only if C passes AND pooled A+B+C (round-weighted, A n=9,350 Δ +0.088±0.049, B n=9,700 Δ +0.082±0.067)
// has Δ − 2 SE > 0. Otherwise record as a lead / close it.
// Diagnostics only (no decision): S6 = S5 else 6:00 retry; S5 add-on bets by ask band 75–85 / 86–90 / 91–93; by month.
// Usage: node lab/hist18a/test-second-c.mjs   (needs lab/data/c1..c3.json from dlp.mjs endSec 420, lab/data/candles-hist.json Sep 18–Nov 28)
import fs from 'fs';import {pUp} from '../replay/lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4,feeP=a=>0.07*a*(100-a)/100,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const med=a=>{const s=[...a].sort((p,q)=>p-q),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const H={mk:{},cd:{}};for(const n of['c1','c2','c3']){const x=J(`lab/data/${n}.json`);Object.assign(H.mk,x.mk);Object.assign(H.cd,x.cd);}
const C=J('lab/data/candles-hist.json');
const typ=t=>{const x=C[t];return x?(x[1]+x[2]+x[3]+x[4])/4:null;};
const quote=(cd,s)=>{const q=cd.find(x=>x[0]===s);if(!q||q[1]==null||q[2]==null)return null;const ya=q[2]*100,na=100-q[1]*100;return(ya<=0||na<=0||ya>=100||na>=100)?null:{ya,na};};
const R=[];for(const t of Object.keys(H.mk).map(Number).sort((a,b)=>a-b)){const m=H.mk[t];if(!m||m.r==null||!m.k)continue;const cd=H.cd[t]||[];
  if(!quote(cd,240))continue;R.push({t,k:m.k,up:m.r,cd});}
const samp=new Map();for(const o of R){const v=typ(o.t-M);if(v!=null&&Math.abs(v-o.k)<150)samp.set(o.t,v-o.k);}const allT=[...samp.keys()].sort((a,b)=>a-b);
const off=t=>{const out=[];let lo=0,hi=allT.length;while(lo<hi){const m=(lo+hi)>>1;if(allT[m]<t)lo=m+1;else hi=m;}for(let i=lo-1;i>=0&&out.length<32;i--){if(t-allT[i]>32*9e5*3)break;out.push(samp.get(allT[i]));}return out.length>=8?med(out):0;};
const sig=(t,s)=>{const prev=[];for(let i=60;i>=0;i--){const x=C[t+s*1e3-M-i*M];if(x)prev.push(x[4]);}if(prev.length<40)return null;let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return Math.sqrt(v/(prev.length-1)/60);};
const LIVE=(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=ya>=na?1:0,g=v?ya:na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
const bet=(o,s)=>{const q=quote(o.cd,s),cm=C[o.t+s*1e3-M],sg=sig(o.t,s);if(!q||!cm||!sg)return null;const z=LIVE(pUp(cm[4]-off(o.t),o.k,900-s,sg),q.ya,q.na);if(!z)return null;
  const won=z.c===o.up;return{won,k:z.k,pnl:(won?100-z.k:-z.k)-feeP(z.k)};};
const rows=R.filter(o=>C[o.t+240e3-M]&&sig(o.t,240)).map(o=>{const L=bet(o,240),A5=L?null:bet(o,300),A6=L||A5?null:bet(o,360);return{t:o.t,L,S5:L||A5,A5,S6:L||A5||A6,A6};});
const st=a=>{const b=a.filter(Boolean),N=b.length;if(!N)return"0 bets";const m=b.reduce((s,x)=>s+x.pnl,0)/N,se=Math.sqrt(b.reduce((s,x)=>s+(x.pnl-m)**2,0)/Math.max(1,N-1)/N);return`${N} bets ${Math.round(b.filter(x=>x.won).length/N*100)}% @${(b.reduce((s,x)=>s+x.k,0)/N).toFixed(1)}¢ ${f(m)}±${se.toFixed(1)}¢/ct`;};
const dlt=(rs,n)=>{const d=rs.map(r=>(r[n]?.pnl||0)-(r.L?.pnl||0)),N=d.length,m=d.reduce((x,y)=>x+y,0)/N,se=Math.sqrt(d.reduce((x,y)=>x+(y-m)**2,0)/(N-1)/N);return{m,se,N};};
const q=Math.floor(rows.length*.75),h=rows.length>>1,parts={all:rows,newest25:rows.slice(q),half1:rows.slice(0,h),half2:rows.slice(h)};
console.log(`archive C rounds ${rows.length} ${new Date(rows[0].t).toISOString().slice(0,10)} → ${new Date(rows.at(-1).t).toISOString().slice(0,10)}`);
console.log("LIVE 4:00".padEnd(16)+st(rows.map(r=>r.L)));
let line="S5 +5:00 retry".padEnd(16)+st(rows.map(r=>r.S5)).padEnd(42);const D={};for(const p in parts){D[p]=dlt(parts[p],"S5");line+=` ${p} Δ ${f(D[p].m,3)}±${D[p].se.toFixed(3)}`;}
const na=rows.filter(r=>r.A5).length,pass=D.all.m-D.all.se>0&&D.newest25.m>=0&&D.half1.m>=0&&D.half2.m>=0&&na>=150;console.log(line+(pass?"  → PASS":"  → FAIL"));
console.log("  5:00 add-on bets alone: "+st(rows.map(r=>r.A5))+"; first half "+st(parts.half1.map(r=>r.A5))+"; second half "+st(parts.half2.map(r=>r.A5)));
const S=[{n:9350,m:.088,se:.049},{n:9700,m:.082,se:.067},{n:D.all.N,m:D.all.m,se:D.all.se}],N=S.reduce((s,x)=>s+x.n,0),pm=S.reduce((s,x)=>s+x.n*x.m,0)/N,pse=Math.sqrt(S.reduce((s,x)=>s+(x.n*x.se)**2,0))/N;
console.log(`POOLED A+B+C Δ ${f(pm,3)}±${pse.toFixed(3)} ¢/round (${(pm/pse).toFixed(1)} SE) → ${pass&&pm-2*pse>0?'PROPOSE':'no proposal'}`);
console.log('Diagnostics (do not act):');
const D6=dlt(rows,"S6");console.log(`  S6 (+6:00 too) ${st(rows.map(r=>r.S6))} Δ ${f(D6.m,3)}±${D6.se.toFixed(3)}; 6:00 add-ons ${st(rows.map(r=>r.A6))}`);
const A=rows.filter(r=>r.A5).map(r=>({...r.A5,t:r.t}));console.log(`  add-on by ask: 75–85 ${st(A.filter(x=>x.k<=85))} | 86–90 ${st(A.filter(x=>x.k>85&&x.k<=90))} | 91–93 ${st(A.filter(x=>x.k>90))}`);
const mo={};for(const x of A){const k=new Date(x.t).toISOString().slice(0,7);(mo[k]=mo[k]||[]).push(x);}console.log('  add-on by month: '+Object.entries(mo).map(([k,v])=>`${k} ${st(v)}`).join(' | '));
