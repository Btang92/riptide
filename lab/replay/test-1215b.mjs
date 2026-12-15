// Dec 15 follow-up to test-1215.mjs (B): 94–98¢ favourites at 5:00–8:00 looked good on Oct 9–Dec 15 (picked from 90 settings).
// HOLDOUT = the server's older Kalshi history before Oct 9 03:30 UTC (lab/data/khist-server.json, saved from pull.mjs), never used in (B).
// Rules fixed before looking at the holdout: 6:00 94–96, 6:00 94–98, 7:00 97–98, first of 5/6/7/8:00 in 94–98; read agrees; 18a bet rounds excluded.
// z uses the price-implied loss rate (a 98¢ bet with no losses has a meaningless sample SE).
import fs from 'fs';import {pUp} from './lib.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json')),A=JSON.parse(fs.readFileSync('lab/data/khist-rebuilt.json')),B=JSON.parse(fs.readFileSync('lab/data/khist-server.json'));
const T0=A[0].start,M=60000,L=Math.log,fee=a=>.07*a*(100-a)/100,f=(v,d=2)=>(v>=0?'+':'')+v.toFixed(d);
const hold=B.filter(o=>o.start<T0).sort((a,b)=>a.start-b.start),over=B.filter(o=>o.start>=T0);
const read=(o,s)=>{const cm=C[o.start+s*1000-M];if(!cm)return null;const p=[];for(let i=60;i>=0;i--){const x=C[o.start+s*1000-M-i*M];if(x)p.push(x[4]);}if(p.length<40)return null;let v=0;for(let i=1;i<p.length;i++){const z=L(p[i]/p[i-1]);v+=z*z;}return pUp(cm[4],o.strike,900-s,Math.sqrt(v/(p.length-1)/60));};
const q=(o,s)=>{const a=o.cps[s];if(!a||a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,p=read(o,s);if(p==null)return null;return{c,ask:c?a.ya:a.na,pc:c?p:1-p,pu:p,a};};
const is18=o=>{const z=q(o,240);if(!z)return false;const c=z.pu>=.5?1:0,k=c?z.a.ya:z.a.na;if(k>=75&&k<=90&&Math.max(z.pu,1-z.pu)*100-k-fee(k)>=3)return true;return z.ask>=91&&z.ask<=93&&z.pc>=.5;};
const RULES={'6:00 94–96':[[360],94,96],'6:00 94–98':[[360],94,98],'7:00 97–98':[[420],97,98],'first 5–8:00 94–98':[[300,360,420,480],94,98],'10:00 97–98':[[600],97,98]};
const go=(D,[T,lo,hi],sl)=>{const X=[];for(const o of D){if(is18(o))continue;for(const s of T){const z=q(o,s);if(!z||z.ask<lo||z.ask>hi||z.pc<.5)continue;const k=Math.min(99,z.ask+sl);X.push({t:o.start,w:o.up===z.c,k,mid:z.ask-.5,pnl:(o.up===z.c?100-k:-k)-fee(k)});break;}}return X;};
const show=X=>{const n=X.length;if(!n)return'n0';const m=X.reduce((s,x)=>s+x.pnl,0)/n,se=Math.sqrt(X.reduce((s,x)=>s+x.mid*(100-x.mid),0))/n;return`n${n} lost ${X.filter(x=>!x.w).length} (price implies ${X.reduce((s,x)=>s+(100-x.mid)/100,0).toFixed(1)}) ${f(m)}±${se.toFixed(2)}¢/ct`;};
console.log(`holdout ${hold.length} rounds ${new Date(hold[0].start).toISOString().slice(0,16)} → ${new Date(hold.at(-1).start).toISOString().slice(0,16)}; rebuilt ${A.length}`);
{let d=0,k=0;const m=new Map(A.map(o=>[o.start,o]));for(const o of over){const p=m.get(o.start);if(!p||!p.cps[360]||!o.cps[360]||o.cps[360].ya==null)continue;d+=Math.abs(p.cps[360].ya-o.cps[360].ya);k++;}console.log(`sanity: 6:00 YES ask, server vs rebuilt, mean |Δ| ${(d/k).toFixed(2)}¢ on ${k} shared rounds`);}
for(const sl of [0,1]){console.log(`ask +${sl}¢`);for(const[k,r]of Object.entries(RULES)){const X=go(A,r,sl);console.log(`  ${k.padEnd(20)} rebuilt ${show(X)} | newest 25% ${show(X.filter(x=>x.t>=A[Math.floor(A.length*.75)].start))} | HOLDOUT ${show(go(hold,r,sl))}`);}}
