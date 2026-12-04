// Dec 4 eve (B): recheck of bet side under 18a (settled negative Nov 14 on 5,144 rounds); the anchor test's best variant
// turned out to be a proxy for DOWN vs UP bets, so re-run side rules: skip UP / 2× DOWN, quarters and expanding WF.
import {R,feeP,stat} from './sim.mjs';
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)],cut=Math.floor(n*.75);
const ms=d=>{const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length)};};
const side=(a,c)=>c?a.ya:a.na;
function rule(pu,a,m=3){if(pu==null||a.ya==null||a.na==null)return null;const c=pu>=.5?1:0,ask=side(a,c);if(ask<75||ask>90)return null;if(Math.max(pu,1-pu)*100-ask-feeP(ask)<m)return null;return{c,ask};}
function fav9193(o,a,pu){if(a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<91||ask>93)return null;if(pu!=null&&(pu>=.5?1:0)!==c)return null;return{c,ask};}
const mk=(o,b)=>{if(!b)return null;const won=o.up===b.c;return{t:o.t,c:b.c,ask:b.ask,won,pnl:(won?100-b.ask:-b.ask)-feeP(b.ask)};};
const E=R.map(o=>{const a=o.at[240];if(!a||!a.f)return null;return mk(o,rule(a.pu,a)||fav9193(o,a,a.pu));});
const DD=(A,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(E[i]?E[i].pnl:0));return X;};
for(let q=0;q<4;q++){const[a,b]=Qs(q);console.log(`Q${q+1}: UP ${J(stat(E.slice(a,b).filter(e=>e&&e.c===1)))} DOWN ${J(stat(E.slice(a,b).filter(e=>e&&e.c===0)))}`);}
const RULES={skipUP:e=>e.c===1?null:e,skipDOWN:e=>e.c===0?null:e,x2DOWN:e=>e.c===0?{...e,pnl:2*e.pnl}:e,x2UP:e=>e.c===1?{...e,pnl:2*e.pnl}:e};
for(const[rn,g]of Object.entries(RULES)){const A=E.map(e=>e&&g(e));const d=ms(DD(A,0,n));const wf=[];let tb=0;
 for(let q=1;q<4;q++){const[a,b]=Qs(q);const on=ms(DD(A,0,a)).m>0;const S=on?A:E;wf.push(...DD(S,a,b));tb+=S.slice(a,b).filter(Boolean).length;}
 const w=ms(wf);console.log(`${rn.padEnd(9)} whole ${f(d.m)}±${d.se.toFixed(3)} | WF ${f(w.m)}±${w.se.toFixed(3)} (${(w.m/w.se).toFixed(1)} SE, ${tb} test bets)`);}
