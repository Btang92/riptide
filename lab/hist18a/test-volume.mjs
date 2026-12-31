// Dec 31 evening. PRE-REGISTERED (written and committed before any result was read).
// KALSHI VOLUME LEVEL under 18a (NEXT RUN item 3, Dec 31 morning: "in spring span A the read's edge had no gradient
// (low-volume market?). Test whether Kalshi volume level separates A-like periods, pre-registered, outcome-blind cut").
// Volume per round = contracts traded 0:00–4:00 (sum of Kalshi /historical/ 1-min candle volume up to the 4:00 candle).
// Spans, all from Kalshi /historical/ (4:00 candle-close asks, Coinbase read, 32-gap offset, σ of last 60 one-minute moves, 660 s left):
//   A = Mar 1–Jun 8, B = Jun 9–Sep 19, C = Sep 20–Nov 24 (the archive cutoff moved to Nov 25, so C now has volume too).
// Candidates (the 91–93¢ agreeing-favourite add-on is kept unchanged unless the candidate skips the round):
//   R50  = skip the round when its volume < 0.5 × median volume of the previous 2,880 rounds (30 days; 1,000+ needed).
//   P80  = skip every bet while the trailing 7-day median round volume < 0.8 × trailing 60-day median (a quiet PERIOD).
//   P100 = same with 1.0 (period quieter than its own 60-day norm).
//   RT   = skip LIVE bets in the bottom tercile of the round ratio (vol / 30-day median); tercile cut from the ratio among
//          all LIVE bets pooled (outcome-blind).
// Hold to settlement; fee 0.07·P·(1−P) per contract.
// PASS (set now), paired ¢ per round vs LIVE: Δ ≥ 0 in each of A, B, C; pooled Δ mean − 2 SE > 0 (four candidates);
// both pooled halves Δ ≥ 0; 150+ bets kept; 30+ bets removed.
// Diagnostics (no decision): median round volume by month; LIVE ¢/ct by round-ratio tercile and by period ratio per span;
// band edge-gradient (e 0–3 / 3–8 / 8+) in quiet vs normal periods.
// Usage: node lab/hist18a/test-volume.mjs   (needs lab/data/h1..h6.json from dlp.mjs, candles-hist.json, candles.json)
import fs from 'fs';import {pUp} from '../replay/lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4,feeP=a=>0.07*a*(100-a)/100,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const med=a=>{const s=[...a].sort((p,q)=>p-q),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const H={mk:{},cd:{}};for(const n of['h1','h2','h3','h4','h5','h6']){const p=`lab/data/${n}.json`;if(!fs.existsSync(p)){console.log('missing',p);continue;}const x=J(p);Object.assign(H.mk,x.mk);Object.assign(H.cd,x.cd);}
const C=Object.assign({},J('lab/data/candles-hist.json'),J('lab/data/candles.json'));
const LIVE=(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100,e=p-k-feeP(k);if(k>=75&&k<=90&&e>=3)return{c,k,e,band:1};const v=ya>=na?1:0,g=v?ya:na;return g>=91&&g<=93&&v===c?{c:v,k:g,e:p-g-feeP(g),band:0}:null;};
const RULE0=(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100,e=p-k-feeP(k);return k>=75&&k<=90&&e>=0?{c,k,e}:null;};
const sigOf=(t,s)=>{const prev=[];for(let i=60;i>=0;i--){const x=C[t+s*1e3-M-i*M];if(x)prev.push(x[4]);}if(prev.length<40)return null;let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return Math.sqrt(v/(prev.length-1)/60);};
const L=[];for(const t of Object.keys(H.mk).map(Number).sort((a,b)=>a-b)){const m=H.mk[t];if(!m||m.r==null||!m.k)continue;const cd=H.cd[t]||[];const q=cd.find(x=>x[0]===240);
  const v=cd.filter(x=>x[0]<=240&&x[3]!=null);const vol=v.length?v.reduce((s,x)=>s+x[3],0):null;
  const ok=q&&q[1]!=null&&q[2]!=null;const ya=ok?q[2]*100:null,na=ok?100-q[1]*100:null;L.push({t,k:m.k,up:m.r,vol,ya,na,ok:ok&&ya>0&&na>0&&ya<100&&na<100});}
