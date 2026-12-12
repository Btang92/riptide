// Dec 12 evening. Live = 2026-12-11b (BTC side = 2026-11-18a: 4:00 lock, 75–90¢ band with read ≥ ask+fee+3, + 91–93¢ read-agreeing
// favourite add-on, all hours). BTC rounds rebuilt from Kalshi's public API (lab/kxrebuild/dlpar2 + tokhist + tofull).
// ETH/XRP rounds: lab/xcoin18/dl.mjs (same as dlpar2 with the series as an argument) + Coinbase ETH-USD / XRP-USD 1-min candles.
// (A) CROSS-COIN KALSHI CONSENSUS under 18a (which rounds get bet; re-test of the Nov 5 lab/xcoin/consensus.mjs idea on the live rule
//     with ~2.5× the data): the ETH (and XRP) 15-min Kalshi market for the SAME 15 minutes, its mid at 4:00 signed toward our BTC side.
//     Idea: a BTC favourite that ETH's market doesn't share is a BTC-only move, which may be more likely to turn (the "turned by 5:00"
//     loss group). Terciles, halves, fixed natural rules (skip when ETH disagrees, 2× when ETH strongly agrees), WF Q2–Q4, random nulls.
// (B) 18a ON ETH (and XRP) ROUNDS (more rounds bet): the same read (pUp on Coinbase spot, σ of last 60 one-minute moves, 660 s left)
//     and the same bet rule on the ETH 15-min market; ¢/ct after fees, halves, quarters. The rule was fit on BTC, so all of it is unseen.
// (C) Forward of open leads: imb3<0 skip (from Dec 11 12:00 UTC), $500 level (from Dec 10 12:00 UTC), small run-up (from Dec 8 12:00 UTC).
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';import {pUp} from './lib.mjs';
const M=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),side=(a,c)=>c?a.ya:a.na,n=R.length;
const ms=d=>{const n=d.length,m=d.reduce((s,v)=>s+v,0)/n;return{m,se:Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n),n};};
const st=A=>J(stat(A.filter(Boolean)));
const Qb=q=>[Math.floor(n*q/4),Math.floor(n*(q+1)/4)],[a1]=Qb(1),q3=Qb(3)[0],half=n>>1;
function betP(a,pu,C){if(!a||a.ya==null||a.na==null)return null;
 {const c=pu>=.5?1:0,ask=side(a,c);if(ask>=C.lo&&ask<=C.hi&&Math.max(pu,1-pu)*100-ask-feeP(ask)>=C.m)return{c,ask,part:'band'};}
 if(C.alo){const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask>=C.alo&&ask<=C.ahi&&(pu>=.5?1:0)===c&&!(ask>=C.lo&&ask<=C.hi))return{c,ask,part:'add'};}
 return null;}
