// Dec 11 evening. Live = 2026-12-11a (BTC side = 2026-11-18a: 4:00 lock, 75–90¢ band with read ≥ ask+fee+3, + 91–93¢ read-agreeing
// favourite add-on, all hours). Rounds rebuilt from Kalshi's public API (lab/kxrebuild/dlpar2 + tokhist + tofull).
// (A) RECENT STRIKES / HOUR OPEN AS BARRIERS between spot and strike at the 4:00 lock (aimed at calls that turn by 3:00–5:00).
//     Independent check of the $500-level lead (Dec 10): if levels that traders watch sit between spot and the strike and act as
//     barriers, the SAME effect should show for other watched levels: the previous round's strike (= last round's start price,
//     shown on Kalshi), any of the last 4 rounds' strikes, and the UTC hour's opening price. Controls: σ-distance terciles and the
//     previous round's direction (the level test overlaps "previous round's result", settled negative). Placebo: the previous
//     strike mirrored across the current strike (same distance, a level no one watches).
//     Changes which rounds get bet (skip / 2×). Method as test-1211.mjs: fixed natural rule "skip when a level is between" (no fitting),
//     halves and quarters; walk-forward Q2–Q4 picking skip-between vs 2×-none on older rounds; random skip / random 2× nulls.
// (C) Forward of open leads: imb3<0 skip (from Dec 11 12:00 UTC), $500 level (from Dec 10 12:00 UTC), small run-up (from Dec 8 12:00 UTC).
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const M=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),side=(a,c)=>c?a.ya:a.na,n=R.length;
const ms=d=>{const n=d.length,m=d.reduce((s,v)=>s+v,0)/n;return{m,se:Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n),n};};
const st=A=>J(stat(A.filter(Boolean)));
const Qb=q=>[Math.floor(n*q/4),Math.floor(n*(q+1)/4)],[a1]=Qb(1),q3=Qb(3)[0],half=n>>1;
function bet(o,C){const a=o.at[240];if(!a||!a.f||a.ya==null||a.na==null)return null;const pu=a.pu;
 {const c=pu>=.5?1:0,ask=side(a,c);if(ask>=C.lo&&ask<=C.hi&&Math.max(pu,1-pu)*100-ask-feeP(ask)>=C.m)return{c,ask,part:'band'};}
 if(C.alo){const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask>=C.alo&&ask<=C.ahi&&(pu>=.5?1:0)===c&&!(ask>=C.lo&&ask<=C.hi))return{c,ask,part:'add'};}
 return null;}
