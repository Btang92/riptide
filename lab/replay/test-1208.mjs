// Dec 8 morning. Live = 2026-11-18a (4:00 lock, 75–90 rule m=3 + 91–93 favourite add-on, all hours).
// Server's Kalshi history unavailable (Spreadsheets error) → rounds rebuilt from Kalshi's public API (lab/kxrebuild/), last 35 days,
// checkpoint asks = last 1-minute quote (not the server's snapshot), so absolute ¢/ct differs a little from earlier runs.
// (A) KALSHI ACTIVITY at the lock: contracts traded 0:00–4:00 in this round ÷ median of the previous 96 rounds (crowd attention),
//     and the 3:00–4:00 share of it (late rush). New: the server's history never had per-minute Kalshi volume.
// (B) KALSHI QUOTE PATH into the lock: our side's ask change 2:00→4:00 and 3:00→4:00 (crowd moving toward/away from us),
//     and our side's best ask seen 0:00–4:00 minus the 4:00 ask (had our side already been priced higher and faded?).
// All: skip / 2× by tercile with cuts from the older 75% of bets, scored on the newest 25%, paired vs 18a; random-third null.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const KM=JSON.parse(fs.readFileSync('lab/data/kxmin.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d);
const ms=d=>{const n=d.length,m=d.reduce((s,v)=>s+v,0)/n;return{m,se:Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n),n};};
const side=(a,c)=>c?a.ya:a.na,n=R.length,cut=Math.floor(n*.75);
function rule(pu,a,m=3){if(pu==null||a.ya==null||a.na==null)return null;const c=pu>=.5?1:0,ask=side(a,c);if(ask<75||ask>90)return null;
 const e=Math.max(pu,1-pu)*100-ask-feeP(ask);if(e<m)return null;return{c,ask,part:'band'};}