const LIVE={lo:75,hi:90,m:3,alo:91,ahi:93};
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,part:b.part,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const E=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;return mk(o,betP(a,a.pu,LIVE));});
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,16)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}`);
console.log(`18a all ${st(E)} | Q2–Q4 ${st(E.slice(a1))} | newest 25% ${st(E.slice(q3))}`);
for(let q=0;q<4;q++){const[a,b]=Qb(q);console.log(`   Q${q+1} ${new Date(R[a].t).toISOString().slice(5,10)}: ${st(E.slice(a,b))}`);}
// ---------- load other coins ----------
const COINS=[['ETH','eth'],['XRP','xrp']].filter(([,k])=>fs.existsSync(`lab/xcoin18/data/${k}.json`)&&fs.existsSync(`lab/xcoin18/data/${k}-candles.json`));
const X={};
for(const[C,k]of COINS){const raw=JSON.parse(fs.readFileSync(`lab/xcoin18/data/${k}.json`));const cm=JSON.parse(fs.readFileSync(`lab/xcoin18/data/${k}-candles.json`));
 const rounds=new Map();
 for(const r of Object.values(raw)){if(r.yes==null||!r.c||!r.c.length)continue;const c=r.c.map(x=>[x[0]-r.open,x[1]!=null?Math.round(x[1]*100):null,x[2]!=null?Math.round(x[2]*100):null]).sort((a,b)=>a[0]-b[0]);
  const at={};for(const s of[120,180,240]){let q=null;for(const x of c)if(x[0]<=s&&x[1]!=null&&x[2]!=null)q=x;if(!q||s-q[0]>120||q[2]<=0||q[2]>=100||q[1]<=0)continue;at[s]={ya:q[2],na:100-q[1],mid:(q[1]+q[2])/2};}
  rounds.set(r.open*1000,{t:r.open*1000,strike:r.strike,up:r.yes,at});}
 X[C]={rounds,cm};console.log(`${C}: ${rounds.size} rounds, ${Object.keys(cm).length} candles`);}
// ---------- (A) cross-coin consensus under 18a ----------
for(const[C]of COINS){const RX=X[C].rounds;
 const F=[];for(let i=0;i<n;i++){const e=E[i];if(!e)continue;const r=RX.get(R[i].t);const a=r&&r.at[240];if(!a)continue;F[i]={v:e.c?a.mid:100-a.mid};}
 const B=E.map((e,i)=>e&&F[i]?{...e,...F[i],i}:null).filter(Boolean);
 const S2=g=>{const s=stat(g);return`n${s.n} ${s.c}¢±${s.se} win${s.win}% ask${s.ask} (${stat(g.filter(e=>e.i<half)).c}/${stat(g.filter(e=>e.i>=half)).c})`;};
 console.log(`\n(A) ${C} KALSHI MID AT 4:00 signed toward our BTC side — 18a bets with ${C} data: ${B.length} of ${E.filter(Boolean).length}`);
 {const v=B.map(b=>b.v).sort((a,b)=>a-b);const c1=v[Math.floor(v.length/3)],c2=v[Math.floor(v.length*2/3)];
  console.log(`   tercile cuts ${c1}/${c2}: low ${S2(B.filter(b=>b.v<=c1))} | mid ${S2(B.filter(b=>b.v>c1&&b.v<=c2))} | high ${S2(B.filter(b=>b.v>c2))}`);}
 for(const[nm,fn]of[[`${C} disagrees (<50)`,b=>b.v<50],[`${C} weak 50–65`,b=>b.v>=50&&b.v<65],[`${C} 65–80`,b=>b.v>=65&&b.v<80],[`${C} strong ≥80`,b=>b.v>=80]])console.log(`   ${nm.padEnd(22)} ${S2(B.filter(fn))}`);
 const rule=(sel,act)=>(a,b)=>{const Y=[];let ch=0;for(let i=a;i<b;i++){const e=E[i];let d=0;if(e&&F[i]&&sel(i)){d=act==='skip'?-e.pnl:e.pnl;ch++;}Y.push(d);}return{r:ms(Y),ch};};
 console.log('   fixed natural rules (¢/round vs 18a): whole | 1st half | 2nd half | Q2–Q4 | newest 25%');
 for(const[nm,sel,act]of[[`skip ${C}<50`,i=>F[i].v<50,'skip'],[`skip ${C}<60`,i=>F[i].v<60,'skip'],[`2× ${C}≥80`,i=>F[i].v>=80,'2x'],[`2× ${C}≥70`,i=>F[i].v>=70,'2x']]){
  const g=(a,b)=>{const x=rule(sel,act)(a,b);return`${f(x.r.m)}±${x.r.se.toFixed(3)} (${x.ch})`;};console.log(`   ${nm.padEnd(14)} ${g(0,n)} | ${g(0,half)} | ${g(half,n)} | ${g(a1,n)} | ${g(q3,n)}`);}
 {const Y=[];const pk=[];let ch=0;
  for(let q=1;q<4;q++){const[a,b]=Qb(q);const old=B.filter(x=>x.i<a).map(x=>x.v).sort((p,r)=>p-r);const c1=old[Math.floor(old.length/3)],c2=old[Math.floor(old.length*2/3)];
   let best={m:0,act:'none'};for(const[lo,hi]of[[-1e9,c1],[c1,c2],[c2,1e9]])for(const act of['skip','2x']){const sel=i=>F[i].v>lo&&F[i].v<=hi;const m=rule(sel,act)(0,a).r.m;if(m>best.m)best={m,act,sel,lo,hi};}
   pk.push(best.act==='none'?'none':`${best.act}(${best.lo>-1e8?best.lo:'−'}..${best.hi<1e8?best.hi:'+'})`);
   if(best.act!=='none'){const x=rule(best.sel,best.act)(a,b);ch+=x.ch;for(let i=a;i<b;i++){const e=E[i];Y.push(e&&F[i]&&best.sel(i)?(best.act==='skip'?-e.pnl:e.pnl):0);}}else for(let i=a;i<b;i++)Y.push(0);}
  const r=ms(Y);console.log(`   walk-forward Q2–Q4: ${f(r.m)}±${r.se.toFixed(3)} (${(r.m/r.se).toFixed(1)} SE; ${ch} changed; picks ${pk.join(' / ')}); test bets ${E.slice(a1).filter(Boolean).length}`);}
 let s2=17;const r2=()=>(s2=(s2*16807)%2147483647)/2147483647;const q95=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length*.95)];
 {const ns=[],nw=[];for(let z=0;z<2000;z++){const P=[],Q=[];for(let i=a1;i<n;i++){const e=E[i];if(!e||!F[i]){P.push(0);Q.push(0);continue;}const h=r2()<1/3;Q.push(h?-e.pnl:0);P.push(h?e.pnl:0);}ns.push(ms(Q).m);nw.push(ms(P).m);}
  console.log(`   random null Q2–Q4 (a random third of bets): skip 95th ${f(q95(ns))}, 2× 95th ${f(q95(nw))}`);}
 // information check: does the other coin's mid add to BTC's own 4:00 price? log-loss of BTC-mid vs BTC-mid + coin-mid logistic (fit older 75%, score newest 25%)
 {const lg=p=>Math.log(p/(1-p)),cl=p=>Math.min(.99,Math.max(.01,p/100));const rows=[];for(let i=0;i<n;i++){const o=R[i],a=o.at[240];const r=RX.get(o.t);const b=r&&r.at[240];if(!a||!b||a.ya==null||a.na==null)continue;const bm=(a.ya+100-a.na)/2;rows.push({i,x:[lg(cl(bm)),lg(cl(b.mid))],y:o.up});}
  const cut=Math.floor(rows.length*.75);const fit=(rs,k)=>{let w=new Array(k+1).fill(0);for(let it=0;it<300;it++){const g=new Array(k+1).fill(0);for(const r of rs){const z=w[0]+r.x.slice(0,k).reduce((s,v,j)=>s+v*w[j+1],0);const p=1/(1+Math.exp(-z));const e=p-r.y;g[0]+=e;for(let j=0;j<k;j++)g[j+1]+=e*r.x[j];}for(let j=0;j<=k;j++)w[j]-=.5*g[j]/rs.length;}return w;};
  const ll=(w,rs,k)=>rs.reduce((s,r)=>{const z=w[0]+r.x.slice(0,k).reduce((t,v,j)=>t+v*w[j+1],0);const p=Math.min(.999,Math.max(.001,1/(1+Math.exp(-z))));return s-(r.y?Math.log(p):Math.log(1-p));},0)/rs.length;
  const w1=fit(rows.slice(0,cut),1),w2=fit(rows.slice(0,cut),2);console.log(`   info: newest-25% log-loss BTC mid only ${ll(w1,rows.slice(cut),1).toFixed(4)} vs + ${C} mid ${ll(w2,rows.slice(cut),2).toFixed(4)} (weights ${w2.map(v=>v.toFixed(2)).join(', ')}; ${rows.length} rounds)`);}
}
// ---------- (B) 18a on the other coin's rounds ----------
for(const[C]of COINS){const{rounds,cm}=X[C];const T=[...rounds.values()].sort((a,b)=>a.t-b.t);const Eb=[];let noRead=0;
 for(const o of T){const a=o.at[240];if(!a){Eb.push(null);continue;}const L=o.t+180000,c=cm[L];const pr=[];for(let j=60;j>=0;j--){const x=cm[L-j*60000];if(x)pr.push(x[4]);}
  if(!c||pr.length<40){noRead++;Eb.push(null);continue;}let v=0;for(let j=1;j<pr.length;j++){const z=Math.log(pr[j]/pr[j-1]);v+=z*z;}const sg=Math.sqrt(v/(pr.length-1)/60);
  const pu=pUp(c[4],o.strike,660,sg);Eb.push(mk(o,betP(a,pu,LIVE)));}
 const m=T.length,h=m>>1,qq=q=>Eb.slice(Math.floor(m*q/4),Math.floor(m*(q+1)/4));
 console.log(`\n(B) 18a ON ${C} ROUNDS (${m} rounds ${new Date(T[0].t).toISOString().slice(0,10)} → ${new Date(T[m-1].t).toISOString().slice(0,10)}; no read ${noRead}): all ${st(Eb)}`);
 console.log(`   halves ${st(Eb.slice(0,h))} / ${st(Eb.slice(h))}; quarters ${[0,1,2,3].map(q=>stat(qq(q).filter(Boolean)).c).join(' / ')}`);
 console.log(`   parts: band ${st(Eb.filter(e=>e&&e.part==='band'))} | add-on ${st(Eb.filter(e=>e&&e.part==='add'))}`);
 // overlap with BTC bets: same round both bet, same direction?
 const Bm=new Map(E.filter(Boolean).map(e=>[e.t,e]));const both=Eb.filter(e=>e&&Bm.has(e.t));const same=both.filter(e=>Bm.get(e.t).c===e.c);
 console.log(`   overlap with BTC 18a bets: ${both.length} rounds (${same.length} same side); ${C} bets in rounds BTC didn't bet ${st(Eb.filter(e=>e&&!Bm.has(e.t)))}`);
 // combined portfolio per 15-min slot (paired: BTC alone vs BTC + coin) with clustering by slot
 const slot=new Map();for(const e of E)if(e)slot.set(e.t,(slot.get(e.t)||0));for(const e of Eb)if(e)slot.set(e.t,(slot.get(e.t)||0)+e.pnl);const d=[...slot.values()];
 const r=ms(d);console.log(`   added ¢ per slot with any bet: ${f(r.m,2)}±${r.se.toFixed(2)} over ${r.n} slots`);}
