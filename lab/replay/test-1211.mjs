// Dec 11 morning. Live = 2026-12-10a (BTC side = 2026-11-18a: 4:00 lock, 75–90¢ band with read ≥ ask+fee+3, + 91–93¢ read-agreeing favourite add-on, all hours).
// Rounds rebuilt from Kalshi's public API (lab/kxrebuild/dlpar2 + tokhist + tofull).
// (A) COINBASE SPOT BUY/SELL PRESSURE AT THE 4:00 LOCK under 18a (queued Oct 23: first look was 104 rounds, "retest on 500+ rounds,
//     try sharper forms"). lab/flowdata/minutes.json = per-minute aggressive buy / sell BTC volume + trade count (30-day window).
//     Features, signed toward our bet side: imbalance (buy−sell)/(buy+sell) over the lock minute, last 3 / 5 / 15 min, its change
//     (3 min − 15 min), flow-vs-price DIVERGENCE (net flow residual after the usual flow~return relation, slope fitted on Q1 only),
//     and unsigned average trade size (last 5 min vs prior 60 min; big-trade proxy) and trade-count surge.
//     Changes which rounds get bet (skip / 2×). Method as test-1210-eve.mjs: per feature, at each of Q2..Q4 pick (group, action)
//     with the best total on all earlier rounds and score it on that quarter, paired per round vs 18a; random-third 2× / skip nulls.
// (C) Forward of open leads: $500 level between spot and strike (from Dec 10 12:00 UTC), small run-up family (from Dec 8 12:00 UTC).
import fs from 'fs';import {R as RA,feeP,stat} from './sim.mjs';
const FL=JSON.parse(fs.readFileSync('lab/flowdata/minutes.json')).m;const M=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),side=(a,c)=>c?a.ya:a.na;
const ms=d=>{const n=d.length,m=d.reduce((s,v)=>s+v,0)/n;return{m,se:Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n),n};};
const st=A=>J(stat(A.filter(Boolean)));
function bet(o,C){const a=o.at[240];if(!a||!a.f||a.ya==null||a.na==null)return null;const pu=a.pu;
 {const c=pu>=.5?1:0,ask=side(a,c);if(ask>=C.lo&&ask<=C.hi&&Math.max(pu,1-pu)*100-ask-feeP(ask)>=C.m)return{c,ask,part:'band'};}
 if(C.alo){const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask>=C.alo&&ask<=C.ahi&&(pu>=.5?1:0)===c&&!(ask>=C.lo&&ask<=C.hi))return{c,ask,part:'add'};}
 return null;}
