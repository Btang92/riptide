// Dec 14 evening. Live = 2026-12-11b (BTC side = 2026-11-18a: 4:00 lock, 75–90¢ band with read ≥ ask+fee+3, + 91–93¢ read-agreeing
// favourite add-on, all hours). BTC rounds rebuilt from Kalshi's public API (lab/kxrebuild/dlpar2 + tokhist + tofull) + Coinbase candles.
// (A) SCALE-IN AT 5:00 recheck (aimed at the "turned against by 3:00–5:00" losses): last run Nov 26 eve (WF +0.068±0.094, watch).
//     Variants on top of 18a: +1 contract at the 5:00 ask (+1¢ slippage) when rule/fav/up/down condition holds at 5:00 (as test-1123-eve C);
//     and STAKE-NEUTRAL split: 1/2 at 4:00 + 1/2 at 5:00 only if confirmed (else stop at 1/2). Paired ¢/round, quarters, expanding WF Q2–Q4,
//     forward since Nov 26 23:00 UTC (rounds the last run never saw).
// (B) LEAD PACKAGE recheck (Dec 2–7 leads, forward stalled since Dec 7): skip 23–01 UTC; 2× on σ-window consensus bets; both.
//     Whole, quarters, WF Q2–Q4 (the leads were found on data up to ~Dec 5, so the forward part since Dec 6 23:15 UTC is the honest test).
// (C) Forward of open leads (imb3<0 from Dec 11 12:00 UTC, small run-up from Dec 8 12:00 UTC, $500 level from Dec 10 12:00 UTC).
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),M=60000,L=Math.log;
const ms=d=>{if(!d.length)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0,n:d.length};};
const side=(a,c)=>c?a.ya:a.na,n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)];
const Phi=x=>{const t=1/(1+.2316419*Math.abs(x)),d=.3989423*Math.exp(-x*x/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-p:p;};
const iPhi=p=>{p=Math.min(.9999,Math.max(.0001,p));let lo=-6,hi=6;for(let k=0;k<60;k++){const m=(lo+hi)/2;if(Phi(m)<p)lo=m;else hi=m;}return(lo+hi)/2;};
function rule(pu,a,m=3){if(pu==null||a.ya==null||a.na==null)return null;const c=pu>=.5?1:0,ask=side(a,c);if(ask<75||ask>90)return null;
 const e=Math.max(pu,1-pu)*100-ask-feeP(ask);if(e<m)return null;return{c,ask,part:'band'};}
function fav9193(o,a,pu){if(a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<91||ask>93)return null;if(pu!=null&&(pu>=.5?1:0)!==c)return null;return{c,ask,part:'add'};}
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,o,c:b.c,ask:b.ask,part:b.part,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const E18=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;return mk(o,rule(a.pu,a)||fav9193(o,a,a.pu));});
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
const st=A=>J(stat(A.filter(Boolean)));
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,16)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${st(E18)} (band ${st(E18.filter(e=>e&&e.part==='band'))}, add ${st(E18.filter(e=>e&&e.part==='add'))})`);
for(let q=0;q<4;q++){const[a,b]=Qs(q);console.log(`   Q${q+1} ${new Date(R[a].t).toISOString().slice(5,10)} 18a ${st(E18.slice(a,b))}`);}
function report(V,title,tag,fwdT){
 console.log(`\n${title} (Δ ¢/round vs 18a): whole | quarters | newer half | forward since ${new Date(fwdT).toISOString().slice(0,16)}`);
 const i0=R.findIndex(o=>o.t>=fwdT);
 for(const k of Object.keys(V).slice(1)){const A=V[k],d=ms(DD(A,E18,0,n)),h=ms(DD(A,E18,n>>1,n)),fw=ms(DD(A,E18,i0,n));const q=[0,1,2,3].map(i=>{const[a,b]=Qs(i);return f(ms(DD(A,E18,a,b)).m,2);}).join('/');
  console.log(`   ${k.padEnd(26)} ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) | ${q} | ${f(h.m)}±${h.se.toFixed(3)} | fwd ${f(fw.m)}±${fw.se.toFixed(3)}; ${tag(A)}`);}
 const pooled=[],picks=[];let tb=0;for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);let best='none',bv=0;for(const k of Object.keys(V)){const v=ms(DD(V[k],E18,0,a)).m;if(v>bv){bv=v;best=k;}}
  picks.push(`Q${qq+1} ${best}`);pooled.push(...DD(V[best],E18,a,b));tb+=V[best].slice(a,b).filter(e=>e&&(e.x!=null||e.mod)).length;}
 const p=ms(pooled);console.log(`   WF: ${picks.join(', ')} → ${f(p.m)}±${p.se.toFixed(3)} (${(p.m/(p.se||1)).toFixed(1)} SE; ${tb} changed test bets)`);
 {const[a]=Qs(3);let best='none',bv=0;for(const k of Object.keys(V)){const v=ms(DD(V[k],E18,0,a)).m;if(v>bv){bv=v;best=k;}}const d=ms(DD(V[best],E18,a,n));
  console.log(`   newest 25% pick (older 75%) ${best}: ${f(d.m)}±${d.se.toFixed(3)} ¢/round`);}}
// ---------- (A) scale-in at 5:00
const q5=(e,mode)=>{const a=e.o.at[300];if(!a||a.ya==null||a.na==null)return null;const ask=side(a,e.c);if(ask==null||ask<1||ask>98)return null;
 const pc=a.pu==null?null:(e.c?a.pu:1-a.pu);
 if(mode==='rule'){if(pc==null||ask<75||ask>90||pc*100<ask+feeP(ask)+3)return null;}
 else if(mode==='fav'){if(pc==null||pc<.5||ask<75||ask>93)return null;}
 else if(mode==='up'){if(pc==null||pc<.5||ask<e.ask||ask>93)return null;}
 else if(mode==='down'){if(pc==null||pc<.5||ask>e.ask)return null;}
 const px=Math.min(99,ask+1);return(e.won?100-px:-px)-feeP(px);};
const VA={none:E18};
for(const mode of ['rule','fav','up','down'])for(const part of ['band','both']){
 VA[`+1@5:00 ${mode} ${part}`]=E18.map(e=>{if(!e)return null;if(part==='band'&&e.part!=='band')return e;const x=q5(e,mode);return x==null?e:{...e,pnl:e.pnl+x,x};});
 VA[`split ½+½ ${mode} ${part}`]=E18.map(e=>{if(!e)return null;if(part==='band'&&e.part!=='band')return e;const x=q5(e,mode);return{...e,pnl:e.pnl/2+(x==null?0:x/2),x:x==null?null:x,mod:1};});}
report(VA,'(A) SCALE-IN AT 5:00',A=>{const add=A.filter(e=>e&&e.x!=null).map(e=>({pnl:e.x,won:e.won,ask:0}));return`5:00 legs ${J(stat(add))}`;},Date.UTC(2026,10,26,23));
// how often 5:00 data exists, and 18a bets split by "up" confirmation
{const B={up:[],notUp:[],noData:[]};for(const e of E18){if(!e)continue;const a=e.o.at[300];if(!a||a.ya==null){B.noData.push(e);continue;}(q5(e,'up')!=null?B.up:B.notUp).push(e);}
 console.log(`   18a bets by 5:00 'up' confirmation: up ${J(stat(B.up))} | not ${J(stat(B.notUp))} | no 5:00 data ${B.noData.length}`);}
{let s=[];const[a]=Qs(1);for(let r=0;r<300;r++){const A2=E18.map(e=>e&&Math.random()<.45?{...e,pnl:e.pnl*2}:e);s.push(ms(DD(A2,E18,a,n)).m);}s.sort((x,y)=>x-y);
 console.log(`   null: random 45% of 18a bets doubled on Q2–Q4: mean ${f(s.reduce((x,y)=>x+y,0)/s.length)}, 95th pct ${f(s[Math.floor(s.length*.95)])} ¢/round`);}
// ---------- (B) lead package
const lr1=t=>{const c=C[t],p=C[t-M];return c&&p?L(c[4]/p[4]):null;};
const utcW=i=>{const h=new Date(R[i].t).getUTCHours();return h===23||h===0;};
function sg(o,w){const e=o.t+3*M;const v=[];for(let k=0;k<w;k++){const r=lr1(e-k*M);if(r!=null)v.push(r);}if(v.length<w*.7)return null;const m=v.reduce((s,x)=>s+x,0)/v.length;return Math.sqrt(v.reduce((s,x)=>s+(x-m)**2,0)/(v.length-1));}
const SW=R.map((o,i)=>E18[i]?Object.fromEntries([15,30,60,120,240].map(w=>[w,sg(o,w)])):null);
const cons=R.map((o,i)=>{const a=o.at[240];if(!a||!a.f||!E18[i])return false;const b=rule(a.pu,a);if(!b)return false;for(const w of [15,30,120,240]){const s=SW[i];if(!s[60]||!s[w])continue;const b2=rule(Phi(iPhi(a.pu)*s[60]/s[w]),a);if(!b2||b2.c!==b.c)return false;}return true;});
const VB={none:E18,
 'skip 23–01 UTC':E18.map((e,i)=>e&&utcW(i)?null:e),
 '2× consensus':E18.map((e,i)=>e&&cons[i]?{...e,pnl:e.pnl*2,mod:1}:e),
 'both':E18.map((e,i)=>!e?e:utcW(i)?null:cons[i]?{...e,pnl:e.pnl*2,mod:1}:e)};
report(VB,'(B) LEAD PACKAGE',A=>'',Date.UTC(2026,11,6,23,15));
const T7=Date.UTC(2026,11,6,23,15),fw=(t0,p)=>E18.filter((e,i)=>e&&R[i].t>=t0&&p(i));
console.log(`   since Dec 6 23:15 UTC: 23–01 UTC ${J(stat(fw(T7,utcW)))} vs rest ${J(stat(fw(T7,i=>!utcW(i))))}; consensus ${J(stat(fw(T7,i=>cons[i])))} vs non ${J(stat(fw(T7,i=>!cons[i])))}`);
console.log(`   all: 23–01 UTC ${J(stat(E18.filter((e,i)=>e&&utcW(i))))}; consensus ${J(stat(E18.filter((e,i)=>e&&cons[i])))} vs non ${J(stat(E18.filter((e,i)=>e&&!cons[i])))}`);
// ---------- (C) forward of open leads
const KM=fs.existsSync('lab/data/kxmin.json')?JSON.parse(fs.readFileSync('lab/data/kxmin.json')):{};
const askMin=(o,c,s1=180)=>{const k=KM[o.t];if(!k)return null;let m=null;for(const x of k){if(x[0]>s1||x[1]==null||x[2]==null)continue;const a=c?x[2]:100-x[1];if(a>0&&a<100)m=m==null?a:Math.min(m,a);}return m;};
const T8=Date.UTC(2026,11,8,12),T10=Date.UTC(2026,11,10,12),T11=Date.UTC(2026,11,11,12),T6=Date.UTC(2026,11,6,23,15),T14=Date.UTC(2026,11,14,11,15);
console.log(`\n(C) 18a since Dec 6 23:15 UTC ${st(E18.filter(e=>e&&e.t>=T6))}; since Dec 11 12:00 ${st(E18.filter(e=>e&&e.t>=T11))}; since Dec 14 11:15 ${st(E18.filter(e=>e&&e.t>=T14))}`);
const FWd=[];for(let i=0;i<n;i++){const e=E18[i],o=R[i];if(!e||e.t<T8||!o.at[120])continue;const da=e.ask-side(o.at[120],e.c);const mn=askMin(o,e.c);FWd.push({...e,da,dr:mn==null?null:e.ask-mn});}
console.log(`   run-up since Dec 8 12:00: ≤8¢ 2:00→4:00 ${st(FWd.filter(b=>b.da<=8))}; ≤15¢ from low ${st(FWd.filter(b=>b.dr!=null&&b.dr<=15))}; neither ${st(FWd.filter(b=>b.da>8&&!(b.dr!=null&&b.dr<=15)))}`);
const b500=(e,o)=>{const cm=C[o.t+180000];if(!cm)return null;const lo=Math.min(cm[4],o.strike),hi=Math.max(cm[4],o.strike);return Math.floor(hi/500)*500>lo;};
const P5=E18.map((e,i)=>e&&e.t>=T10?{...e,b:b500(e,R[i])}:null).filter(Boolean);
console.log(`   since Dec 10 12:00: $500 between ${st(P5.filter(b=>b.b))} vs none ${st(P5.filter(b=>b.b===false))}`);
const FL=JSON.parse(fs.readFileSync('lab/flowdata/minutes.json')).m;
const fwf=(t,a,b)=>{let bu=0,se=0,k=0;for(let m=a;m<b;m++){const x=FL[(t/1000)+m*60];if(!x)continue;bu+=x[0];se+=x[1];k++;}return k>=Math.max(1,(b-a)*.8)&&bu+se>0?(bu-se)/(bu+se):null;};
const F11=[];for(const e of E18){if(!e||e.t<T11)continue;const x=fwf(e.t,1,4);F11.push({...e,imb3:x==null?null:x*(e.c?1:-1)});}
console.log(`   since Dec 11 12:00: imb3<0 ${st(F11.filter(b=>b.imb3!=null&&b.imb3<0))} vs ≥0 ${st(F11.filter(b=>b.imb3!=null&&b.imb3>=0))}; no flow ${F11.filter(b=>b.imb3==null).length}`);
