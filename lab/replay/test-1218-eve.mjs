// Dec 18 evening. Two add-on families next to 18a (live BTC side), same-second minute closes (lab/data/kxfull.json + Coinbase), read uses seconds left − 40 (60-s settlement average).
// (A) VALUE BETS AT MINUTES NEVER TESTED: 1:00 and 9:00, 11:00–14:00, EITHER side (so also the cheap side just before a late flip): read ≥ ask + fee + m.
//     Bands 3–25 / 25–75 / 75–90 / 90–97¢ × m 0/3/6/10.
// (B) AFTER A COLLAPSE (calls that turn): the 4:00 favourite (75–93¢) is later priced ≤ X¢ (first minute 5:00 → end). Follow (buy the new favourite) or fade (buy the old one back),
//     with or without our read on that side. X 50/40/30/20 × end 8:00/10:00/13:00.
// Δ = the leg's own profit per round (taker fee), at the quoted ask and at ask + 1¢. Expanding walk-forward over quarters. Null: winners redrawn from Kalshi's own price (no edge).
import fs from 'fs';import {R,feeP} from './sim.mjs';import {pUp} from './lib.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json')),K=JSON.parse(fs.readFileSync('lab/data/kxfull.json')),M=6e4,n=R.length,q=i=>Math.floor(n*i/4);
const f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/n;return{m,n,se:n>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n):0};};
const sh=v=>`${f(v.m)}±${v.se.toFixed(3)} (${(v.m/(v.se||1)).toFixed(1)} SE)`;
const r18=a=>{if(!a||!a.f||a.ya==null||a.na==null)return null;const c=a.pu>=.5?1:0,k=c?a.ya:a.na,p=Math.max(a.pu,1-a.pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=a.ya>=a.na?1:0,g=v?a.ya:a.na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
const sg=t=>{const v=[];for(let i=0;i<60;i++){const a=C[t-M-i*M],b=C[t-2*M-i*M];if(a&&b)v.push(Math.log(a[4]/b[4])**2);}return v.length<40?null:Math.sqrt(v.reduce((s,x)=>s+x,0)/v.length/60);};
const X=R.map(o=>{const at={};for(const x of K[o.t]||[]){const s=x[0];if(s<60||s>840||s%60)continue;const b=x[1],a=x[2],w=C[o.t+s*1e3-M],g=sg(o.t+s*1e3);if(a==null||b==null||a>=100||b<=0||a-b>6||!w||!g)continue;at[s]={ya:a,na:100-b,p:pUp(w[4],o.strike,860-s,g)};}return{o,at,z:r18(o.at[240])};});
const leg=(x,c,k,s)=>({c,k,s,mid:c?(x.at[s].ya+100-x.at[s].na)/2:(x.at[s].na+100-x.at[s].ya)/2,won:c===x.o.up});
const pnl=(l,sl=0,won=l.won)=>{const k=Math.min(99,l.k+sl);return(won?100-k:-k)-feeP(k);};
const base=X.map(x=>x.z?(x.z.c===x.o.up?100-x.z.k:-x.z.k)-feeP(x.z.k):0),B=base.filter((_,i)=>X[i].z);
console.log(n,'rounds',new Date(R[0].t).toISOString().slice(0,16),'→',new Date(R[n-1].t).toISOString().slice(0,16),'| 18a',B.length,'bets',f(ms(B).m,1)+'±'+ms(B).se.toFixed(1));
console.log('read vs Kalshi log-loss by minute');const cl=p=>Math.min(.995,Math.max(.005,p)),ll=(p,y)=>-Math.log(y?cl(p):1-cl(p));
for(const s of[60,120,240,540,660,720,780,840]){const A=X.filter(x=>x.at[s]);console.log(`   ${s/60}:00 n${A.length} Kalshi ${ms(A.map(x=>ll((x.at[s].ya+100-x.at[s].na)/200,x.o.up))).m.toFixed(4)} read ${ms(A.map(x=>ll(x.at[s].p,x.o.up))).m.toFixed(4)}`);}
function rep(T,V){const ks=Object.keys(V),d=(k,a,b,sl)=>V[k].slice(a,b).map(l=>l?pnl(l,sl):0);console.log(`\n${T}: ${ks.length} settings`);
 for(const sl of[0,1]){const rows=ks.map(k=>({k,w:ms(d(k,0,n,sl)),L:V[k].filter(Boolean)})).sort((a,b)=>b.w.m/(b.w.se||1)-a.w.m/(a.w.se||1));
  console.log(` ask +${sl}¢: ${rows.filter(r=>r.w.m>0).length} positive`);for(const r of rows.slice(0,sl?3:8).concat(sl?[]:rows.slice(-3)))console.log(`   ${r.k.padEnd(40)} ${sh(r.w).padEnd(30)} Q ${[0,1,2,3].map(i=>f(ms(d(r.k,q(i),q(i+1),sl)).m,2)).join('/')} | ${r.L.length} bets at ${ms(r.L.map(l=>l.k)).m.toFixed(1)}¢ won ${(r.L.filter(l=>l.won).length/(r.L.length||1)*100).toFixed(1)}%, ${f(ms(r.L.map(l=>pnl(l,sl))).m,1)}±${ms(r.L.map(l=>pnl(l,sl))).se.toFixed(1)}¢/ct`);
  const pool=[],pk=[];let tb=0;for(let i=1;i<4;i++){let b=null,bv=0;for(const k of ks){if(V[k].slice(0,q(i)).filter(Boolean).length<15)continue;const m=ms(d(k,0,q(i),sl)).m;if(m>bv){bv=m;b=k;}}pk.push(b||'none');if(b){pool.push(...d(b,q(i),q(i+1),sl));tb+=V[b].slice(q(i),q(i+1)).filter(Boolean).length;}else pool.push(...Array(q(i+1)-q(i)).fill(0));}
  console.log(`   WF: ${pk.join(' → ')}: ${sh(ms(pool))} ¢/round, ${tb} test bets; newest 25% ${sh(ms(pool.slice(-(q(4)-q(3)))))}`);}
 // null: redraw winners at Kalshi's mid, independently per leg
 const best=Math.max(...ks.filter(k=>V[k].filter(Boolean).length>=30).map(k=>{const w=ms(d(k,0,n,0));return w.m/(w.se||1);}));let h=0;const N=200;for(let j=0;j<N;j++){let mx=-9;const u=X.map(()=>Math.random());for(const k of ks){const L=V[k];let c=0,s=0,s2=0;L.forEach((l,i)=>{if(!l)return;const y=pnl(l,0,(l.c?u[i]:1-u[i])<l.mid/100);c++;s+=y;s2+=y*y;});if(c<30)continue;const m=s/n,se=Math.sqrt((s2/n-m*m)/n);mx=Math.max(mx,m/se);}if(mx>=best)h++;}
 console.log(`   best of all settings ${best.toFixed(1)} SE; a no-edge null reaches that ${(h/N*100).toFixed(0)}% of the time`);}
const A={};for(const s of[60,540,660,720,780,840])for(const[lo,hi]of[[3,25],[26,74],[75,90],[91,97]])for(const m of[0,3,6,10])A[`${s/60}:00 ${lo}–${hi}¢ read ≥ +${m}`]=X.map(x=>{const a=x.at[s];if(!a)return null;for(const c of[1,0]){const k=c?a.ya:a.na,p=(c?a.p:1-a.p)*100;if(k>=lo&&k<=hi&&p>=k+feeP(k)+m)return leg(x,c,k,s);}return null;});
rep('(A) value bets at untested minutes',A);
const col=(x,T,end)=>{const a=x.at[240];if(!a)return null;const v=a.ya>=a.na?1:0,k=v?a.ya:a.na;if(k<75||k>93)return null;for(let s=300;s<=end;s+=60){const b=x.at[s];if(!b)continue;const m=v?(b.ya+100-b.na)/2:(b.na+100-b.ya)/2;if(m<=T)return{s,v};}return null;};
const mkB=(g)=>{const V={};for(const T of[50,40,30,20])for(const end of[480,600,780])for(const dir of['follow','fade'])for(const rd of[0,1])V[`≤${T}¢ by ${end/60}:00 ${dir}${rd?' + read':''}`]=X.map(x=>{if(!g(x))return null;const e=col(x,T,end);if(!e)return null;const c=dir==='fade'?e.v:1-e.v,b=x.at[e.s],k=c?b.ya:b.na;if(k<2||k>97)return null;if(rd&&(c?b.p:1-b.p)*100<k+feeP(k))return null;return leg(x,c,k,e.s);});return V;};
rep('(B) after a collapse, every 75–93¢ favourite',mkB(()=>true));rep('(B2) after a collapse, only where 18a bet',mkB(x=>x.z));
