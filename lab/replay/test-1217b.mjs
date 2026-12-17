// Dec 17 morning (D). WHAT A FIXED SERVER WOULD EARN: the replay's 18a bet at exactly 4:00 (same-second BTC and Kalshi), but filled at REAL trades
// L seconds later (lab/kslag/locktrades.mjs), instead of at the quoted minute-close ask. Is the replay's profit itself reachable?
// (E) WAIT as a rule on this larger, independent-price set: fill at 4:00 + w. (F) margin/limit at 4:00: only take the fill if it is <= ask + x.
import fs from 'fs';import {R} from './sim.mjs';import {fee,ms,f,st,rule} from './test-1215-eve.mjs';
const W=JSON.parse(fs.readFileSync('lab/data/lock-trades.json')),n=R.length,Q=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)];
const X=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;const z=rule(a.pu,a.ya,a.na);if(!z)return null;return{...z,won:z.c===o.up,t:o.t,T:W[o.t]||[]};});
console.log(`${n} rounds, ${X.filter(Boolean).length} 18a bets, with trades ${X.filter(x=>x?.T.length).length}; ${new Date(R[0].t).toISOString().slice(0,16)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}`);
const mk=(k,won)=>k==null?null:{k,won,pnl:(won?100-k:-k)-fee(k)};
const nx=(x,s,w=20)=>{const z=x.T.find(t=>t[0]>=s*1e3&&t[0]<(s+w)*1e3&&t[2]===x.c);return z?(x.c?z[1]:100-z[1]):null;};
const ok=x=>x&&nx(x,1)!=null;const quoted=X.map(x=>ok(x)?mk(x.k,x.won):null);console.log('quoted minute-close ask',st(quoted));
const V={};for(const s of[0,1,2,3,5,10,20,30,40])V['fill at 4:00+'+s+'s']=X.map(x=>ok(x)?mk(nx(x,s),x.won):null);
const base=V['fill at 4:00+1s'];for(const c of[0,1,2,3,5])V['+1s, only if ≤ ask+'+c]=X.map(x=>ok(x)&&nx(x,1)<=x.k+c?mk(nx(x,1),x.won):null);
for(const m of[0,1,2,3])V['+1s, rule re-checked on real price, margin '+m]=X.map((x,i)=>{if(!ok(x))return null;const k=nx(x,1),a=R[i].at[240],p=Math.max(a.pu,1-a.pu)*100;return(k<=90.5&&p-k-fee(k)>=m)||(k>90.5&&k<=93.5&&x.k>=91)?mk(k,x.won):null;});
const d=(k,a,b)=>{const D=[];for(let i=a;i<b;i++)D.push((V[k][i]?.pnl||0)-(base[i]?.pnl||0));return ms(D);};
for(const k in V){const x=d(k,0,n);console.log(`${k.padEnd(44)} ${st(V[k]).padEnd(36)} Δ ${f(x.m)}±${x.se.toFixed(3)} | Q ${[0,1,2,3].map(q=>f(d(k,...Q(q)).m,2)).join('/')} | by quarter ${[0,1,2,3].map(q=>st(V[k].slice(...Q(q))).replace(/ bets.*¢/,'')).join(' / ')}`);}
const pool=[],pk=[];let tb=0;for(let q=1;q<4;q++){const[a,b]=Q(q);let best='fill at 4:00+1s',bv=0;for(const k in V)if(k!=='fill at 4:00+0s'){const v=d(k,0,a).m;if(v>bv){bv=v;best=k;}}pk.push(best);for(let i=a;i<b;i++){pool.push((V[best][i]?.pnl||0)-(base[i]?.pnl||0));if(V[best][i])tb++;}}
const w=ms(pool);console.log(`WF Q2–Q4: ${pk.join(' → ')}: ${f(w.m)}±${w.se.toFixed(3)}, ${tb} test bets`);
const N2=Date.UTC(2026,10,2,20);for(const[nm,g]of[['before Nov 2',x=>x&&x.t<N2],['Nov 2 on (same weeks as the real calls)',x=>x&&x.t>=N2]])console.log(nm,'quoted',st(X.map((x,i)=>g(x)?quoted[i]:null)),'| real +1s',st(X.map((x,i)=>g(x)?base[i]:null)),'| real +40s',st(X.map((x,i)=>g(x)?V['fill at 4:00+40s'][i]:null)));
const sl=X.filter(ok).map(x=>nx(x,1)-x.k);console.log('slippage +1s',f(ms(sl).m,2)+'±'+ms(sl).se.toFixed(2));
