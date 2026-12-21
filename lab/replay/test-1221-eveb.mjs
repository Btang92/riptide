// Dec 21 evening, follow-up to test-1221-eve.mjs: the two pockets that looked best, checked more broadly on searched (Oct 20–Dec 20) and UNTOUCHED (Sep 21–Oct 19) rounds.
// (1) BTC net of ETH since the open: one-input model on Kalshi's 4:00 mid, slope and log-loss gain of the frozen searched fit on untouched rounds; bets on its edge.
// (2) Coinbase premium 15-min mean minus 24-h mean, signed toward the side: every 60–93¢ favourite and 18a bets by fixed thirds (cut points from searched 18a bets); per-contract gap high vs rest.
// Usage: node lab/replay/test-1221-eveb.mjs   (features from premfeat.mjs)
import fs from 'fs';import {R,feeP} from './sim.mjs';import {pUp} from './lib.mjs';import {C,feat} from './premfeat.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),M=6e4;
const f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/n;return{m,n,se:n>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n):0};};
const sh=v=>`${f(v.m)}±${v.se.toFixed(3)} (${(v.m/(v.se||1)).toFixed(1)} SE)`,st=A=>{const b=A.filter(Boolean),v=ms(b.map(x=>x.pnl));return`${v.n} ${f(v.m,1)}±${v.se.toFixed(1)}¢`;};
const r18=a=>{const c=a.pu>=.5?1:0,k=c?a.ya:a.na,p=Math.max(a.pu,1-a.pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=a.ya>=a.na?1:0,g=v?a.ya:a.na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
const read=(t,strike)=>{const c=C[t+180e3];if(!c)return null;let v=0,k=0;for(let i=0;i<60;i++){const a=C[t+180e3-i*M],b=C[t+180e3-(i+1)*M];if(a&&b){v+=Math.log(a[4]/b[4])**2;k++;}}return k<40?null:pUp(c[4],strike,660,Math.sqrt(v/k/60));};
const bet=(o,z)=>z?{...z,pnl:(z.c===o.up?100-z.k:-z.k)-feeP(z.k)}:null;
const ok=a=>a&&a.ya>0&&a.na>0&&a.ya<100&&a.na<100;
const S=R.filter(o=>ok(o.at[240])&&o.at[240].f).map(o=>({t:o.t,up:o.up,a:o.at[240]})),H=J('lab/data/khist-server.json').filter(r=>r.start<R[0].t&&ok(r.cps?.[240])&&r.up!=null).map(r=>({t:r.start,up:r.up,a:{ya:r.cps[240].ya,na:r.cps[240].na,pu:read(r.start,r.strike)}})).filter(o=>o.a.pu!=null);
for(const L of[S,H])for(const o of L){o.z=feat(o.t);o.mid=(o.a.ya+100-o.a.na)/200;o.b=bet(o,r18(o.a));const c=o.a.ya>=o.a.na?1:0,k=c?o.a.ya:o.a.na;o.fav=k>=60&&k<=93?bet(o,{c,k}):null;}
const SS=S.filter(o=>o.z),HH=H.filter(o=>o.z);
const cl=p=>Math.min(.99,Math.max(.01,p)),lg=p=>Math.log(cl(p)/(1-cl(p))),sg=z=>1/(1+Math.exp(-z)),ll=(p,y)=>-Math.log(y?cl(p):1-cl(p));
const fit=(L,k,lam=1)=>{const sd=Math.sqrt(ms(L.map(o=>o.z[k]**2)).m);let w=0,Hh;for(let i=0;i<8;i++){let g=-lam*w;Hh=lam;for(const o of L){const x=o.z[k]/sd,p=sg(lg(o.mid)+w*x);g+=x*(o.up-p);Hh+=p*(1-p)*x*x;}w+=g/Hh;}return{w,se:1/Math.sqrt(Hh),p:o=>sg(lg(o.mid)+w*o.z[k]/sd)};};
console.log('searched',SS.length,'| untouched',HH.length);
const k1='BTC net of ETH',a=fit(SS,k1),b=fit(HH,k1),g=ms(HH.map(o=>ll(o.mid,o.up)-ll(a.p(o),o.up)));
console.log(`(1) ${k1}: searched slope ${f(a.w)} (${f(a.w/a.se,1)} SE) | untouched slope ${f(b.w)} (${f(b.w/b.se,1)} SE), frozen log-loss gain ×1000 ${f(g.m*1e3,2)}±${(g.se*1e3).toFixed(2)}`);
const pick=(o,p,lo,m)=>{for(const c of[1,0]){const k=c?o.a.ya:o.a.na;if(k>=lo&&k<=93&&(c?p:1-p)*100>=k+feeP(k)+m)return bet(o,{c,k});}return null;};
for(const lo of[10,60])for(const m of[0,1,2,4]){const q=[0,1,2,3,4].map(i=>Math.floor(SS.length*i/4)),A=[];for(let j=1;j<4;j++){const F=fit(SS.slice(0,q[j]),k1,30);for(const o of SS.slice(q[j],q[j+1]))if(!o.b)A.push(pick(o,F.p(o),lo,m));}console.log(`   added bets ${lo}–93¢ m${m}: WF folds 2–4 ${st(A)} || untouched frozen ${st(HH.filter(o=>!o.b).map(o=>pick(o,a.p(o),lo,m)))}`);}
const k2='prem 15m − 24h',sv=o=>(o.a.pu>=.5?1:-1)*o.z[k2],fv=o=>(o.a.ya>=o.a.na?1:-1)*o.z[k2];
const v=SS.filter(o=>o.b).map(sv).sort((x,y)=>x-y),t1=v[Math.floor(v.length/3)],t2=v[Math.floor(2*v.length/3)],tt=x=>x<t1?0:x<t2?1:2;
console.log(`\n(2) ${k2} toward our side, cut points ${f(t1,2)} / ${f(t2,2)} bps (low / mid / high)`);
for(const[nm,L]of[['searched',SS],['untouched',HH]]){const B=[0,1,2].map(g=>L.filter(o=>o.b&&tt(sv(o))===g).map(o=>o.b)),Fv=[0,1,2].map(g=>L.filter(o=>o.fav&&tt(fv(o))===g).map(o=>o.fav)),F75=[0,1,2].map(g=>L.filter(o=>o.fav&&o.fav.k>=75&&o.fav.k<=90&&tt(fv(o))===g).map(o=>o.fav));
 const gap=A=>{const h=ms(A[2].map(x=>x.pnl)),r=ms([...A[0],...A[1]].map(x=>x.pnl));return`high−rest ${f(h.m-r.m,1)}±${Math.sqrt(h.se**2+r.se**2).toFixed(1)}`;};
 console.log(`  ${nm.padEnd(9)} 18a ${B.map(st).join(' / ')} (${gap(B)}) | all 60–93¢ favs ${Fv.map(st).join(' / ')} (${gap(Fv)}) | 75–90¢ favs ${F75.map(st).join(' / ')} (${gap(F75)})`);}
const halves=L=>{const h=Math.floor(L.length/2);return[L.slice(0,h),L.slice(h)];};
for(const[nm,L]of[['searched',SS],['untouched',HH]])for(const[i,P]of halves(L).entries()){const B=[0,1,2].map(g=>P.filter(o=>o.b&&tt(sv(o))===g).map(o=>o.b));console.log(`  ${nm} half ${i+1}: 18a ${B.map(st).join(' / ')}`);}
