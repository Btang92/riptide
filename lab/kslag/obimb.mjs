// Dec 27 first look (stated before scoring): does Kalshi order-book depth at the call add to Kalshi's price?
// I = (fav-side bid depth − other) / sum, within 5¢ (dy5/dn5) and at best bid (dy/dn). Favourite = higher ask, 60–95¢.
// Measure: favourite win − fair mid (ask+other bid... uses (ask + (100 − other ask))/2) and ¢/ct after fee buying fav at ask, split at median I.
import fs from 'fs';const C=JSON.parse(fs.readFileSync('lab/data/calls.json')).filter(c=>c.quoteSrc==='orderbook'&&c.winner&&c.ob&&c.ya!=null&&c.na!=null);
const fee=p=>7*(p/100)*(1-p/100),st=a=>{const n=a.length,m=a.reduce((x,y)=>x+y,0)/n,sd=Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/(n-1));return [n,m,sd/Math.sqrt(n)];},f=v=>`${v[0]} ${v[1].toFixed(1)}±${v[2].toFixed(1)}`;
const R=[];for(const c of C){const up=c.ya>=c.na,ask=up?c.ya:c.na;if(ask<60||ask>95)continue;const o=c.ob;
 const I5=((up?o.dy5:o.dn5)-(up?o.dn5:o.dy5))/((o.dy5+o.dn5)||1),I1=((up?o.dy:o.dn)-(up?o.dn:o.dy))/((o.dy+o.dn)||1);const won=c.winner===(up?'UP':'DOWN');
 const mid=(ask+100-(up?c.na:c.ya))/2;R.push({I5,I1,won,ask,res:(won?100:0)-mid,pnl:(won?100:0)-ask-fee(ask)});}
console.log('rounds',R.length,'fav won',R.filter(r=>r.won).length,'all fav ¢/ct',f(st(R.map(r=>r.pnl))));
for(const k of ['I5','I1']){const s=[...R].sort((a,b)=>a[k]-b[k]),h=s.length>>1,lo=s.slice(0,h),hi=s.slice(h);
 const a=st(lo.map(r=>r.pnl)),b=st(hi.map(r=>r.pnl));
 console.log(k,'median',s[h][k].toFixed(2),'| low (book leans against fav)',f(a),'won',lo.filter(r=>r.won).length,'| high',f(b),'won',hi.filter(r=>r.won).length,'| diff',(b[1]-a[1]).toFixed(1),'±',Math.hypot(a[2],b[2]).toFixed(1));}
