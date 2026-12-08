// Dec 8: robustness of the "2× when our ask rose little 2:00→4:00" lead from test-1208.mjs (fixed thresholds, by part, by month).
import {R,feeP,stat} from './sim.mjs';
const J=JSON.stringify,side=(a,c)=>c?a.ya:a.na;
function rule(pu,a,m=3){if(pu==null||a.ya==null||a.na==null)return null;const c=pu>=.5?1:0,ask=side(a,c);if(ask<75||ask>90)return null;if(Math.max(pu,1-pu)*100-ask-feeP(ask)<m)return null;return{c,ask,part:'band'};}
function fav(o,a,pu){if(a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<91||ask>93)return null;if(pu!=null&&(pu>=.5?1:0)!==c)return null;return{c,ask,part:'add'};}
const B=[];for(const o of R){const a=o.at[240];if(!a||!a.f)continue;const b=rule(a.pu,a)||fav(o,a,a.pu);if(!b)continue;const p2=o.at[120]?side(o.at[120],b.c):null;if(p2==null)continue;
 const won=o.up===b.c;B.push({t:o.t,part:b.part,ask:b.ask,d:b.ask-p2,p2,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)});}
const mo=t=>new Date(t).toISOString().slice(0,7);
for(const th of[0,4,8,12,16]){const lo=B.filter(b=>b.d<=th),hi=B.filter(b=>b.d>th);console.log(`rise ≤${th}¢: ${J(stat(lo))}  vs >${th}¢: ${J(stat(hi))}`);}
for(const p of['band','add'])console.log(p,'≤8',J(stat(B.filter(b=>b.part===p&&b.d<=8))),'>8',J(stat(B.filter(b=>b.part===p&&b.d>8))));
for(const m of[...new Set(B.map(b=>mo(b.t)))])console.log(m,'≤8',J(stat(B.filter(b=>mo(b.t)===m&&b.d<=8))),'>8',J(stat(B.filter(b=>mo(b.t)===m&&b.d>8))));
console.log('ask at 2:00 for ≤8 group',(B.filter(b=>b.d<=8).reduce((s,b)=>s+b.p2,0)/B.filter(b=>b.d<=8).length).toFixed(1),'vs >8',(B.filter(b=>b.d>8).reduce((s,b)=>s+b.p2,0)/B.filter(b=>b.d>8).length).toFixed(1));
// within same 4:00 ask bucket
for(const[a,b]of[[75,82],[83,87],[88,90],[91,93]])console.log(`ask ${a}-${b}: ≤8 ${J(stat(B.filter(x=>x.ask>=a&&x.ask<=b&&x.d<=8)))} >8 ${J(stat(B.filter(x=>x.ask>=a&&x.ask<=b&&x.d>8)))}`);
