// Dec 19 evening (A). OPENING SECONDS: the strike (BRTI 60-s average before the open) is fixed at 0:00 but BTC is already somewhere else. Does Kalshi's young book
// price that gap within 10/20/30 s? Read = pUp(Binance last second ÷ Binance's own 60-s average before the open, 900 − s − 40 s left, σ of the last 60 Coinbase minutes).
// Decision on the last real taker buy of that side in the 5 s before s; fill = first real taker buy of our side ≥ 1 s later (within 5 s). Fee 0.07·P·(1−P).
//   value   either side with read ≥ price + fee + m (m 0/1/2/3/5);   gap   buy the side BTC already moved to when |distance| ≥ z vol units, whatever the price;
//   fade    the other side of that.   An ADD-ON next to 18a (its own profit per round). Expanding walk-forward on quarters; null = winners redrawn at Kalshi's own price.
// Usage: node lab/replay/test-1219-eve.mjs <openwin.json>
import fs from 'fs';import {R,feeP} from './sim.mjs';import {pUp} from './lib.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),C=J('lab/data/candles.json'),T=J('lab/data/open-trades.json'),W=J(process.argv[2]),M=6e4,S=[10,20,30];
const f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/n;return{m,n,se:n>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n):0};};
const sh=v=>`${f(v.m)}±${v.se.toFixed(3)} (${(v.m/(v.se||1)).toFixed(1)} SE)`;
const sg=t=>{let v=0,c=0;for(let i=0;i<60;i++){const a=C[t-M-i*M],b=C[t-2*M-i*M];if(a&&b){v+=Math.log(a[4]/b[4])**2;c++;}}return c<40?null:Math.sqrt(v/c/60);};
const X=R.map(o=>{const w=W[o.t/1e3],tr=T[o.t],g=sg(o.t);if(!w||!tr||!tr.length||!g)return null;const at={};
 for(const s of S){const p=w[1][s];if(!p)continue;const last=c=>{let z=null;for(const x of tr){if(x[0]>=s*1e3)break;if(x[0]>=(s-5)*1e3&&x[2]===c)z=x;}return z?(c?z[1]:100-z[1]):null;},nx=c=>{const z=tr.find(x=>x[0]>=(s+1)*1e3&&x[0]<(s+6)*1e3&&x[2]===c);return z?(c?z[1]:100-z[1]):null;};
  const u=last(1),d=last(0);if(u==null||d==null)continue;at[s]={px:[d,u],fill:[nx(0),nx(1)],mid:(u+100-d)/2,p:pUp(p,w[0],860-s,g),z:Math.log(p/w[0])/(g*Math.sqrt(860-s))};}
 return{t:o.t,up:o.up,at};}).filter(Boolean),n=X.length,q=i=>Math.floor(n*i/4);
console.log(n,'rounds',new Date(X[0].t).toISOString().slice(0,16),'→',new Date(X[n-1].t).toISOString().slice(0,16));
const cl=p=>Math.min(.99,Math.max(.01,p)),ll=(p,y)=>-Math.log(y?cl(p):1-cl(p));
for(const s of S){const A=X.filter(x=>x.at[s]),d=ms(A.map(x=>ll(x.at[s].mid/100,x.up)-ll(x.at[s].p,x.up)));console.log(`   0:${s} n${A.length} log-loss Kalshi ${ms(A.map(x=>ll(x.at[s].mid/100,x.up))).m.toFixed(4)} read ${ms(A.map(x=>ll(x.at[s].p,x.up))).m.toFixed(4)} gain ×1000 ${f(d.m*1e3,1)}±${(d.se*1e3).toFixed(1)} | favourite right ${(ms(A.map(x=>(x.at[s].mid>=50)===!!x.up?1:0)).m*100).toFixed(1)}% read right ${(ms(A.map(x=>(x.at[s].p>=.5)===!!x.up?1:0)).m*100).toFixed(1)}% | mean |read−mid| ${ms(A.map(x=>Math.abs(x.at[s].p*100-x.at[s].mid))).m.toFixed(1)}¢ | buy cost over mid ${f(ms(A.flatMap(x=>[x.at[s].px[1]-x.at[s].mid,x.at[s].px[0]-100+x.at[s].mid])).m,2)}`);}
const leg=(x,s,c)=>{const a=x.at[s],k=a.fill[c];return k==null||k<3||k>97?null:{k,c,mid:c?a.mid:100-a.mid,won:c===x.up};},pnl=(l,w=l.won)=>(w?100-l.k:-l.k)-feeP(l.k),V={};
for(const s of S){for(const m of[0,1,2,3,5])V[`0:${s} value ≥+${m}`]=X.map(x=>{const a=x.at[s];if(!a)return null;for(const c of[1,0]){const k=a.px[c];if((c?a.p:1-a.p)*100>=k+feeP(k)+m)return leg(x,s,c);}return null;});
 for(const z of[0,.1,.2,.3])for(const d of['gap','fade'])V[`0:${s} ${d} z≥${z}`]=X.map(x=>{const a=x.at[s];if(!a||Math.abs(a.z)<z)return null;const c=a.z>0?1:0;return leg(x,s,d==='gap'?c:1-c);});}
const ks=Object.keys(V),D=(k,a,b)=>V[k].slice(a,b).map(l=>l?pnl(l):0),rows=ks.map(k=>({k,w:ms(D(k,0,n)),L:V[k].filter(Boolean)})).sort((a,b)=>b.w.m/(b.w.se||1)-a.w.m/(a.w.se||1));
console.log(`${ks.length} settings, ${rows.filter(r=>r.w.m>0).length} positive`);const pr=r=>{const v=ms(r.L.map(l=>pnl(l)));console.log(`   ${r.k.padEnd(20)} ${sh(r.w).padEnd(28)} Q ${[0,1,2,3].map(i=>f(ms(D(r.k,q(i),q(i+1))).m,2)).join('/')} | ${v.n} bets at ${ms(r.L.map(l=>l.k)).m.toFixed(1)}¢ won ${(r.L.filter(l=>l.won).length/(v.n||1)*100).toFixed(1)}% ${f(v.m,1)}±${v.se.toFixed(1)}¢/ct`);};rows.slice(0,8).concat(rows.slice(-3)).forEach(pr);
console.log('   value rules:');rows.filter(r=>r.k.includes('value')).forEach(pr);
const wf=K=>{const pool=[],pk=[];let tb=0;for(let i=1;i<4;i++){let b=null,bv=0;for(const k of K){const m=ms(D(k,0,q(i))).m;if(m>bv){bv=m;b=k;}}pk.push(b||'none');if(b){pool.push(...D(b,q(i),q(i+1)));tb+=V[b].slice(q(i),q(i+1)).filter(Boolean).length;}else pool.push(...Array(q(i+1)-q(i)).fill(0));}return`${pk.join(' → ')}: ${sh(ms(pool))} ¢/round, ${tb} test bets; newest 25% ${sh(ms(pool.slice(-(n-q(3)))))}`;};
console.log('   WF all:',wf(ks));console.log('   WF value only:',wf(ks.filter(k=>k.includes('value'))));
const best=rows[0].w.m/rows[0].w.se;let h=0;const N=300;for(let j=0;j<N;j++){const u=X.map(()=>Math.random()*100);let mx=-9;for(const k of ks){const w=ms(V[k].map((l,i)=>l?pnl(l,(l.c?u[i]:100-u[i])<l.mid):0));mx=Math.max(mx,w.m/(w.se||1));}if(mx>=best)h++;}console.log(`   best ${best.toFixed(1)} SE; no-edge null reaches it ${(h/N*100).toFixed(0)}% of the time`);