const LIVE={lo:75,hi:90,m:3,alo:91,ahi:93};
const EA=RA.map(o=>{const b=bet(o,LIVE);if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,part:b.part,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};});
console.log(`${RA.length} rounds ${new Date(RA[0].t).toISOString().slice(0,16)} → ${new Date(RA.at(-1).t).toISOString().slice(0,16)}; 18a all ${st(EA)}`);
// flow window: minute keys (s) = minute start. Lock minute = round start + 3:00..4:00.
const fk=Object.keys(FL).map(Number).sort((a,b)=>a-b),f0=fk[0]*1000+61*60000,f1=fk.at(-1)*1000;
const fw=(t,a,b)=>{let bu=0,se=0,cn=0,k=0;for(let m=a;m<b;m++){const x=FL[(t/1000)+m*60];if(!x)continue;bu+=x[0];se+=x[1];cn+=x[2];k++;}return k>=Math.max(1,(b-a)*.8)?{bu,se,cn,k}:null;};
const imb=w=>w&&w.bu+w.se>0?(w.bu-w.se)/(w.bu+w.se):null;
const IDX=[];for(let i=0;i<RA.length;i++)if(RA[i].t>=f0&&RA[i].t+240000<=f1)IDX.push(i);
const R=IDX.map(i=>RA[i]),E=IDX.map(i=>EA[i]),n=R.length;
const Qb=q=>[Math.floor(n*q/4),Math.floor(n*(q+1)/4)],[a1]=Qb(1),q3=Qb(3)[0];
console.log(`flow-covered: ${n} rounds ${new Date(R[0].t).toISOString().slice(0,16)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${st(E)} | Q2–Q4 ${st(E.slice(a1))} | newest 25% ${st(E.slice(q3))}`);
for(let q=0;q<4;q++){const[a,b]=Qb(q);console.log(`   Q${q+1} ${new Date(R[a].t).toISOString().slice(5,10)}: ${st(E.slice(a,b))}`);}
// divergence slope: net-flow imbalance(3 min) vs 3-min log return / σ, fitted on Q1 rounds (all rounds, not only bets)
const ret=(t,a,b)=>{const x=M[t+a*60000],y=M[t+(b-1)*60000];return x&&y?Math.log(y[4]/x[1]):null;};
const sig=t=>{let v=0,k=0;for(let j=-60;j<4;j++){const x=M[t+j*60000],y=M[t+(j-1)*60000];if(x&&y){const z=Math.log(x[4]/y[4]);v+=z*z;k++;}}return k>30?Math.sqrt(v/k):null;};
const raw=R.map(o=>{const t=o.t,w3=fw(t,1,4),s=sig(t),r3=ret(t,1,4);return{i3:imb(w3),z3:s&&r3!=null?r3/(s*Math.sqrt(3)):null};});
let sxy=0,sxx=0;for(let i=0;i<a1;i++){const r=raw[i];if(r.i3==null||r.z3==null)continue;sxy+=r.i3*r.z3;sxx+=r.z3*r.z3;}const slope=sxy/sxx;
console.log(`flow~return slope (Q1): imbalance per 1σ 3-min move = ${slope.toFixed(3)}`);
const F={};const add=(k,i,v)=>{(F[k]??=new Array(n).fill(null))[i]=v;};let have=0;
for(let i=0;i<n;i++){const e=E[i];if(!e)continue;const t=R[i].t,sg=e.c?1:-1;
 const w1=fw(t,3,4),w3=fw(t,1,4),w5=fw(t,-1,4),w15=fw(t,-11,4),w60=fw(t,-56,-1);if(!w3)continue;have++;
 add('imb1',i,imb(w1)!=null?imb(w1)*sg:null);add('imb3',i,imb(w3)*sg);if(w5)add('imb5',i,imb(w5)*sg);if(w15){add('imb15',i,imb(w15)*sg);add('dImb',i,(imb(w3)-imb(w15))*sg);}
 if(raw[i].z3!=null)add('diverg',i,(imb(w3)-slope*raw[i].z3)*sg);
 if(w5&&w60&&w5.cn>0&&w60.cn>0){add('avgSize',i,((w5.bu+w5.se)/w5.cn)/((w60.bu+w60.se)/w60.cn));add('cntSurge',i,(w5.cn/w5.k)/(w60.cn/w60.k));
  // signed volume share: net flow last 5 min relative to 60-min typical minute volume (size of push, not just its direction)
  add('net5rel',i,(w5.bu-w5.se)*sg/((w60.bu+w60.se)/w60.k));}}
console.log(`18a bets with flow: ${have} of ${E.filter(Boolean).length}`);
const half=n>>1;
console.log('\n(A) 18a bets by feature tercile (whole flow-covered sample; first half / second half ¢/ct)');
for(const[k,v]of Object.entries(F)){const s=v.filter(x=>x!=null).sort((a,b)=>a-b);const t1=s[Math.floor(s.length/3)],t2=s[Math.floor(s.length*2/3)];
 const bins=[[-Infinity,t1],[t1,t2],[t2,Infinity]];
 const lines=bins.map(([a,b])=>{const g=i=>E[i]&&v[i]!=null&&v[i]>a&&v[i]<=b;const s=stat(E.filter((e,i)=>g(i))),s1=stat(E.filter((e,i)=>i<half&&g(i))),s2=stat(E.filter((e,i)=>i>=half&&g(i)));
  return`${(isFinite(a)?a.toFixed(2):'')+'..'+(isFinite(b)?b.toFixed(2):'')}: n${s.n} ${s.c}¢±${s.se} win${s.win}% (${s1.c}/${s2.c})`;});
 console.log(`   ${k.padEnd(9)} ${lines.join(' | ')}`);}
