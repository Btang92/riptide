// Nov 30 morning. Live = 2026-11-18a. Two untested which-rounds ideas at the 4:00 lock:
// A) LAST STRIKE TOUCH × σ DISTANCE: minute (0–3) of the last in-round 1-min candle whose low–high range contains the strike
//    (none = BTC left the strike in minute 0 and never came back), crossed with signed distance to strike in σ at 4:00.
//    Hypothesis: a favourite that only just left the strike (touch in minute 3) is fragile; one that never came back is solid.
// B) DAILY STOP under 18a: after 1 / 2 losing 18a bets in the same ET (or UTC) day, skip the rest of that day; or after day P&L < −50/−100¢/ct.
// Plus forward check of the 23–01 UTC skip lead on rounds after Nov 28 eve only.
import fs from 'fs';import {R,feeP,stat} from './sim.mjs';import {et} from './lib.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json'));
const J=JSON.stringify,f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d);
const ms=d=>{if(!d.length)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/d.length;return{m,se:d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0,n:d.length};};
const side=(a,c)=>c?a.ya:a.na,n=R.length,Qs=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)];
function at(o,s,m=3,lo=75,hi=90){const a=o.at[s];if(!a||!a.f||a.ya==null||a.na==null||a.pu==null)return null;const c=a.pu>=.5?1:0,ask=side(a,c);
 if(ask<lo||ask>hi)return null;const edge=Math.max(a.pu,1-a.pu)*100-ask-feeP(ask);if(edge<m)return null;const won=o.up===c;return{t:o.t,c,ask,won,pnl:(won?100-ask:-ask)-feeP(ask)};}
function fav(o,s,lo,hi,needRead=true){const a=o.at[s];if(!a||a.ya==null||a.na==null)return null;const c=a.ya>=a.na?1:0,ask=side(a,c);if(ask<lo||ask>hi)return null;
 if(needRead&&a.pu!=null&&(a.pu>=.5?1:0)!==c)return null;const won=o.up===c;return{t:o.t,c,ask,won,pnl:(won?100-ask:-ask)-feeP(ask)};}
const E18=R.map(o=>at(o,240)||fav(o,240,91,93));
const FAV=R.map(o=>fav(o,240,75,93));
const cd=t=>C[String(t)];const close=t=>{const c=cd(t);return c?c[4]:null;};
const SIG=R.map(o=>{const e=o.t+4*60000;const r=[];let p=close(e-61*60000);for(let k=60;k>=1;k--){const q=close(e-k*60000);if(p&&q)r.push(Math.log(q/p));p=q||p;}
 if(r.length<40)return null;const m=r.reduce((s,v)=>s+v,0)/r.length,sd=Math.sqrt(r.reduce((s,v)=>s+(v-m)**2,0)/(r.length-1));const sp=close(e-60000);return sp?{sd:sd*Math.sqrt(11)*sp,sp}:null;});
const TCH=R.map((o,i)=>{const e=E18[i]||FAV[i];if(!e||!o.strike||!SIG[i])return null;let last=-1,cnt=0,ok=0;
 for(let k=0;k<4;k++){const c=cd(o.t+k*60000);if(!c)continue;ok++;if(c[1]<=o.strike&&c[2]>=o.strike){last=k;cnt++;}}
 if(ok<3)return null;const z=(SIG[i].sp-o.strike)/SIG[i].sd*(e.c?1:-1);return{last,cnt,z};});
const DD=(A,B,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((A[i]?A[i].pnl:0)-(B[i]?B[i].pnl:0));return X;};
const ix=sel=>R.map((o,k)=>k).filter(sel);
console.log(`${n} rounds ${new Date(R[0].t).toISOString().slice(0,10)} → ${new Date(R[n-1].t).toISOString().slice(0,16)}; 18a ${J(stat(E18.filter(Boolean)))}; fav75–93 ${J(stat(FAV.filter(Boolean)))}`);
const cut=Math.floor(n*.75);const zv=TCH.slice(0,cut).filter(Boolean).map(g=>g.z).sort((a,b)=>a-b);const z1=zv[Math.floor(zv.length/3)],z2=zv[Math.floor(zv.length*2/3)];
console.log(`\nA) last in-round strike touch minute; z (σ toward our side, 11-min σ) terciles on older 75%: ${z1.toFixed(2)} / ${z2.toFixed(2)}; with data ${TCH.filter(Boolean).length}`);
for(const L of [-1,0,1,2,3])console.log(`   last touch ${L<0?'none':'min '+L}`.padEnd(22)+` 18a ${J(stat(ix(k=>TCH[k]&&TCH[k].last===L).map(k=>E18[k]).filter(Boolean)))} | fav ${J(stat(ix(k=>TCH[k]&&TCH[k].last===L).map(k=>FAV[k]).filter(Boolean)))}`);
for(const [zn,zs] of [['z low',z=>z<z1],['z mid',z=>z>=z1&&z<z2],['z high',z=>z>=z2]])for(const [ln,ls] of [['touch ≤1/none',l=>l<=1],['touch 2–3',l=>l>=2]]){const sel=k=>TCH[k]&&zs(TCH[k].z)&&ls(TCH[k].last);
 console.log(`   ${zn} × ${ln}`.padEnd(26)+` 18a ${J(stat(ix(sel).map(k=>E18[k]).filter(Boolean)))} | fav ${J(stat(ix(sel).map(k=>FAV[k]).filter(Boolean)))}`);}
