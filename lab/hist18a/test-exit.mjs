// Dec 27 evening. PRE-REGISTERED (written and committed before any result was read).
// Aimed at the autopsy's "turned against by 5:00–10:00" losses. Two exits survived real trades on Dec 16 (test-1216-eve3/5.mjs) but failed a
// minute-close holdout; this is their first test on the UNTOUCHED Kalshi /historical/ archive Jun 9 – Sep 19 2026 (candles to 14:00, dl.mjs endSec 840).
// Also one which-rounds filter never tried under 18a on this archive: the previous round's result.
// Entry = LIVE 18a at the 4:00 candle close (same code as test-risk.mjs): our ask 75–90¢ and read ≥ ask + fee + 3, else 91–93¢ favourite when the
// read agrees; $75 daily cut omitted (it never fired on this archive, Dec 25). Read = pUp(Coinbase close − 22a offset, strike, secs left, σ last 60 1-min).
// Checks at the 5:00, 6:00, 7:00, 8:00, 9:00, 10:00 candle closes: our bid = yes_bid (UP) or 100 − yes_ask (DOWN), minus SLIP¢; read for our side with
// secs left = 900 − s. Exit sells all at that bid, paying the exit fee 0.07·b·(1−b).
//   E1 "stop entry −20": sell at the first check where our bid ≤ entry − 20.
//   E2 "read < 0.4":     sell at the first check where the read for our side < 0.4.
//   P1 "skip after a lost favourite": no 18a bet when the previous round's 4:00 favourite (ask ≥ 70¢) lost.
// PASS (set now), each rule alone vs LIVE (hold to settlement), paired ¢ per archive round: full-archive Δ mean − 1 SE > 0 at SLIP = 1,
// the newest 25% of rounds Δ ≥ 0, and 150+ affected-or-kept bets in the LIVE set (658 known). Three rules tested, so a pass at < 2 SE is a lead only.
// Usage: node lab/hist18a/test-exit.mjs   (needs lab/data/hist18a.json with candles to 840 s + lab/data/candles-hist.json)
import fs from 'fs';import {pUp} from '../replay/lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4,feeP=a=>0.07*a*(100-a)/100,f=(v,d=1)=>(v>=0?'+':'')+v.toFixed(d);
const med=a=>{const s=[...a].sort((p,q)=>p-q),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const H=J('lab/data/hist18a.json'),C=J('lab/data/candles-hist.json');
const typ=t=>{const x=C[t];return x?(x[1]+x[2]+x[3]+x[4])/4:null;};
const R=[];for(const t of Object.keys(H.mk).map(Number).sort((a,b)=>a-b)){const m=H.mk[t];if(!m||m.r==null||!m.k)continue;const cd=H.cd[t]||[],q=cd.find(x=>x[0]===240);if(!q||q[1]==null||q[2]==null)continue;
  const ya=q[2]*100,na=100-q[1]*100;if(ya<=0||na<=0||ya>=100||na>=100)continue;R.push({t,k:m.k,up:m.r,ya,na,cd});}
const samp=new Map();for(const o of R){const v=typ(o.t-M);if(v!=null&&Math.abs(v-o.k)<150)samp.set(o.t,v-o.k);}const allT=[...samp.keys()].sort((a,b)=>a-b);
const off=t=>{const out=[];let lo=0,hi=allT.length;while(lo<hi){const m=(lo+hi)>>1;if(allT[m]<t)lo=m+1;else hi=m;}for(let i=lo-1;i>=0&&out.length<32;i--){if(t-allT[i]>32*9e5*3)break;out.push(samp.get(allT[i]));}return out.length>=8?med(out):0;};
const sig=(t,s)=>{const prev=[];for(let i=60;i>=0;i--){const x=C[t+s*1e3-M-i*M];if(x)prev.push(x[4]);}if(prev.length<40)return null;let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return Math.sqrt(v/(prev.length-1)/60);};
const LIVE=(pu,ya,na)=>{const c=pu>=.5?1:0,k=c?ya:na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=ya>=na?1:0,g=v?ya:na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
const S=[300,360,420,480,540,600];
const rows=[],FL=new Map();
for(const o of R){const cm=C[o.t+240e3-M],sg=sig(o.t,240);const fav=o.ya>=o.na?1:0,fk=Math.max(o.ya,o.na);FL.set(o.t,fk>=70?fav!==o.up:false);const pfl=FL.get(o.t-9e5);
  if(!cm||!sg)continue;const of=off(o.t),z=LIVE(pUp(cm[4]-of,o.k,660,sg),o.ya,o.na);let b=null;
  if(z){const won=z.c===o.up,pc=(won?100-z.k:-z.k)-feeP(z.k);const T=[];
    for(const s of S){const q=o.cd.find(x=>x[0]===s),cc=C[o.t+s*1e3-M],sgs=sig(o.t,s);if(!q||!cc||!sgs)continue;
      const bid=z.c?(q[1]!=null?q[1]*100:null):(q[2]!=null?100-q[2]*100:null);if(bid==null)continue;const pu=pUp(cc[4]-of,o.k,900-s,sgs);T.push({s,bid,p:z.c?pu:1-pu});}
    b={won,k:z.k,pnl:pc,T};}
  rows.push({t:o.t,b,pfl});}
const exitPnl=(b,fn,slip)=>{for(const x of b.T){if(fn(x,b)){const bd=x.bid-slip;if(bd<1)continue;return{pnl:bd-b.k-feeP(b.k)-feeP(bd),ex:1,won:b.won};}}return{pnl:b.pnl,ex:0,won:b.won};};
const V={'LIVE hold':(r)=>r.b?{pnl:r.b.pnl,won:r.b.won}:null};
for(const slip of[0,1]){V[`E1 stop entry −20 slip${slip}`]=r=>r.b?exitPnl(r.b,(x,b)=>x.bid<=b.k-20,slip):null;V[`E2 read < 0.4 slip${slip}`]=r=>r.b?exitPnl(r.b,x=>x.p<.4,slip):null;}
V['P1 skip after lost favourite']=r=>r.b&&r.pfl!==true?{pnl:r.b.pnl,won:r.b.won}:null;
const st=a=>{const b=a.filter(Boolean),N=b.length;if(!N)return'0 bets';const m=b.reduce((s,x)=>s+x.pnl,0)/N,se=Math.sqrt(b.reduce((s,x)=>s+(x.pnl-m)**2,0)/Math.max(1,N-1)/N);return`${N} bets ${Math.round(b.filter(x=>x.won).length/N*100)}% ${f(m)}±${se.toFixed(1)}¢/ct exits ${b.filter(x=>x.ex).length}`;};
const dlt=(a,b)=>{const d=a.map((x,i)=>(x?.pnl||0)-(b[i]?.pnl||0)),N=d.length,m=d.reduce((x,y)=>x+y,0)/N,se=Math.sqrt(d.reduce((x,y)=>x+(y-m)**2,0)/(N-1)/N);return{m,se};};
const q=Math.floor(rows.length*.75),parts={all:rows,older75:rows.slice(0,q),newest25:rows.slice(q),half1:rows.slice(0,rows.length>>1),half2:rows.slice(rows.length>>1)};
console.log(`archive rounds ${rows.length} ${new Date(rows[0].t).toISOString().slice(0,10)} → ${new Date(rows.at(-1).t).toISOString().slice(0,10)}; rounds with checks: ${rows.filter(r=>r.b&&r.b.T.length).length} of ${rows.filter(r=>r.b).length} bets; newest 25% from ${new Date(parts.newest25[0].t).toISOString().slice(0,10)}`);
const out={};for(const n in V){out[n]={};for(const p in parts)out[n][p]=parts[p].map(V[n]);}
for(const n in V){const L=out['LIVE hold'];let line=n.padEnd(32)+st(out[n].all).padEnd(46);
  if(n!=='LIVE hold'){for(const p of['all','newest25','half1','half2']){const d=dlt(out[n][p],L[p]);line+=` ${p} Δ ${f(d.m,3)}±${d.se.toFixed(3)}`;}
    const da=dlt(out[n].all,L.all),dn=dlt(out[n].newest25,L.newest25);if(!n.includes('slip0'))line+=(da.m-da.se>0&&dn.m>=0)?'  → PASS':'  → FAIL';}
  console.log(line);}
// exit diagnostics: exited bets that would have won
for(const n in V){if(!n.startsWith('E'))continue;const X=out[n].all,L=out['LIVE hold'].all;let ex=0,wonAny=0,s=0;X.forEach((x,i)=>{if(x?.ex){ex++;if(x.won)wonAny++;s+=x.pnl-L[i].pnl;}});console.log(`  ${n}: ${ex} exits, ${wonAny} would have won, ${ex?f(s/ex):'-'}¢ per exit vs holding`);}