function fav9193(o,a,pu){if(a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<91||ask>93)return null;if(pu!=null&&(pu>=.5?1:0)!==c)return null;return{c,ask,part:'add'};}
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,part:b.part,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const E18=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;return mk(o,rule(a.pu,a)||fav9193(o,a,a.pu));});
const st=A=>J(stat(A.filter(Boolean)));
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,16)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; test from ${new Date(R[cut].t).toISOString().slice(0,16)}`);
console.log(`18a all ${st(E18)} | older ${st(E18.slice(0,cut))} | newest 25% ${st(E18.slice(cut))} (band ${st(E18.slice(cut).filter(e=>e&&e.part==='band'))}, add ${st(E18.slice(cut).filter(e=>e&&e.part==='add'))})`);
// features
const vol04=o=>{const c=KM[o.t];if(!c)return null;let v=0;for(const x of c)if(x[0]<=240)v+=x[3];return v;};
const V=R.map(vol04);
const med=a=>{const s=a.filter(x=>x!=null).sort((x,y)=>x-y);return s.length?s[Math.floor(s.length/2)]:null;};
const relV=R.map((o,i)=>{if(V[i]==null||i<48)return null;const m=med(V.slice(Math.max(0,i-96),i));return m?V[i]/m:null;});
const late=R.map(o=>{const c=KM[o.t];if(!c)return null;let a=0,b=0;for(const x of c){if(x[0]<=240)a+=x[3];if(x[0]>180&&x[0]<=240)b+=x[3];}return a?b/a:null;});
const askAt=(o,s,c)=>{const a=o.at[s];return a?side(a,c):null;};
const d24=R.map((o,i)=>{const e=E18[i];if(!e)return null;const p=askAt(o,120,e.c);return p==null?null:e.ask-p;});
const d34=R.map((o,i)=>{const e=E18[i];if(!e)return null;const p=askAt(o,180,e.c);return p==null?null:e.ask-p;});
const peak=R.map((o,i)=>{const e=E18[i];if(!e)return null;const c=KM[o.t];if(!c)return null;let hi=-1;for(const x of c)if(x[0]<240&&x[1]!=null&&x[2]!=null){const a=e.c?x[2]:100-x[1];if(a<99)hi=Math.max(hi,a);}return hi<0?null:hi-e.ask;});
const FE={relVol:relV,lateShare:late,ask2to4:d24,ask3to4:d34,peakMinusAsk:peak};
const pd=(F)=>{const X=[];for(let i=cut;i<n;i++)X.push(F(i));return ms(X);};
const base=i=>E18[i]?E18[i].pnl:0;
// random-third null
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;const nulS=[],nul2=[];
for(let k=0;k<2000;k++){const pick=R.map(()=>rnd()<1/3);nulS.push(pd(i=>E18[i]&&pick[i]?-E18[i].pnl:0).m);nul2.push(pd(i=>E18[i]&&pick[i]?E18[i].pnl:0).m);}
const q95=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length*.95)];
console.log(`random-third null (paired ¢/round over test rounds): skip 95th ${f(q95(nulS))}, 2× 95th ${f(q95(nul2))}`);
const res=[];
for(const[k,F]of Object.entries(FE)){const tr=[];for(let i=0;i<cut;i++)if(E18[i]&&F[i]!=null)tr.push(F[i]);tr.sort((x,y)=>x-y);const lo=tr[Math.floor(tr.length/3)],hi=tr[Math.floor(tr.length*2/3)];
 const g=i=>F[i]==null?1:F[i]<lo?0:F[i]>hi?2:1;const T=[0,1,2].map(t=>[]),Ttr=[0,1,2].map(t=>[]);
 for(let i=0;i<n;i++)if(E18[i]&&F[i]!=null)(i>=cut?T:Ttr)[g(i)].push(E18[i]);
 console.log(`\n${k}: cuts ${lo?.toFixed?.(3)} / ${hi?.toFixed?.(3)} (coverage test ${T.flat().length}/${E18.slice(cut).filter(Boolean).length})`);
 console.log(`   older  low ${st(Ttr[0])}  mid ${st(Ttr[1])}  high ${st(Ttr[2])}`);
 console.log(`   newest low ${st(T[0])}  mid ${st(T[1])}  high ${st(T[2])}`);
 for(const t of[0,2]){const nm=t?'high':'low';
  const sk=pd(i=>E18[i]&&F[i]!=null&&g(i)===t?-E18[i].pnl:0),db=pd(i=>E18[i]&&F[i]!=null&&g(i)===t?E18[i].pnl:0);
  res.push({k,nm,sk,db});console.log(`   skip ${nm}: paired ${f(sk.m)}±${sk.se.toFixed(3)} ¢/round | 2× ${nm}: ${f(db.m)}±${db.se.toFixed(3)}`);}}
const best=res.flatMap(r=>[{...r.sk,n:`skip ${r.nm} ${r.k}`},{...r.db,n:`2x ${r.nm} ${r.k}`}]).sort((a,b)=>b.m-a.m)[0];
console.log(`\nbest: ${best.n} ${f(best.m)}±${best.se.toFixed(3)} (${(best.m/best.se).toFixed(1)} SE)`);

// Expanding walk-forward Q2–Q4: tercile cuts from all bets before each quarter, scored on that quarter; pooled paired ¢/round.
console.log("\nExpanding WF Q2–Q4 (pooled):");const Qb=q=>[Math.floor(n*q/4),Math.floor(n*(q+1)/4)];
const wf=[];for(const[k,F]of Object.entries(FE))for(const t of[0,2])for(const mode of["skip","2x"]){const X=[];let nb=0,nch=0;
 for(let q=1;q<4;q++){const[a,b]=Qb(q);const tr=[];for(let i=0;i<a;i++)if(E18[i]&&F[i]!=null)tr.push(F[i]);tr.sort((x,y)=>x-y);const lo=tr[Math.floor(tr.length/3)],hi=tr[Math.floor(tr.length*2/3)];
  for(let i=a;i<b;i++){let d=0;if(E18[i]){nb++;if(F[i]!=null&&(t===0?F[i]<lo:F[i]>hi)){nch++;d=mode==="skip"?-E18[i].pnl:E18[i].pnl;}}X.push(d);}}
 const r=ms(X);wf.push({k,t,mode,r,nb,nch});}
wf.sort((a,b)=>b.r.m-a.r.m);for(const w of wf)console.log(`   ${w.mode} ${w.t?"high":"low"} ${w.k}: ${f(w.r.m)}±${w.r.se.toFixed(3)} (${(w.r.m/w.r.se).toFixed(1)} SE; ${w.nb} 18a bets, ${w.nch} changed)`);
let s2=11;const r2=()=>(s2=(s2*16807)%2147483647)/2147483647;const nw=[];const[a1]=Qb(1);for(let k=0;k<2000;k++){const X=[];for(let i=a1;i<n;i++)X.push(E18[i]&&r2()<1/3?E18[i].pnl:0);nw.push(ms(X).m);}
console.log("   random-third 2× null over Q2–Q4: 95th "+f(q95(nw))+"; 18a Q2–Q4 "+st(E18.slice(a1)));

