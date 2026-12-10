// Dec 10 morning, follow-up on (B): is the "$500 level between spot and strike" effect about round numbers, or just distance?
// Placebo: same test with the $500 grid shifted by 100/125/250/375 (levels no one watches). Also controls for $ distance and σ-distance,
// fixed skip/2× rules by half / quarter, and newest 25%.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';
const M=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),side=(a,c)=>c?a.ya:a.na,n=R.length;
const ms=d=>{const n=d.length,m=d.reduce((s,v)=>s+v,0)/n;return{m,se:Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n),n};};
const Qb=q=>[Math.floor(n*q/4),Math.floor(n*(q+1)/4)],[a1]=Qb(1),q3=Qb(3)[0],half=n>>1;
function bet(o){const a=o.at[240];if(!a||!a.f||a.ya==null||a.na==null)return null;const pu=a.pu;
 {const c=pu>=.5?1:0,ask=side(a,c);if(ask>=75&&ask<=90&&Math.max(pu,1-pu)*100-ask-feeP(ask)>=3)return{c,ask};}
 {const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask>=91&&ask<=93&&(pu>=.5?1:0)===c)return{c,ask};}return null;}
const E=R.map(o=>{const b=bet(o);if(!b)return null;const won=o.up===b.c;const cm=M[o.t+180000];if(!cm)return null;
 let v=0,k=0;for(let i=1;i<=60;i++){const x=M[o.t+180000-i*60000],y=M[o.t+180000-(i-1)*60000];if(x&&y){const z=Math.log(y[4]/x[4]);v+=z*z;k++;}}
 const spot=cm[4],D=Math.abs(spot-o.strike),sig=Math.sqrt(v/k)*spot;
 return{t:o.t,ask:b.ask,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask),spot,strike:o.strike,D,zd:D/(sig*Math.sqrt(11)),ourSide:b.c?spot>o.strike:spot<o.strike};});
const btw=(e,s,off)=>{const lo=Math.min(e.spot,e.strike)-off,hi=Math.max(e.spot,e.strike)-off;return Math.floor(hi/s)*s>lo;};
const S=A=>{const s=stat(A);return`n${s.n} ${s.c}¢±${s.se} win${s.win}%`;};
console.log('18a bets with candles',E.filter(Boolean).length);
console.log('\nplacebo: level grid $500 shifted by offset — group "a level between spot and strike" vs not (whole; halves)');
for(const off of[0,100,125,200,250,300,375,400]){const g=E.filter(e=>e&&btw(e,500,off)),r=E.filter(e=>e&&!btw(e,500,off));
 const h=(A,a,b)=>stat(A.filter(e=>{const i=R.findIndex(o=>o.t===e.t);return i>=a&&i<b;})).c;
 console.log(`   off ${String(off).padStart(3)}: between ${S(g)} (${h(g,0,half)}/${h(g,half,n)}) | none ${S(r)} | diff ${(stat(r).c-stat(g).c).toFixed(1)}`);}
console.log('\n$1000 grid offsets:');for(const off of[0,250,500,750]){const g=E.filter(e=>e&&btw(e,1000,off)),r=E.filter(e=>e&&!btw(e,1000,off));console.log(`   off ${off}: between ${S(g)} | none ${S(r)}`);}
// distance controls
const B=E.filter(Boolean);const sD=B.map(e=>e.D).sort((a,b)=>a-b);const t=[sD[Math.floor(B.length/3)],sD[Math.floor(B.length*2/3)]];
console.log(`\n$ distance terciles (cuts ${t.map(x=>x.toFixed(0))}):`);for(const[a,b]of[[-1,t[0]],[t[0],t[1]],[t[1],1e9]]){const g=B.filter(e=>e.D>a&&e.D<=b);console.log(`   D ${a.toFixed(0)}..${b>1e8?'':b.toFixed(0)}: all ${S(g)} | btw500 ${S(g.filter(e=>btw(e,500,0)))} | not ${S(g.filter(e=>!btw(e,500,0)))} | placebo off250 btw ${S(g.filter(e=>btw(e,500,250)))}`);}
const sZ=B.map(e=>e.zd).sort((a,b)=>a-b);const tz=[sZ[Math.floor(B.length/3)],sZ[Math.floor(B.length*2/3)]];
console.log(`σ-distance terciles:`);for(const[a,b]of[[-1,tz[0]],[tz[0],tz[1]],[tz[1],1e9]]){const g=B.filter(e=>e.zd>a&&e.zd<=b);console.log(`   z ${a.toFixed(2)}..${b>1e8?'':b.toFixed(2)}: all ${S(g)} | btw500 ${S(g.filter(e=>btw(e,500,0)))} | not ${S(g.filter(e=>!btw(e,500,0)))}`);}
// fixed rules per quarter
console.log('\nfixed rules, paired vs 18a ¢/round by quarter:');
for(const[nm,fn]of[['skip btw500',e=>btw(e,500,0)?-e.pnl:0],['2x not btw500',e=>btw(e,500,0)?0:e.pnl],['skip placebo250',e=>btw(e,500,250)?-e.pnl:0]]){
 const row=[0,1,2,3].map(q=>{const[a,b]=Qb(q);const X=[];let ch=0;for(let i=a;i<b;i++){const e=E[i];const d=e?fn(e):0;if(d)ch++;X.push(d);}const r=ms(X);return`Q${q+1} ${f(r.m)}±${r.se.toFixed(3)} (${ch})`;});
 const X=[];let ch=0;for(let i=a1;i<n;i++){const e=E[i];const d=e?fn(e):0;if(d)ch++;X.push(d);}const r=ms(X);
 console.log(`   ${nm.padEnd(16)} ${row.join(' | ')} || Q2–Q4 ${f(r.m)}±${r.se.toFixed(3)} (${(r.m/r.se).toFixed(1)} SE, ${ch} changed)`);}
// random-null for '2× on a group holding ~2/3 of bets': double a random 2/3 of Q2–Q4 bets
{let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;const nl=[];for(let k=0;k<2000;k++){const X=[];for(let i=a1;i<n;i++){const e=E[i];X.push(e&&r()<2/3?e.pnl:0);}nl.push(ms(X).m);}nl.sort((a,b)=>a-b);
 console.log(`random-2/3 2× null Q2–Q4: median ${f(nl[1000])}, 95th ${f(nl[1900])}`);}