// B) daily stops
const dayET=t=>{const d=new Date(t-5*3600000);return d.toISOString().slice(0,10);},dayU=t=>new Date(t).toISOString().slice(0,10);
function stop(dayf,maxL,minP){const out=E18.slice();let cur=null,L=0,P=0;for(let i=0;i<n;i++){const d=dayf(R[i].t);if(d!==cur){cur=d;L=0;P=0;}const e=E18[i];if(!e)continue;
 if((maxL&&L>=maxL)||(minP!=null&&P<minP)){out[i]=null;continue;}
 // bet i settles at end of round, known before the next round's 4:00 lock
 if(!e.won)L++;P+=e.pnl;}return out;}
const G={'ET day stop after 1 loss':()=>stop(dayET,1),'ET day stop after 2 losses':()=>stop(dayET,2),'ET day stop after 3 losses':()=>stop(dayET,3),
 'UTC day stop after 1 loss':()=>stop(dayU,1),'UTC day stop after 2 losses':()=>stop(dayU,2),'ET day stop P<−50':()=>stop(dayET,0,-50),'ET day stop P<−100':()=>stop(dayET,0,-100),
 'A skip touch 2–3':()=>E18.map((e,i)=>e&&TCH[i]&&TCH[i].last>=2?null:e),'A skip touch 3':()=>E18.map((e,i)=>e&&TCH[i]&&TCH[i].last===3?null:e),
 'A skip z low':()=>E18.map((e,i)=>e&&TCH[i]&&TCH[i].z<z1?null:e),'A skip z low & touch 2–3':()=>E18.map((e,i)=>e&&TCH[i]&&TCH[i].z<z1&&TCH[i].last>=2?null:e)};
const cache={};const vr=r=>r==='none'?E18:(cache[r]||(cache[r]=G[r]()));
console.log('\ngates vs 18a: Δ ¢/round whole | quarters | newest 25%; removed bets');
for(const r of Object.keys(G)){const A=vr(r),d=ms(DD(A,E18,0,n));const q=[0,1,2,3].map(i=>{const[a,b]=Qs(i);return f(ms(DD(A,E18,a,b)).m,2);}).join('/');const[a3,b3]=Qs(3),l=ms(DD(A,E18,a3,b3));
 console.log(`   ${r.padEnd(28)} ${f(d.m)}±${d.se.toFixed(3)} (${(d.m/(d.se||1)).toFixed(1)} SE) | ${q} | ${f(l.m)}±${l.se.toFixed(3)}; removed ${J(stat(E18.filter((e,i)=>e&&!A[i])))}`);}
const RUL=['none',...Object.keys(G)];const pooled=[],picks=[];let tb=0;for(let qq=1;qq<4;qq++){const[a,b]=Qs(qq);let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,a)).m;if(v>bv){bv=v;best=r;}}
 picks.push(`Q${qq+1} ${best}`);const A=vr(best);pooled.push(...DD(A,E18,a,b));tb+=A.slice(a,b).filter(Boolean).length;}
const p=ms(pooled);console.log(`\nWF (fit older, score next quarter): ${picks.join(', ')} → ${f(p.m)}±${p.se.toFixed(3)} (${(p.m/(p.se||1)).toFixed(1)} SE; ${tb} test bets)`);
let best='none',bv=0;for(const r of RUL){const v=ms(DD(vr(r),E18,0,cut)).m;if(v>bv){bv=v;best=r;}}
const t=ms(DD(vr(best),E18,cut,n));console.log(`75/25: picked on older 75% "${best}" (${f(bv)}) → newest 25% ${f(t.m)}±${t.se.toFixed(3)}; test bets ${vr(best).slice(cut).filter(Boolean).length}`);
// forward lead: 23–01 UTC skip
const utc=k=>new Date(R[k].t).getUTCHours();const g=k=>{const h=utc(k);return h===23||h===0;};
const A=E18.map((e,i)=>e&&g(i)?null:e),d=ms(DD(A,E18,0,n));console.log(`\nlead skip 23–01 UTC whole: ${f(d.m)}±${d.se.toFixed(3)}; removed ${J(stat(E18.filter((e,i)=>e&&!A[i])))}`);
const T0=Date.UTC(2026,10,28,23,0);const fw=E18.filter((e,i)=>e&&R[i].t>=T0&&g(i));console.log(`   forward since Nov 28 23:00 UTC: 23–01 UTC 18a bets ${J(stat(fw))}; rounds in window ${R.filter((o,i)=>o.t>=T0&&g(i)).length}`);
// Thanksgiving / Black Friday (Nov 26–27 ET)
const hol=E18.filter((e,i)=>e&&['2026-11-26','2026-11-27'].includes(dayET(R[i].t)));console.log(`holiday (Nov 26–27 ET) 18a bets ${J(stat(hol))}`);