// ---------- (C) forward of open leads ----------
const KM=JSON.parse(fs.readFileSync('lab/data/kxmin.json'));
const askMin=(o,c,s1=180)=>{const k=KM[o.t];if(!k)return null;let m=null;for(const x of k){if(x[0]>s1||x[1]==null||x[2]==null)continue;const a=c?x[2]:100-x[1];if(a>0&&a<100)m=m==null?a:Math.min(m,a);}return m;};
const T8=Date.UTC(2026,11,8,12),T10=Date.UTC(2026,11,10,12),T11=Date.UTC(2026,11,11,12);const FWd=[];
for(let i=0;i<n;i++){const e=E[i],o=R[i];if(!e||e.t<T8||!o.at[120])continue;const da=e.ask-side(o.at[120],e.c);const mn=askMin(o,e.c);FWd.push({...e,da,dr:mn==null?null:e.ask-mn});}
console.log(`\n(C) forward since Dec 8 12:00 UTC: 18a ${st(E.filter(e=>e&&e.t>=T8))}; ≤8¢ 2:00→4:00 ${st(FWd.filter(b=>b.da<=8))}; ≤15¢ from low ${st(FWd.filter(b=>b.dr!=null&&b.dr<=15))}; neither ${st(FWd.filter(b=>b.da>8&&!(b.dr!=null&&b.dr<=15)))}`);
const b500=(e,o)=>{const cm=M[o.t+180000];if(!cm)return null;const lo=Math.min(cm[4],o.strike),hi=Math.max(cm[4],o.strike);return Math.floor(hi/500)*500>lo;};
const P5=E.map((e,i)=>e&&e.t>=T10?{...e,b:b500(e,R[i])}:null).filter(Boolean);
console.log(`    since Dec 10 12:00 UTC: 18a ${st(E.filter(e=>e&&e.t>=T10))}; $500 between ${st(P5.filter(b=>b.b))} vs none ${st(P5.filter(b=>b.b===false))}`);
const FL=JSON.parse(fs.readFileSync('lab/flowdata/minutes.json')).m;
const fw=(t,a,b)=>{let bu=0,se=0,k=0;for(let m=a;m<b;m++){const x=FL[(t/1000)+m*60];if(!x)continue;bu+=x[0];se+=x[1];k++;}return k>=Math.max(1,(b-a)*.8)&&bu+se>0?(bu-se)/(bu+se):null;};
const F11=[];for(const e of E){if(!e||e.t<T11)continue;const x=fw(e.t,1,4);F11.push({...e,imb3:x==null?null:x*(e.c?1:-1)});}
console.log(`    since Dec 11 12:00 UTC: 18a ${st(E.filter(e=>e&&e.t>=T11))}; imb3<0 (would skip) ${st(F11.filter(b=>b.imb3!=null&&b.imb3<0))} vs ≥0 ${st(F11.filter(b=>b.imb3!=null&&b.imb3>=0))}; no flow ${F11.filter(b=>b.imb3==null).length}`);
const T6=Date.UTC(2026,11,6,23,15);console.log(`    since Dec 6 23:15 UTC: 18a ${st(E.filter(e=>e&&e.t>=T6))}`);