// volume context (uses only earlier rounds)
const vt=L.filter(o=>o.vol!=null);
for(let i=0,j=0;i<L.length;i++){const o=L[i];const prev=[];for(let a=i-1;a>=0&&prev.length<2880;a--){if(o.t-L[a].t>2880*9e5*1.5)break;if(L[a].vol!=null)prev.push(L[a].vol);}
  o.rr=o.vol!=null&&prev.length>=1000?o.vol/med(prev):null;
  const p7=prev.slice(0,672),p60=[];for(let a=i-1;a>=0&&p60.length<5760;a--){if(o.t-L[a].t>5760*9e5*1.5)break;if(L[a].vol!=null)p60.push(L[a].vol);}
  o.pr=p7.length>=400&&p60.length>=2000?med(p7)/med(p60):null;}
const typ=t=>{const x=C[t];return x?(x[1]+x[2]+x[3]+x[4])/4:null;};const samp=new Map();for(const o of L){const v=typ(o.t-M);if(v!=null&&Math.abs(v-o.k)<150)samp.set(o.t,v-o.k);}
const allT=[...samp.keys()].sort((a,b)=>a-b);const off=t=>{const out=[];let lo=0,hi=allT.length;while(lo<hi){const m=(lo+hi)>>1;if(allT[m]<t)lo=m+1;else hi=m;}for(let i=lo-1;i>=0&&out.length<32;i--){if(t-allT[i]>32*9e5*3)break;out.push(samp.get(allT[i]));}return out.length>=8?med(out):0;};
const SPAN=t=>t<Date.parse('2026-06-09')?'A':t<Date.parse('2026-09-20')?'B':'C';
const R=[];for(const o of L){if(!o.ok)continue;const cm=C[o.t+240e3-M],sg=sigOf(o.t,240);if(!cm||!sg)continue;o.pu=pUp(cm[4]-off(o.t),o.k,660,sg);o.span=SPAN(o.t);
  const z=LIVE(o.pu,o.ya,o.na);o.L=z?{...z,won:z.c===o.up,pnl:(z.c===o.up?100-z.k:-z.k)-feeP(z.k)}:null;const z0=RULE0(o.pu,o.ya,o.na);o.Z=z0?{...z0,won:z0.c===o.up,pnl:(z0.c===o.up?100-z0.k:-z0.k)-feeP(z0.k)}:null;R.push(o);}