const LIVE={lo:75,hi:90,m:3,alo:91,ahi:93};
const E=R.map(o=>{const b=bet(o,LIVE);if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,part:b.part,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};});
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,16)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}`);
console.log(`18a all ${st(E)} | Q2–Q4 ${st(E.slice(a1))} | newest 25% ${st(E.slice(q3))}`);
for(let q=0;q<4;q++){const[a,b]=Qb(q);console.log(`   Q${q+1} ${new Date(R[a].t).toISOString().slice(5,10)}: ${st(E.slice(a,b))}`);}
const byT=new Map(R.map(o=>[o.t,o]));
const sigma=t=>{let v=0,k=0;for(let j=-60;j<4;j++){const x=M[t+j*60000],y=M[t+(j-1)*60000];if(x&&y){const z=Math.log(x[4]/y[4]);v+=z*z;k++;}}return k>30?Math.sqrt(v/k):null;};
const F=[];// per round index: feature object for 18a bets
for(let i=0;i<n;i++){const e=E[i];if(!e)continue;const o=R[i],t=o.t,cm=M[t+180000];if(!cm)continue;const S=cm[4],K=o.strike,lo=Math.min(S,K),hi=Math.max(S,K);
 const btw=L=>L!=null&&L>lo&&L<hi;const p1=byT.get(t-900000),ps=[1,2,3,4].map(k=>byT.get(t-k*900000)?.strike).filter(x=>x!=null);
 const hs=t-(t%3600000),ho=hs===t?null:(M[hs]?M[hs][3]:null);const sg=sigma(t);
 const sgn=e.c?1:-1;
 F[i]={S,K,P1:p1?.strike??null,b1:btw(p1?.strike),b4:ps.some(btw),bHO:btw(ho),bMir:p1?btw(2*K-p1.strike):false,b500:Math.floor(hi/500)*500>lo,
  zd:sg?Math.abs(Math.log(S/K))/(sg*Math.sqrt(11)):null,prevDir:p1?Math.sign(K-p1.strike)*sgn:null,hasHO:ho!=null,hasP1:!!p1};}
const B=E.map((e,i)=>e&&F[i]?{...e,...F[i],i}:null).filter(Boolean);
console.log(`18a bets with features: ${B.length}`);
const S2=g=>{const h=g.filter(e=>e.i<half),h2=g.filter(e=>e.i>=half);const s=stat(g);return`n${s.n} ${s.c}¢±${s.se} win${s.win}% ask${s.ask} (${stat(h).c}/${stat(h2).c})`;};
console.log('\n(A) 18a bets: level between spot and strike vs not (whole; halves ¢/ct)');
for(const[nm,k,flt]of[['prev strike','b1',e=>e.hasP1],['any of last 4 strikes','b4',e=>e.hasP1],['UTC hour open','bHO',e=>e.hasHO],['mirror placebo','bMir',e=>e.hasP1],['$500 level (Dec 10 lead)','b500',()=>true]]){
 const g=B.filter(flt);console.log(`   ${nm.padEnd(24)} between ${S2(g.filter(e=>e[k]))} | none ${S2(g.filter(e=>!e[k]))}`);}
// controls
const zs=B.map(e=>e.zd).filter(x=>x!=null).sort((a,b)=>a-b),tz=[zs[Math.floor(zs.length/3)],zs[Math.floor(zs.length*2/3)]];
console.log(`\n   σ-distance terciles (cuts ${tz.map(x=>x.toFixed(2))}): between vs none`);
for(const[a,b]of[[-1,tz[0]],[tz[0],tz[1]],[tz[1],1e9]]){const g=B.filter(e=>e.zd!=null&&e.zd>a&&e.zd<=b&&e.hasP1);
 console.log(`   z ${a.toFixed(2)}..${b>1e8?'':b.toFixed(2)}: prev ${S2(g.filter(e=>e.b1))} vs ${S2(g.filter(e=>!e.b1))} | last4 ${S2(g.filter(e=>e.b4))} vs ${S2(g.filter(e=>!e.b4))} | mirror ${S2(g.filter(e=>e.bMir))}`);}
console.log(`   by previous round's move relative to our bet (+1 = last round moved our way):`);
for(const d of[1,-1]){const g=B.filter(e=>e.prevDir===d);console.log(`   prevDir ${d>0?'+':'−'}: all ${S2(g)} | prev strike between ${S2(g.filter(e=>e.b1))} | last4 between ${S2(g.filter(e=>e.b4))} vs none ${S2(g.filter(e=>!e.b4))}`);}
// fixed natural rules, paired per round vs 18a
const fx=(k,act)=>(a,b)=>{const X=[];let ch=0;for(let i=a;i<b;i++){const e=E[i],q=F[i];let d=0;if(e&&q){const hit=q[k];if(act==='skip'&&hit){d=-e.pnl;ch++;}if(act==='2x'&&!hit){d=e.pnl;ch++;}}X.push(d);}const r=ms(X);return{r,ch,s:`${f(r.m)}±${r.se.toFixed(3)} (${ch})`};};
console.log('\n   fixed rules (¢/round vs 18a): whole | 1st half | 2nd half | Q2–Q4 | newest 25%');
for(const k of['b1','b4','bHO','bMir','b500'])for(const act of['skip','2x']){const g=fx(k,act);console.log(`   ${act==='skip'?'skip when '+k:'2× when no '+k}`.padEnd(20)+` ${g(0,n).s} | ${g(0,half).s} | ${g(half,n).s} | ${g(a1,n).s} | ${g(q3,n).s}`);}
// walk-forward: for each level family pick action on older rounds
console.log('\n   walk-forward Q2–Q4 (choose skip-between / 2×-none / nothing on older rounds):');
for(const k of['b1','b4','bHO','b500']){const X=[];const pk=[];let ch=0;
 for(let q=1;q<4;q++){const[a,b]=Qb(q);const sk=fx(k,'skip')(0,a).r.m,dx=fx(k,'2x')(0,a).r.m;const act=Math.max(sk,dx)<=0?'none':sk>=dx?'skip':'2x';pk.push(act);
  for(let i=a;i<b;i++){const e=E[i],qq=F[i];let d=0;if(e&&qq&&act!=='none'){if(act==='skip'&&qq[k]){d=-e.pnl;ch++;}if(act==='2x'&&!qq[k]){d=e.pnl;ch++;}}X.push(d);}}
 const r=ms(X);console.log(`   ${k.padEnd(5)} ${f(r.m)}±${r.se.toFixed(3)} (${(r.m/r.se).toFixed(1)} SE; ${ch} changed; picks ${pk.join('/')})`);}
