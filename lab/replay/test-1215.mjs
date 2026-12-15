// Dec 15 morning. Live = 2026-12-11b (BTC side = 2026-11-18a: 4:00 lock, 75–90¢ band with read ≥ ask+fee+3, + 91–93¢ read-agreeing
// favourite add-on, all hours). BTC rounds rebuilt from Kalshi's public API (lab/kxrebuild/dlpar2 + tokhist + tofull) + Coinbase candles.
// (A) EARLY LOCK ON A BIG EDGE (entry price paid): bet already at 2:00 / 3:00 when the read clears ask+fee by a LARGER margin
//     (5/8/12/16) in a band (60–90, 65–90, 70–90, 75–90); every other round is left to 18a at 4:00. One bet per round.
// (B) LATE STRONG-FAVOURITE ADD-ON (which rounds get bet): where 18a made no bet, buy the favourite at 5:00…13:00 when its ask first sits
//     in 91–93 / 94–96 / 97–98 / 91–96 / 94–98¢ at that minute and the read agrees (or read ≥ ask+fee). Minute quotes from kxmin.json,
//     ask +0 and +1¢ slippage (decisions use the +1¢ version).
// (C) Forward of open leads, same cut dates as test-1214-eve.mjs.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';import {pUp} from './lib.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json')),KM=JSON.parse(fs.readFileSync('lab/data/kxmin.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),M=60000,L=Math.log;
const ms=d=>{if(!d.length)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0,n:d.length};};
const side=(a,c)=>c?a.ya:a.na,n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)];
const Phi=x=>{const t=1/(1+.2316419*Math.abs(x)),d=.3989423*Math.exp(-x*x/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-p:p;};
const iPhi=p=>{p=Math.min(.9999,Math.max(.0001,p));let lo=-6,hi=6;for(let k=0;k<60;k++){const m=(lo+hi)/2;if(Phi(m)<p)lo=m;else hi=m;}return(lo+hi)/2;};
function rule(pu,a,m=3,lo=75,hi=90){if(pu==null||a.ya==null||a.na==null)return null;const c=pu>=.5?1:0,ask=side(a,c);if(ask<lo||ask>hi)return null;
 const e=Math.max(pu,1-pu)*100-ask-feeP(ask);if(e<m)return null;return{c,ask,part:'band'};}
function fav9193(o,a,pu){if(a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<91||ask>93)return null;if(pu!=null&&(pu>=.5?1:0)!==c)return null;return{c,ask,part:'add'};}
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,o,c:b.c,ask:b.ask,part:b.part,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const E18=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;return mk(o,rule(a.pu,a)||fav9193(o,a,a.pu));});
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
const st=A=>J(stat(A.filter(Boolean)));
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,16)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${st(E18)} (band ${st(E18.filter(e=>e&&e.part==='band'))}, add ${st(E18.filter(e=>e&&e.part==='add'))})`);
for(let q=0;q<4;q++){const[a,b]=Qs(q);console.log(`   Q${q+1} ${new Date(R[a].t).toISOString().slice(5,10)} 18a ${st(E18.slice(a,b))}`);}
function report(V,title,top){
 const ks=Object.keys(V).slice(1),row=k=>{const A=V[k],d=ms(DD(A,E18,0,n)),q=[0,1,2,3].map(i=>{const[a,b]=Qs(i);return f(ms(DD(A,E18,a,b)).m,2);}).join('/');
  const ch=A.filter(e=>e&&e.mod);return{k,d,s:`   ${k.padEnd(30)} ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) | ${q} | changed bets ${st(ch)}`};};
 const rows=ks.map(row),pos=rows.filter(r=>r.d.m>0).length;
 console.log(`\n${title}: ${ks.length} settings, ${pos} positive whole-sample (Δ ¢/round vs 18a | quarters | changed bets)`);
 (top?rows.slice().sort((a,b)=>b.d.m/(b.d.se||1)-a.d.m/(a.d.se||1)).slice(0,top):rows).forEach(r=>console.log(r.s));
 const pooled=[],picks=[],tb=[];let nq=null;for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);let best='none',bv=0;for(const k of Object.keys(V)){const v=ms(DD(V[k],E18,0,a)).m;if(v>bv){bv=v;best=k;}}
  picks.push(`Q${qq+1} ${best}`);const d=DD(V[best],E18,a,b);pooled.push(...d);tb.push(...V[best].slice(a,b).filter(e=>e&&e.mod));if(qq===3)nq=ms(d);}
 const p=ms(pooled);console.log(`   WF: ${picks.join(', ')} → ${f(p.m)}±${p.se.toFixed(3)} (${(p.m/(p.se||1)).toFixed(1)} SE); changed test bets ${st(tb)}; newest 25% ${f(nq.m)}±${nq.se.toFixed(3)}`);}
// ---------- (A) early lock on a big edge
const VA={none:E18};
for(const T of [[120],[180],[120,180]])for(const lo of [60,65,70,75])for(const m of [5,8,12,16])
 VA[`${T.map(s=>s/60+':00').join('+')} ${lo}–90 m${m}`]=R.map((o,i)=>{for(const s of T){const a=o.at[s];if(!a||!a.f)continue;const b=rule(a.pu,a,m,lo,90);if(b)return{...mk(o,b),mod:1};}return E18[i];});
report(VA,'(A) EARLY LOCK ON A BIG EDGE',16);
{ // price actually saved: same-side rounds bet early AND by 18a
 for(const k of ['2:00 75–90 m8','3:00 75–90 m8','2:00+3:00 70–90 m8']){const both=[],only=[],lostSide=[];VA[k].forEach((e,i)=>{if(!e||!e.mod)return;const z=E18[i];if(z&&z.c===e.c)both.push({sv:z.ask-e.ask});else if(z)lostSide.push(e);else only.push(e);});
  console.log(`   ${k}: same side as 18a ${both.length}, price saved ${f(ms(both.map(x=>x.sv)).m,1)}¢±${ms(both.map(x=>x.sv)).se.toFixed(1)}; early only (18a skips at 4:00) ${st(only)}; opposite side ${lostSide.length}`);}}
// ---------- (B) late strong-favourite add-on
const quote=(o,s)=>{const k=KM[o.t];if(!k)return null;let q=null;for(const x of k)if(x[0]<=s&&x[1]!=null&&x[2]!=null)q=x;if(!q||s-q[0]>60||q[2]<=0||q[2]>=100||q[1]<=0)return null;return{ya:q[2],na:100-q[1]};};
const readAt=(o,s)=>{const cm=C[o.t+s*1000-M];if(!cm)return null;const p=[];for(let i=60;i>=0;i--){const x=C[o.t+s*1000-M-i*M];if(x)p.push(x[4]);}if(p.length<40)return null;let v=0;for(let i=1;i<p.length;i++){const z=L(p[i]/p[i-1]);v+=z*z;}return pUp(cm[4],o.strike,900-s,Math.sqrt(v/(p.length-1)/60));};
{let d=0,k=0;for(const o of R){const a=o.at[480];if(!a)continue;const p=readAt(o,480);if(p==null)continue;d+=Math.abs(p-a.pu);k++;}console.log(`\n(B) sanity: minute read vs stored 8:00 read mean |Δ| ${(d/k).toFixed(4)} (${k})`);}
const MIN=[300,360,420,480,540,600,660,720,780],Z=Object.fromEntries(MIN.map(s=>[s,R.map(o=>{const q=quote(o,s);if(!q)return null;const pu=readAt(o,s);if(pu==null)return null;const c=q.ya>=q.na?1:0;return{c,ask:side(q,c),pc:c?pu:1-pu};})]));
const BANDS=[[91,93],[94,96],[97,98],[91,96],[94,98]];
for(const sl of [0,1]){const VB={none:E18};
 for(const s of MIN)for(const[lo,hi]of BANDS)for(const g of ['agree','value'])VB[`${s/60}:00 ${lo}–${hi} ${g}`]=R.map((o,i)=>{if(E18[i])return E18[i];const z=Z[s][i];if(!z||z.ask<lo||z.ask>hi)return null;
   if(z.pc<.5)return null;if(g==='value'&&z.pc*100<z.ask+feeP(z.ask))return null;return{...mk(o,{c:z.c,ask:Math.min(99,z.ask+sl),part:'late'}),mod:1};});
 report(VB,`(B) LATE STRONG-FAVOURITE ADD-ON, ask +${sl}¢`,14);}
console.log('   calibration of late favourites (all rounds, snapshot ask, no slippage), win% vs ask, ¢/ct after fee:');
for(const s of MIN)console.log(`   ${(s/60+':00').padEnd(6)} `+BANDS.slice(0,3).map(([lo,hi])=>{const A=R.map((o,i)=>{const z=Z[s][i];return z&&z.ask>=lo&&z.ask<=hi?mk(o,z):null;}).filter(Boolean);const x=stat(A);const w=A.filter(e=>e.won).length/(A.length||1)*100,av=A.reduce((q,e)=>q+e.ask,0)/(A.length||1);return`${lo}–${hi}: n${x.n} won ${w.toFixed(1)} at ${av.toFixed(1)} ${f(ms(A.map(e=>e.pnl)).m,2)}±${ms(A.map(e=>e.pnl)).se.toFixed(2)}`;}).join(' | '));
// ---------- (C) forward of open leads
const lr1=t=>{const c=C[t],p=C[t-M];return c&&p?L(c[4]/p[4]):null;};
const utcW=i=>{const h=new Date(R[i].t).getUTCHours();return h===23||h===0;};
function sg(o,w){const e=o.t+3*M;const v=[];for(let k=0;k<w;k++){const r=lr1(e-k*M);if(r!=null)v.push(r);}if(v.length<w*.7)return null;const m=v.reduce((s,x)=>s+x,0)/v.length;return Math.sqrt(v.reduce((s,x)=>s+(x-m)**2,0)/(v.length-1));}
const cons=R.map((o,i)=>{const a=o.at[240];if(!a||!a.f||!E18[i])return false;const b=rule(a.pu,a);if(!b)return false;const s60=sg(o,60);for(const w of [15,30,120,240]){const s=sg(o,w);if(!s60||!s)continue;const b2=rule(Phi(iPhi(a.pu)*s60/s),a);if(!b2||b2.c!==b.c)return false;}return true;});
const T6=Date.UTC(2026,11,6,23,15),T8=Date.UTC(2026,11,8,12),T10=Date.UTC(2026,11,10,12),T11=Date.UTC(2026,11,11,12),T14=Date.UTC(2026,11,14,23,15);
const fw=(t0,p)=>E18.filter((e,i)=>e&&R[i].t>=t0&&p(i));
console.log(`\n(C) 18a since Dec 6 23:15 UTC ${st(fw(T6,()=>1))}; since Dec 11 12:00 ${st(fw(T11,()=>1))}; since Dec 14 23:15 ${st(fw(T14,()=>1))}`);
console.log(`   since Dec 6 23:15: 23–01 UTC ${st(fw(T6,utcW))} vs rest ${st(fw(T6,i=>!utcW(i)))}; consensus ${st(fw(T6,i=>cons[i]))} vs non ${st(fw(T6,i=>!cons[i]))}`);
const askMin=(o,c,s1=180)=>{const k=KM[o.t];if(!k)return null;let m=null;for(const x of k){if(x[0]>s1||x[1]==null||x[2]==null)continue;const a=c?x[2]:100-x[1];if(a>0&&a<100)m=m==null?a:Math.min(m,a);}return m;};
const F8=[];for(let i=0;i<n;i++){const e=E18[i],o=R[i];if(!e||e.t<T8||!o.at[120])continue;const mn=askMin(o,e.c);F8.push({...e,da:e.ask-side(o.at[120],e.c),dr:mn==null?null:e.ask-mn});}
console.log(`   run-up since Dec 8 12:00: ≤8¢ 2:00→4:00 ${st(F8.filter(b=>b.da<=8))}; ≤15¢ from low ${st(F8.filter(b=>b.dr!=null&&b.dr<=15))}; neither ${st(F8.filter(b=>b.da>8&&!(b.dr!=null&&b.dr<=15)))}`);
const b500=o=>{const cm=C[o.t+180000];if(!cm)return null;const lo=Math.min(cm[4],o.strike),hi=Math.max(cm[4],o.strike);return Math.floor(hi/500)*500>lo;};
console.log(`   since Dec 10 12:00: $500 between ${st(fw(T10,i=>b500(R[i])===true))} vs none ${st(fw(T10,i=>b500(R[i])===false))}`);
const FL=JSON.parse(fs.readFileSync('lab/flowdata/minutes.json')).m;
const imb=e=>{let bu=0,se=0,k=0;for(let m=1;m<4;m++){const x=FL[(e.t/1000)+m*60];if(!x)continue;bu+=x[0];se+=x[1];k++;}return k>=3&&bu+se>0?(bu-se)/(bu+se)*(e.c?1:-1):null;};
const F11=fw(T11,()=>1).map(e=>({...e,x:imb(e)}));
console.log(`   since Dec 11 12:00: imb3<0 ${st(F11.filter(b=>b.x!=null&&b.x<0))} vs ≥0 ${st(F11.filter(b=>b.x!=null&&b.x>=0))}; no flow ${F11.filter(b=>b.x==null).length}`);