// tests need rr and pr defined; rounds without them keep LIVE (counted, never skipped)
const rv=R.filter(o=>o.L&&o.rr!=null).map(o=>o.rr).sort((a,b)=>a-b),T1=rv[Math.floor(rv.length/3)],T2=rv[Math.floor(rv.length*2/3)];
for(const o of R){o.R50=o.rr!=null&&o.rr<0.5?null:o.L;o.P80=o.pr!=null&&o.pr<0.8?null:o.L;o.P100=o.pr!=null&&o.pr<1.0?null:o.L;o.RT=o.L&&o.rr!=null&&o.rr<T1?null:o.L;}
const st=a=>{const b=a.filter(Boolean),N=b.length;if(!N)return"0 bets";const m=b.reduce((s,x)=>s+x.pnl,0)/N,se=Math.sqrt(b.reduce((s,x)=>s+(x.pnl-m)**2,0)/Math.max(1,N-1)/N);return`${N} bets ${Math.round(b.filter(x=>x.won).length/N*100)}% @${(b.reduce((s,x)=>s+x.k,0)/N).toFixed(1)}¢ ${f(m)}±${se.toFixed(1)}¢/ct`;};
const dlt=(rs,n)=>{const d=rs.map(r=>(r[n]?.pnl||0)-(r.L?.pnl||0)),N=d.length,m=d.reduce((x,y)=>x+y,0)/N,se=Math.sqrt(d.reduce((x,y)=>x+(y-m)**2,0)/(N-1)/N);return{m,se};};
const sp=s=>R.filter(r=>r.span===s),h=R.length>>1,parts={A:sp('A'),B:sp('B'),C:sp('C'),pooled:R,half1:R.slice(0,h),half2:R.slice(h)};
console.log(`rounds with read ${R.length} (A ${parts.A.length}, B ${parts.B.length}, C ${parts.C.length}); ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R.at(-1).t).toISOString().slice(0,10)}; with rr ${R.filter(o=>o.rr!=null).length}, with pr ${R.filter(o=>o.pr!=null).length}; RT cut ${T1?.toFixed(3)}`);
for(const s of['A','B','C'])console.log(`LIVE ${s}: ${st(parts[s].map(r=>r.L))}`);console.log(`LIVE pooled: ${st(R.map(r=>r.L))}`);
for(const g of['R50','P80','P100','RT']){const D={};const rem=R.filter(r=>r.L&&!r[g]),kept=R.filter(r=>r[g]).length;let line=g.padEnd(5)+st(R.map(r=>r[g])).padEnd(36)+` removed ${st(rem.map(r=>r.L))} |`;
  for(const p in parts){D[p]=dlt(parts[p],g);line+=` ${p} ${f(D[p].m,3)}±${D[p].se.toFixed(3)}`;}
  const ok=D.A.m>=0&&D.B.m>=0&&D.C.m>=0&&D.pooled.m-2*D.pooled.se>0&&D.half1.m>=0&&D.half2.m>=0&&kept>=150&&rem.length>=30;console.log(line+(ok?'  → PASS':'  → FAIL'));}
console.log('Diagnostics (do not act):');
const mo={};for(const o of L){if(o.vol==null)continue;const k=new Date(o.t).toISOString().slice(0,7);(mo[k]=mo[k]||[]).push(o.vol);}
console.log('  median contracts 0:00–4:00 by month: '+Object.entries(mo).map(([k,v])=>`${k} ${Math.round(med(v))}`).join(', '));
for(const s of['A','B','C']){const b=sp(s).filter(r=>r.L&&r.rr!=null);console.log(`  ${s} LIVE by round ratio: low(<${T1.toFixed(2)}) ${st(b.filter(r=>r.rr<T1).map(r=>r.L))} | mid ${st(b.filter(r=>r.rr>=T1&&r.rr<T2).map(r=>r.L))} | high ${st(b.filter(r=>r.rr>=T2).map(r=>r.L))}`);
  const c=sp(s).filter(r=>r.L&&r.pr!=null);console.log(`  ${s} LIVE by period ratio: <0.8 ${st(c.filter(r=>r.pr<.8).map(r=>r.L))} | 0.8–1 ${st(c.filter(r=>r.pr>=.8&&r.pr<1).map(r=>r.L))} | 1–1.25 ${st(c.filter(r=>r.pr>=1&&r.pr<1.25).map(r=>r.L))} | ≥1.25 ${st(c.filter(r=>r.pr>=1.25).map(r=>r.L))}`);}
for(const [lab,fn] of [['quiet period (pr<1)',r=>r.pr!=null&&r.pr<1],['busy period (pr≥1)',r=>r.pr!=null&&r.pr>=1]]){const b=R.filter(r=>r.Z&&fn(r));
  console.log(`  ${lab} band edge: e 0–3 ${st(b.filter(r=>r.Z.e<3).map(r=>r.Z))} | 3–8 ${st(b.filter(r=>r.Z.e>=3&&r.Z.e<8).map(r=>r.Z))} | 8+ ${st(b.filter(r=>r.Z.e>=8).map(r=>r.Z))}`);}