// flow AGAINST our side at all (imb3 < 0) — the plainest rule
{const g=i=>F.imb3[i]!=null&&F.imb3[i]<0;console.log(`   imb3<0 (flow against the bet): ${st(E.filter((e,i)=>e&&g(i)))} vs ≥0 ${st(E.filter((e,i)=>e&&F.imb3[i]!=null&&!g(i)))}`);}
const q95=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length*.95)];
const groups=(v,a)=>{const tr=[];for(let i=0;i<a;i++)if(E[i]&&v[i]!=null)tr.push(v[i]);tr.sort((x,y)=>x-y);const t1=tr[Math.floor(tr.length/3)],t2=tr[Math.floor(tr.length*2/3)];
 return[{nm:'low3',g:y=>y<=t1},{nm:'high3',g:y=>y>t2},{nm:'notlow',g:y=>y>t1},{nm:'nothigh',g:y=>y<=t2}];};
console.log('\n   walk-forward Q2–Q4 (pick group+action on older rounds; paired vs 18a, ¢/round)');
const WF=[];
for(const[k,v]of Object.entries(F)){const X=[];let nch=0;const pk=[];
 for(let q=1;q<4;q++){const[a,b]=Qb(q);let best=null;
  for(const G of groups(v,a))for(const act of['skip','2x']){let s=0;for(let i=0;i<a;i++)if(E[i]&&v[i]!=null&&G.g(v[i]))s+=act==='skip'?-E[i].pnl:E[i].pnl;if(!best||s>best.s)best={s,G,act};}
  pk.push(`${best.act} ${best.G.nm}`);for(let i=a;i<b;i++){let d=0;if(E[i]&&v[i]!=null&&best.G.g(v[i])){d=best.act==='skip'?-E[i].pnl:E[i].pnl;nch++;}X.push(d);}}
 const r=ms(X);WF.push({k,r,nch,pk});}
WF.sort((a,b)=>b.r.m-a.r.m);for(const w of WF)console.log(`   ${w.k.padEnd(9)} ${f(w.r.m)}±${w.r.se.toFixed(3)} (${(w.r.m/w.r.se).toFixed(1)} SE; ${w.nch} changed; picks ${w.pk.join(' / ')})`);
console.log(`   test bets Q2–Q4: ${E.slice(a1).filter(Boolean).length}`);
let s2=11;const r2=()=>(s2=(s2*16807)%2147483647)/2147483647;
for(const fr of[1/3,2/3]){const nw=[],ns=[];for(let k=0;k<2000;k++){const X=[],Y=[];for(let i=a1;i<n;i++){const h=E[i]&&r2()<fr;X.push(h?E[i].pnl:0);Y.push(h?-E[i].pnl:0);}nw.push(ms(X).m);ns.push(ms(Y).m);}
 console.log(`   random ${fr<.5?'third':'two-thirds'} null Q2–Q4 95th: 2× ${f(q95(nw))}, skip ${f(q95(ns))}`);}
for(const w of WF.slice(0,3)){const v=F[w.k];let best=null;for(const G of groups(v,q3))for(const act of['skip','2x']){let s=0;for(let i=0;i<q3;i++)if(E[i]&&v[i]!=null&&G.g(v[i]))s+=act==='skip'?-E[i].pnl:E[i].pnl;if(!best||s>best.s)best={s,G,act};}
 const X=[];let ch=0;for(let i=q3;i<n;i++){let d=0;if(E[i]&&v[i]!=null&&best.G.g(v[i])){d=best.act==='skip'?-E[i].pnl:E[i].pnl;ch++;}X.push(d);}const r=ms(X);
 console.log(`   newest 25% ${w.k} (${best.act} ${best.G.nm} from older 75%): ${f(r.m)}±${r.se.toFixed(3)} (${ch} changed)`);}
// does flow predict the 'turned early' loss type? read <.5 on our side at 5:00, by imb3 tercile
{const v=F.imb3;const s=v.filter(x=>x!=null).sort((a,b)=>a-b);const t1=s[Math.floor(s.length/3)],t2=s[Math.floor(s.length*2/3)];
 const row=(nm,g)=>{let k=0,tu=0;for(let i=0;i<n;i++){if(!E[i]||v[i]==null||!g(v[i]))continue;const a=R[i].at[300];if(!a)continue;k++;const ps=E[i].c?a.pu:1-a.pu;if(ps<.5)tu++;}return`${nm} ${tu}/${k} (${(tu/k*100).toFixed(1)}%)`;};
 console.log(`\n   turned against by 5:00 (read <.5), imb3 terciles: ${row('against',x=>x<=t1)} | ${row('mid',x=>x>t1&&x<=t2)} | ${row('with',x=>x>t2)}`);}