console.log(`   test bets Q2–Q4: ${E.slice(a1).filter(Boolean).length}`);
let s2=17;const r2=()=>(s2=(s2*16807)%2147483647)/2147483647;const q95=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length*.95)];
for(const k of['b1','b4']){const fr=B.filter(e=>e[k]).length/B.length;const nw=[],ns=[];for(let z=0;z<2000;z++){const X=[],Y=[];for(let i=0;i<n;i++){const e=E[i];if(!e||!F[i]){X.push(0);Y.push(0);continue;}const h=r2()<fr;Y.push(h?-e.pnl:0);X.push(h?0:e.pnl);}ns.push(ms(Y).m);nw.push(ms(X).m);}
 console.log(`   random null for ${k} (${(fr*100).toFixed(0)}% of bets flagged), whole sample 95th: skip ${f(q95(ns))}, 2× rest ${f(q95(nw))}`);}
// turned-early link: our-side read <.5 at 5:00 / 6:00 by level groups
for(const k of['b1','b4','b500']){const row=g=>{let a=0,t5=0,t6=0;for(const e of g){const o=R[e.i];const x=o.at[300],y=o.at[360];if(!x||!y)continue;a++;if((e.c?x.pu:1-x.pu)<.5)t5++;if((e.c?y.pu:1-y.pu)<.5)t6++;}return`${a} bets, turned by 5:00 ${(t5/a*100).toFixed(1)}%, by 6:00 ${(t6/a*100).toFixed(1)}%`;};
 console.log(`   ${k}: between ${row(B.filter(e=>e[k]))} | none ${row(B.filter(e=>!e[k]))}`);}
// ---------- (C) forward of open leads ----------
const KM=JSON.parse(fs.readFileSync('lab/data/kxmin.json'));
const askMin=(o,c,s1=180)=>{const k=KM[o.t];if(!k)return null;let m=null;for(const x of k){if(x[0]>s1||x[1]==null||x[2]==null)continue;const a=c?x[2]:100-x[1];if(a>0&&a<100)m=m==null?a:Math.min(m,a);}return m;};
const T8=Date.UTC(2026,11,8,12),T10=Date.UTC(2026,11,10,12),T11=Date.UTC(2026,11,11,12);const FWd=[];
for(let i=0;i<n;i++){const e=E[i],o=R[i];if(!e||e.t<T8||!o.at[120])continue;const da=e.ask-side(o.at[120],e.c);const mn=askMin(o,e.c);FWd.push({...e,da,dr:mn==null?null:e.ask-mn});}
console.log(`\n(C) forward since Dec 8 12:00 UTC: 18a ${st(E.filter(e=>e&&e.t>=T8))}; ≤8¢ 2:00→4:00 ${st(FWd.filter(b=>b.da<=8))}; ≤15¢ from low ${st(FWd.filter(b=>b.dr!=null&&b.dr<=15))}; neither ${st(FWd.filter(b=>b.da>8&&!(b.dr!=null&&b.dr<=15)))}`);
console.log(`    since Dec 10 12:00 UTC: 18a ${st(E.filter(e=>e&&e.t>=T10))}; $500 between ${st(B.filter(b=>b.t>=T10&&b.b500))} vs none ${st(B.filter(b=>b.t>=T10&&!b.b500))}`);
const FL=JSON.parse(fs.readFileSync('lab/flowdata/minutes.json')).m;
const fw=(t,a,b)=>{let bu=0,se=0,k=0;for(let m=a;m<b;m++){const x=FL[(t/1000)+m*60];if(!x)continue;bu+=x[0];se+=x[1];k++;}return k>=Math.max(1,(b-a)*.8)&&bu+se>0?(bu-se)/(bu+se):null;};
const F11=[];for(const e of E){if(!e||e.t<T11)continue;const x=fw(e.t,1,4);F11.push({...e,imb3:x==null?null:x*(e.c?1:-1)});}
console.log(`    since Dec 11 12:00 UTC: 18a ${st(E.filter(e=>e&&e.t>=T11))}; imb3<0 (would skip) ${st(F11.filter(b=>b.imb3!=null&&b.imb3<0))} vs ≥0 ${st(F11.filter(b=>b.imb3!=null&&b.imb3>=0))}; no flow ${F11.filter(b=>b.imb3==null).length}`);
// prev-strike between, forward from today (new lead tracking if any)
console.log(`    since Dec 11 12:00 UTC: prev strike between ${st(B.filter(b=>b.t>=T11&&b.b1))} vs none ${st(B.filter(b=>b.t>=T11&&!b.b1))}`);
