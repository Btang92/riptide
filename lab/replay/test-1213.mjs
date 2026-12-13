// Dec 13 morning. Live = 2026-12-11b (BTC side = 2026-11-18a: 4:00 lock, 75–90¢ band with read ≥ ask+fee+3, + 91–93¢ read-agreeing
// favourite add-on, all hours). BTC rounds rebuilt from Kalshi's public API (lab/kxrebuild/dlpar2 + tokhist + tofull).
// NEW DATA: Kalshi's hourly BTC above/below ladder (KXBTCD, lab/hourly/dl.mjs). It settles at the top of the hour on the same CF Benchmarks
// 60-second BRTI average as KXBTC15M, with $100 strike spacing and the same fee. So for the 15-min round that STARTS at :45 (ends :00),
// a second set of Kalshi markets prices the same settlement moment at many strikes.
// (A) SIBLING-LADDER ENTRY (price paid): when 18a bets a :45 round, could the same bet be bought cheaper on the ladder?
//     A1 dominance swap: YES bet on strike K → any ladder strike K' ≤ K whose YES ask ≤ our ask wins whenever ours does (and more);
//        NO bet → K' ≥ K with NO ask ≤ ours. Pick the dominating one with the best read edge. No parameters.
//     A2 best-edge swap: among ladder strikes within ±$300 on our side that pass the 18a rule (75–93¢, read ≥ ask+fee+3), take the one with
//        the best read edge if it beats the 15-min market's edge. A2+ also bets the ladder in :45 rounds 18a skipped.
// (B) LADDER CONSENSUS (which rounds): ladder price interpolated at our strike vs the 15-min ask on our side; terciles, skip-when-dearer.
// (C) Forward of open leads: imb3<0 skip (from Dec 11 12:00 UTC), $500 level (from Dec 10 12:00 UTC), small run-up (from Dec 8 12:00 UTC).
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';import {pUp} from './lib.mjs';
const M=JSON.parse(fs.readFileSync('lab/data/candles.json')),H=JSON.parse(fs.readFileSync('lab/data/kxbtcd.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),side=(a,c)=>c?a.ya:a.na,n=R.length;
const ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/n;return{m,se:n>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n):0,n};};
const st=A=>J(stat(A.filter(Boolean)));
const Qb=q=>[Math.floor(n*q/4),Math.floor(n*(q+1)/4)],[a1]=Qb(1),q3=Qb(3)[0],half=n>>1;
const LIVE={lo:75,hi:90,m:3,alo:91,ahi:93};
function betP(a,pu,C){if(!a||a.ya==null||a.na==null)return null;
 {const c=pu>=.5?1:0,ask=side(a,c);if(ask>=C.lo&&ask<=C.hi&&Math.max(pu,1-pu)*100-ask-feeP(ask)>=C.m)return{c,ask,part:'band'};}
 if(C.alo){const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask>=C.alo&&ask<=C.ahi&&(pu>=.5?1:0)===c&&!(ask>=C.lo&&ask<=C.hi))return{c,ask,part:'add'};}
 return null;}
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,part:b.part,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const E=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;return mk(o,betP(a,a.pu,LIVE));});
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,16)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}`);
console.log(`18a all ${st(E)} | Q2–Q4 ${st(E.slice(a1))} | newest 25% ${st(E.slice(q3))}`);
for(let q=0;q<4;q++){const[a,b]=Qb(q);console.log(`   Q${q+1} ${new Date(R[a].t).toISOString().slice(5,10)}: ${st(E.slice(a,b))}`);}
// read inputs at 4:00 (same as build.mjs)
function readAt(o){const w=o.t,s=240;const cm=M[w+s*1000-60000];if(!cm)return null;const prev=[];for(let i=60;i>=0;i--){const x=M[w+s*1000-60000-i*60000];if(x)prev.push(x[4]);}if(prev.length<40)return null;
 let v=0;for(let i=1;i<prev.length;i++){const z=Math.log(prev[i]/prev[i-1]);v+=z*z;}return{spot:cm[4],sg:Math.sqrt(v/(prev.length-1)/60)};}
// ladder quotes at the lock: last quote of the minute ending at close−660 s (within 120 s), like tokhist.mjs
function ladder(o){const C=o.t/1000+900;if(C%3600!==0)return null;const h=H[C];if(!h)return null;const L=[];
 for(const[k,rows]of Object.entries(h.m)){let q=null;for(const x of rows)if(x[0]<=-660&&x[1]!=null&&x[2]!=null)q=x;if(!q||-660-q[0]>120)continue;if(q[2]<=0||q[2]>=100)continue;L.push({K:+k,yb:q[1],ya:q[2],na:100-q[1]});}
 L.sort((a,b)=>a.K-b.K);return{L,value:h.value};}
// sanity: 15-min settlement vs ladder value
let chk=0,agree=0;const RD=[];
for(let i=0;i<n;i++){const o=R[i];const l=ladder(o);if(!l)continue;chk++;agree+=((l.value>o.strike)?1:0)===o.up;const rd=readAt(o);RD[i]={l,rd};}
console.log(`\n:45 rounds with ladder data: ${chk}; 15-min result matches ladder value>strike in ${agree} (${(agree/chk*100).toFixed(1)}%)`);
const lw=(l,K,c)=>c?(l.value>K?1:0):(l.value>K?0:1);
const mkL=(l,K,c,ask,part)=>{const won=lw(l,K,c)===1;return{K,c,ask,part,won,pnl:(won?100-ask:-ask)-feeP(ask)};};
const A1=[],A2=[],A2p=[],base=[],swaps={a1:0,a2:0,new:0};const D1=[],D2=[],D2p=[],gapB=[];
for(let i=0;i<n;i++){const x=RD[i];if(!x||!x.rd)continue;const o=R[i],a=o.at[240];if(!a||!a.f)continue;const {l,rd}=x;const e=E[i];
 const pu=K=>pUp(rd.spot,K,660,rd.sg);
 const edgeL=(q,c)=>{const p=c?pu(q.K):1-pu(q.K),ask=c?q.ya:q.na;return p*100-ask-feeP(ask);};
 let r1=e,r2=e,r2p=e;
 if(e){const c=e.c,K=o.strike;
  // A1 dominance
  const dom=l.L.filter(q=>c?(q.K<=K&&q.ya<=e.ask):(q.K>=K&&q.na<=e.ask));
  if(dom.length){const b=dom.reduce((p,q)=>edgeL(q,c)>edgeL(p,c)?q:p);const ask=c?b.ya:b.na;const p0=(c?a.pu:1-a.pu)*100-e.ask-feeP(e.ask);
   if(edgeL(b,c)>p0+1e-9||ask<e.ask){r1={...mkL(l,b.K,c,ask,'dom'),t:e.t};swaps.a1++;}}
  // A2 best edge within ±300 passing the rule
  const ok=l.L.filter(q=>Math.abs(q.K-K)<=300).map(q=>({q,ask:c?q.ya:q.na,ed:edgeL(q,c)})).filter(z=>z.ask>=75&&z.ask<=93&&z.ed>=3);
  const e0=(c?a.pu:1-a.pu)*100-e.ask-feeP(e.ask);
  if(ok.length){const b=ok.reduce((p,z)=>z.ed>p.ed?z:p);if(b.ed>e0){r2={...mkL(l,b.q.K,c,b.ask,'lad'),t:e.t};swaps.a2++;}}
  r2p=r2;}
 else{const c=a.pu>=.5?1:0;const ok=l.L.filter(q=>Math.abs(q.K-o.strike)<=300).map(q=>({q,ask:c?q.ya:q.na,ed:edgeL(q,c)})).filter(z=>z.ask>=75&&z.ask<=90&&z.ed>=3);
  if(ok.length){const b=ok.reduce((p,z)=>z.ed>p.ed?z:p);r2p={...mkL(l,b.q.K,c,b.ask,'new'),t:o.t};swaps.new++;}}
 base.push({i,e});A1.push(r1);A2.push(r2);A2p.push(r2p);D1.push({i,d:(r1?.pnl||0)-(e?.pnl||0)});D2.push({i,d:(r2?.pnl||0)-(e?.pnl||0)});D2p.push({i,d:(r2p?.pnl||0)-(e?.pnl||0)});
 // (B) ladder-interpolated mid at our strike
 if(e){const c=e.c,K=o.strike;let lo=null,hi=null;for(const q of l.L){if(q.K<=K)lo=q;if(q.K>=K&&!hi)hi=q;}
  if(lo&&hi){const ml=(lo.ya+lo.yb)/2,mh=(hi.ya+hi.yb)/2;const w=hi.K===lo.K?0:(K-lo.K)/(hi.K-lo.K);const my=ml+(mh-ml)*w;const mOur=c?my:100-my;gapB.push({...e,i,gap:mOur-e.ask,spr:hi.K-lo.K});}}}
const B18=base.map(b=>b.e).filter(Boolean);
console.log(`18a bets in those rounds: ${B18.length} ${J(stat(B18))}`);
const rep=(nm,X,D,ch)=>{const g=(a,b)=>{const r=ms(D.filter(z=>z.i>=a&&z.i<b).map(z=>z.d));return`${f(r.m)}±${r.se.toFixed(3)}`;};const bt=X.filter(Boolean);
 console.log(`   ${nm.padEnd(26)} ${J(stat(bt))} swaps ${ch} | paired ¢/:45-round whole ${g(0,n)} | halves ${g(0,half)} / ${g(half,n)} | newest 25% ${g(q3,n)}`);
 const pb=D.filter((z,k)=>base[k].e).map(z=>z.d);const r=ms(pb);console.log(`      per 18a bet: ${f(r.m,2)}¢ ±${r.se.toFixed(2)} (n ${r.n})`);};
console.log('\n(A) SIBLING-LADDER ENTRY on :45 rounds');
rep('A1 dominance swap',A1,D1,swaps.a1);rep('A2 best-edge swap ±$300',A2,D2,swaps.a2);rep('A2+ (also new ladder bets)',A2p,D2p,swaps.a2+'+'+swaps.new);
{const nw=A2p.filter(z=>z&&z.part==='new');console.log(`   new ladder bets alone: ${J(stat(nw))}`);const sw=A2.filter(z=>z&&z.part==='lad');console.log(`   swapped ladder bets: ${J(stat(sw))}; the 15-min bets they replaced: ${J(stat(base.filter((b,k)=>A2[k]&&A2[k].part==='lad').map(b=>b.e)))}`);
 const sd=A1.filter(z=>z&&z.part==='dom');console.log(`   dominance swaps: ${J(stat(sd))}; replaced: ${J(stat(base.filter((b,k)=>A1[k]&&A1[k].part==='dom').map(b=>b.e)))}`);}
// how often is the ladder at our exact strike-ish, and its ask vs ours
{const g=[];for(let i=0;i<n;i++){const x=RD[i],e=E[i];if(!x||!e)continue;const K=R[i].strike;const q=x.l.L.reduce((p,z)=>!p||Math.abs(z.K-K)<Math.abs(p.K-K)?z:p,null);if(!q)continue;g.push({dK:q.K-K,da:(e.c?q.ya:q.na)-e.ask});}
 const s=g.map(z=>z.dK).sort((a,b)=>a-b);console.log(`   nearest ladder strike − our strike: median ${s[s.length>>1].toFixed(0)} (|dK| ≤ 25: ${g.filter(z=>Math.abs(z.dK)<=25).length} of ${g.length})`);}
console.log('\n(B) LADDER CONSENSUS (ladder mid interpolated at our strike − our 15-min ask), 18a bets on :45 rounds');
{const v=gapB.map(b=>b.gap).sort((a,b)=>a-b);const c1=v[Math.floor(v.length/3)],c2=v[Math.floor(v.length*2/3)];
 const S2=g=>{const h=g.filter(e=>e.i<half),h2=g.filter(e=>e.i>=half);const s=stat(g);return`n${s.n} ${s.c}¢±${s.se} win${s.win}% (${stat(h).c}/${stat(h2).c})`;};
 console.log(`   n ${gapB.length}, gap median ${v[v.length>>1].toFixed(1)}¢; cuts ${c1.toFixed(1)}/${c2.toFixed(1)}: low ${S2(gapB.filter(b=>b.gap<=c1))} | mid ${S2(gapB.filter(b=>b.gap>c1&&b.gap<=c2))} | high ${S2(gapB.filter(b=>b.gap>c2))}`);
 for(const th of[-5,-3,0])console.log(`   ladder below our ask by >${-th}¢ (would skip): ${S2(gapB.filter(b=>b.gap<th))} vs rest ${S2(gapB.filter(b=>b.gap>=th))}`);}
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