// all-round direction check (not only bets): does lock flow predict the result beyond Kalshi's 4:00 favourite?
{let a=0,b=0,k=0,dis=[];for(let i=0;i<n;i++){const o=R[i],q=o.at[240];if(!q||q.ya==null)continue;const w=fw(o.t,1,4);const x=imb(w);if(x==null||Math.abs(x)<.2)continue;const fav=q.ya>=q.na?1:0,fl=x>0?1:0;k++;if(fl===o.up)a++;if(fav===o.up)b++;
 if(fl!==fav){const ask=side(q,fl);if(ask>0&&ask<100){const won=o.up===fl;dis.push({pnl:(won?100-ask:-ask)-feeP(ask),won,ask});}}}
 console.log(`   all rounds with |imb3|≥0.2: ${k}; flow side right ${(a/k*100).toFixed(1)}% vs Kalshi favourite ${(b/k*100).toFixed(1)}%; buying the flow side when it disagrees ${J(stat(dis))}`);}
// ---------- (C) forward of open leads (full rebuilt set) ----------
const KM=JSON.parse(fs.readFileSync('lab/data/kxmin.json'));
const askMin=(o,c,s1=180)=>{const k=KM[o.t];if(!k)return null;let m=null;for(const x of k){if(x[0]>s1||x[1]==null||x[2]==null)continue;const a=c?x[2]:100-x[1];if(a>0&&a<100)m=m==null?a:Math.min(m,a);}return m;};
const T8=Date.UTC(2026,11,8,12),T10=Date.UTC(2026,11,10,12);const FWd=[],F5=[];
for(let i=0;i<RA.length;i++){const e=EA[i],o=RA[i];if(!e)continue;
 if(e.t>=T8&&o.at[120]){const da=e.ask-side(o.at[120],e.c);const mn=askMin(o,e.c);FWd.push({...e,da,dr:mn==null?null:e.ask-mn});}
 if(e.t>=T10){const cm=M[o.t+180000];if(!cm)continue;const spot=cm[4],k=o.strike,lo=Math.min(spot,k),hi=Math.max(spot,k);F5.push({...e,btw:Math.floor(hi/500)*500>lo});}}
console.log(`\n(C) forward since Dec 8 12:00 UTC: 18a ${st(EA.filter(e=>e&&e.t>=T8))}; ≤8¢ 2:00→4:00 ${st(FWd.filter(b=>b.da<=8))}; ≤15¢ from low ${st(FWd.filter(b=>b.dr!=null&&b.dr<=15))}; neither ${st(FWd.filter(b=>b.da>8&&!(b.dr!=null&&b.dr<=15)))}`);
console.log(`    since Dec 10 12:00 UTC: 18a ${st(EA.filter(e=>e&&e.t>=T10))}; $500 between ${st(F5.filter(b=>b.btw))} vs none ${st(F5.filter(b=>!b.btw))}`);
// (A2) fixed natural cut (no fitting): skip 18a bets when lock flow is against our side (imb < 0), by half and quarter; random-skip null
for(const k of['imb1','imb3','imb5','imb15']){const v=F[k];const row=(a,b)=>{const X=[];let ch=0;for(let i=a;i<b;i++){let d=0;if(E[i]&&v[i]!=null&&v[i]<0){d=-E[i].pnl;ch++;}X.push(d);}const r=ms(X);return`${f(r.m)}±${r.se.toFixed(3)} (${ch})`;};
 console.log(`   skip when ${k}<0: whole ${row(0,n)} | 1st half ${row(0,half)} | 2nd half ${row(half,n)} | Q2–Q4 ${row(a1,n)} | newest 25% ${row(q3,n)}`);}
{const fr=F.imb3.filter((x,i)=>E[i]&&x!=null&&x<0).length/E.filter(Boolean).length;const ns=[];for(let k=0;k<2000;k++){const Y=[];for(let i=0;i<n;i++){Y.push(E[i]&&r2()<fr?-E[i].pnl:0);}ns.push(ms(Y).m);}
 console.log(`   random skip of ${(fr*100).toFixed(0)}% of bets, whole sample 95th: ${f(q95(ns))}`);}
