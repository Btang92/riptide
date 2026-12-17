// Dec 17 morning. PRICE PAID, with REAL Kalshi trades after the real call (Nov 2 on; lab/kslag/resttrades.mjs, 2 min after each call).
// The recorded ask is ~20 s old (Dec 16 eve), so the app's bets really fill ~2.7¢ worse. Can the ORDER TYPE win that back? No fresher quote needed:
// (A) LIMIT ORDER: at the call send a buy limit at L; taker-fill if the first real buy of our side within 3 s is <= L, else rest T seconds
//     (0 = cancel at once). L = recorded ask + x, or the MODEL MAX = highest price at which the live rule still clears (read - fee - 3, max 90).
//     Resting fills: strict = a later trade of our side prints BELOW L; loose = at or below L with the other side as taker. Same fee charged (upper bound).
// (B) WAIT: same bets, market order w seconds after the call (does the price spike the rule selects come back?).
// (C) WHICH ROUNDS: live bets at real fills split by what Kalshi trades did in the 40 s before the call (price change, taker imbalance, range, size).
import fs from 'fs';import {fee,ms,f,st} from './test-1215-eve.mjs';
const W=JSON.parse(fs.readFileSync('lab/data/rest-trades.json')),C=JSON.parse(fs.readFileSync('lab/data/calls.json')).sort((a,b)=>a.start-b.start);
const A=C.filter(c=>c.start>=Date.UTC(2026,10,2,20)&&c.winner&&c.ya!=null&&c.na!=null&&(c.ts-c.start)/1e3>=240&&(c.ts-c.start)/1e3<=299),n=A.length;
const our=(y,up)=>up?y:100-y,Q=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)];
const next=(T,up,t,w=15e3)=>{const z=T.find(x=>x[0]>=t&&x[0]<t+w&&x[2]===(up?1:0));return z?our(z[1],up):null;};
const mk=(k,won)=>k==null?null:{k,won,pnl:(won?100-k:-k)-fee(k)};
const maxL=p=>{let k=90;while(k>=75&&p*100-k-fee(k)<3)k--;return k>=75?k:null;};
let miss=0;
for(const kind of['calibrated','raw']){
 const X=A.map(c=>{const call=kind==='raw'?c.rawCall:c.call,p=kind==='raw'?c.rawProb:c.prob,up=call==='UP',won=call===c.winner,rec=up?c.ya:c.na,band=rec>=75&&rec<=90&&p*100-rec-fee(rec)>=3,add=rec>=91&&rec<93.5&&rec>=50,a=band||add,T=W[c.start]?.length?W[c.start]:null;if(a&&!T)miss++;return{c,up,won,rec,p,a:a&&!!T,band,T,f0:T&&next(T,up,1000)};});
 const real=X.map(x=>x.a&&x.f0!=null?mk(x.f0,x.won):null),V={live:real};
 console.log(`\n===== ${kind}: ${n} calls ${new Date(A[0].start).toISOString().slice(0,16)} → ${new Date(A[n-1].start).toISOString().slice(0,16)}; live at recorded ask ${st(X.map(x=>x.a?mk(x.rec,x.won):null))} | at real fills ${st(real)} (missing trades ${miss})`);
 const lim=(x,L,T,loose)=>{if(L==null)return null;const z=next(x.T,x.up,1000,3000);if(z!=null&&z<=L)return z;if(!T)return null;
  for(const t of x.T){if(t[0]<1500)continue;if(t[0]>1000+T*1e3)break;const k=our(t[1],x.up);if(k<L||(loose&&k<=L&&t[2]!==(x.up?1:0)))return L;}return null;};
 for(const[ln,Lf]of[['rec',x=>x.rec],['rec+1',x=>x.rec+1],['rec+2',x=>x.rec+2],['rec+4',x=>x.rec+4],['rec-2',x=>x.rec-2],['model max',x=>x.band?maxL(x.p):93]])
  for(const T of[0,15,60,115])for(const lo of T?[0,1]:[0])V[`limit ${ln}, rest ${T}s${T?lo?' loose':' strict':''}`]=X.map(x=>x.a?mk(lim(x,Lf(x),T,lo),x.won):null);
 for(const w of[5,10,20,40,60,90])V[`wait ${w}s`]=X.map(x=>x.a?mk(next(x.T,x.up,w*1e3,25e3),x.won):null);
 const d=(k,a,b)=>{const D=[];for(let i=a;i<b;i++)D.push((V[k][i]?.pnl||0)-(real[i]?.pnl||0));return ms(D);};
 for(const k in V){const x=d(k,0,n);console.log(`${k.padEnd(34)} ${st(V[k]).padEnd(36)} Δ ${f(x.m)}±${x.se.toFixed(3)} | Q ${[0,1,2,3].map(q=>f(d(k,...Q(q)).m,2)).join('/')} | new25 ${f(d(k,...Q(3)).m)}±${d(k,...Q(3)).se.toFixed(3)}`);}
 for(const[nm,flt]of[['all strict',k=>!/loose/.test(k)],['limits strict',k=>!/loose|wait/.test(k)],['waits',k=>!/limit/.test(k)]]){const pool=[],pk=[];let tb=0;for(let q=1;q<4;q++){const[a,b]=Q(q);let best='live',bv=0;for(const k in V)if(flt(k)){const v=d(k,0,a).m;if(v>bv){bv=v;best=k;}}pk.push(best);for(let i=a;i<b;i++){pool.push((V[best][i]?.pnl||0)-(real[i]?.pnl||0));if(V[best][i])tb++;}}
  const w=ms(pool);console.log(`  WF Q2–Q4 ${nm}: ${pk.join(' → ')}: ${f(w.m)}±${w.se.toFixed(3)} (${(w.m/(w.se||1)).toFixed(1)} SE), ${tb} test bets`);}
 // who fills: bets a limit at the recorded ask fills at once vs not
 const now=X.map(x=>x.a&&(next(x.T,x.up,1000,3000)??999)<=x.rec);console.log('  live bets whose real price is <= recorded ask:',st(real.map((e,i)=>now[i]?e:null)),'| above:',st(real.map((e,i)=>now[i]?null:e)));
 // (C)
 const F={dp40:x=>{const a=x.T.filter(t=>t[0]<0);if(a.length<6)return null;const v=t=>our(t[1],x.up);return v(a.at(-1))-v(a[0]);},dp10:x=>{const a=x.T.filter(t=>t[0]<0&&t[0]>-10e3);return a.length<3?null:our(a.at(-1)[1],x.up)-our(a[0][1],x.up);},
  imb40:x=>{let b=0,s=0;for(const t of x.T)if(t[0]<0){if(t[2]===(x.up?1:0))b+=t[3];else s+=t[3];}return b+s?(b-s)/(b+s):null;},range40:x=>{const v=x.T.filter(t=>t[0]<0).map(t=>t[1]);return v.length?Math.max(...v)-Math.min(...v):null;},vol40:x=>x.T.reduce((s,t)=>s+(t[0]<0?t[3]:0),0)};
 const cut=Math.floor(n*.75),pool={};
 for(const k in F){const v=X.map((x,i)=>real[i]?F[k](x):null),th=e=>{const s=v.slice(0,e).filter(z=>z!=null).sort((a,b)=>a-b);return[s[Math.floor(s.length/3)],s[Math.floor(s.length*2/3)]];},g=(z,t)=>z==null?-1:z<=t[0]?0:z<=t[1]?1:2,t=th(n);
  console.log(`(C) ${k} terciles ${t.map(z=>z.toFixed(2)).join('/')}: ${[0,1,2].map(q=>st(real.map((e,i)=>g(v[i],t)===q?e:null))).join(' | ')} || new25 ${[0,1,2].map(q=>st(real.map((e,i)=>i>=cut&&g(v[i],th(cut))===q?e:null))).join(' | ')}`);
  for(const[rn,sk]of[['skip low',0],['skip high',2]]){const P=[];let tb=0,on=[];for(let q=1;q<4;q++){const[a,b]=Q(q),tt=th(a),D=i=>real[i]&&g(v[i],tt)===sk?-real[i].pnl:0;let s=0;for(let i=0;i<a;i++)s+=D(i);on.push(s>0?1:0);for(let i=a;i<b;i++){P.push(s>0?D(i):0);if(real[i]&&!(s>0&&g(v[i],tt)===sk))tb++;}}const w=ms(P);pool[k+' '+rn]=`${f(w.m)}±${w.se.toFixed(3)} (${tb} bets, on ${on.join('')})`;}}
 console.log('  WF',JSON.stringify(pool));
}
