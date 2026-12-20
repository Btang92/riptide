// Dec 20 evening. VOLUME-WEIGHTED PRICE INPUTS at the 4:00 lock under 18a (never tested in this form): is a move toward our side
// made on thin Coinbase volume fragile (the "turned against by 5:00" losses), and does spot vs the round's own VWAP matter?
// Inputs (Coinbase 1-min candles 0:00–4:00 of the round, plus the 15 min before the lock), all signed toward the 18a bet side:
//   impact4  = move since the open in σ units ÷ √(volume 0:00–4:00 vs its 24-h median 4-min volume)   (big = moved our way on thin volume)
//   impact15 = same over the last 15 minutes
//   vwapGap  = ln(spot / VWAP 0:00–4:00) in σ units  (spot pushed beyond the round's average price, toward us)
//   vwapStr  = ln(VWAP 0:00–4:00 / strike) in σ√11 units (where the round's volume traded vs the strike)
//   upVol    = (volume of minutes closing our way − against) ÷ total, 0:00–4:00
//   vol4rel  = ln(volume 0:00–4:00 / 24-h median)   (not directional)
//   lockShare= volume of 3:00–4:00 ÷ volume 0:00–4:00 (not directional)
// Same test as test-1220.mjs: (1) log-loss gain over Kalshi's 4:00 mid (expanding folds), (2) skip / 2× 18a bets by causal third, WF Q2–Q4, slid-in-time null.
import fs from 'fs';import {R,feeP} from './sim.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json')),M=6e4,NULLS=+(process.argv[2]??200);
const f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/n;return{m,n,se:n>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n):0};};
const sh=v=>`${f(v.m)}±${v.se.toFixed(3)} (${(v.m/(v.se||1)).toFixed(1)} SE)`,st=A=>{const b=A.filter(Boolean),v=ms(b.map(x=>x.pnl));return`${v.n} ${f(v.m,1)}±${v.se.toFixed(1)}¢`;};
const r18=a=>{const c=a.pu>=.5?1:0,k=c?a.ya:a.na,p=Math.max(a.pu,1-a.pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=a.ya>=a.na?1:0,g=v?a.ya:a.na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;};
// rolling 24-h median of 4-minute volume, computed on demand with a cache per hour
const v4=t=>{let s=0;for(let i=0;i<4;i++){const x=C[t+i*M];if(!x)return null;s+=x[5];}return s;};
const medC={},med24=t=>{const h=Math.floor(t/36e5);if(medC[h]!=null)return medC[h];const L=[];for(let u=h*36e5-864e5;u<h*36e5;u+=4*M){const v=v4(u);if(v)L.push(v);}L.sort((a,b)=>a-b);return medC[h]=L.length>200?L[L.length>>1]:null;};
const sig=t=>{const v=[];for(let i=0;i<60;i++){const a=C[t-i*M],b=C[t-(i+1)*M];if(a&&b)v.push(Math.log(a[4]/b[4])**2);}return v.length<40?null:Math.sqrt(v.reduce((s,x)=>s+x,0)/v.length);};
const feat=o=>{const a=o.at[240],sg=a.pu>=.5?1:-1,c3=C[o.t+180e3],o0=C[o.t];if(!c3||!o0)return null;const s1=sig(o.t+180e3),md=med24(o.t);if(!s1||!md)return null;
 let vol=0,pv=0,uv=0;for(let i=0;i<4;i++){const x=C[o.t+i*M];if(!x)return null;vol+=x[5];pv+=x[5]*(x[1]+x[2]+x[4])/3;uv+=x[5]*Math.sign(x[4]-x[3])*sg;}if(vol<=0)return null;
 let v15=0;for(let i=0;i<15;i++){const x=C[o.t+180e3-i*M];if(!x)return null;v15+=x[5];}const b15=C[o.t+180e3-15*M];if(!b15)return null;
 const vw=pv/vol,spot=c3[4],rel=vol/md;
 return{impact4:sg*Math.log(spot/o0[3])/s1/2/Math.sqrt(rel),impact15:sg*Math.log(spot/b15[4])/s1/Math.sqrt(15)/Math.sqrt(v15/md/3.75),
  vwapGap:sg*Math.log(spot/vw)/s1,vwapStr:sg*Math.log(vw/o.strike)/s1/Math.sqrt(11),upVol:uv/vol,vol4rel:Math.log(rel),lockShare:c3[5]/vol};};
const X=R.filter(o=>{const a=o.at[240];if(!(a&&a.f&&a.ya!=null&&a.na!=null&&a.ya<100&&a.na<100&&a.ya>0&&a.na>0))return false;o.z=feat(o);return o.z;}),n=X.length,iso=t=>new Date(t).toISOString().slice(0,16);
const bet=(o,z)=>z?{...z,won:z.c===o.up,pnl:(z.c===o.up?100-z.k:-z.k)-feeP(z.k)}:null,base=X.map(o=>bet(o,r18(o.at[240]))),q=i=>Math.floor(n*i/4);
console.log(n,'rounds',iso(X[0].t),'→',iso(X[n-1].t),'of',R.length,'| 18a',st(base),'| Q',[0,1,2,3].map(i=>st(base.slice(q(i),q(i+1)))).join(' / '));
const cl=p=>Math.min(.99,Math.max(.01,p)),lg=p=>Math.log(cl(p)/(1-cl(p))),sgm=z=>1/(1+Math.exp(-z)),ll=(p,y)=>-Math.log(y?cl(p):1-cl(p));
const mid=X.map(o=>(o.at[240].ya+100-o.at[240].na)/200),Y=X.map(o=>o.up),off=mid.map(lg),F=Object.keys(X[0].z),cut=[0,1,2,3,4,5,6].map(j=>Math.floor(n*(.25+.75*j/6)));
const ND=new Set(['vol4rel','lockShare']);
// directional inputs enter the Kalshi model signed toward UP (inputs are signed toward the read side; read side = UP when pu ≥ .5)
const col=Object.fromEntries(F.map(k=>[k,X.map(o=>ND.has(k)?o.z[k]:o.z[k]*(o.at[240].pu>=.5?1:-1))]));
const fit1=(I,v,lam)=>{const mu=ms(I.map(i=>v[i])).m,sd=Math.sqrt(ms(I.map(i=>(v[i]-mu)**2)).m)||1,z=i=>Math.max(-4,Math.min(4,(v[i]-mu)/sd));let w=0;for(let it=0;it<6;it++){let g=-lam*w,h=lam;for(const i of I){const x=z(i),p=sgm(off[i]+w*x);g+=x*(Y[i]-p);h+=p*(1-p)*x*x;}w+=g/h;}return{w,p:i=>sgm(off[i]+w*z(i))};};
const gain=k=>{const d=[];for(let j=0;j<6;j++){const m=fit1([...Array(cut[j]).keys()],col[k],30);for(let i=cut[j];i<cut[j+1];i++)d.push(ll(mid[i],Y[i])-ll(m.p(i),Y[i]));}return ms(d);};
const PN=(A,i)=>(A[i]?.pnl||0)*(A[i]?.w??1),dl=(A,a,b)=>{const d=[];for(let i=a;i<b;i++)d.push(PN(A,i)-PN(base,i));return d;};
// causal thirds among earlier 18a BET rounds only (bets are skewed to big moves toward the bet, so all-round thirds put nearly every bet in the top third)
const tile=g=>{const s=[];return g.map((x,i)=>{if(!base[i])return null;let r=null,lo=0,hi=s.length;while(lo<hi){const m=lo+hi>>1;s[m]<x?lo=m+1:hi=m;}if(s.length>=100)r=lo/s.length<1/3?0:lo/s.length<2/3?1:2;s.splice(lo,0,x);return r;});};
const raw=Object.fromEntries(F.map(k=>[k,X.map(o=>o.z[k])]));
const gates=COL=>{const V={};for(const k of F){const t=tile(COL[k]);V[k+': skip low']=base.map((z,i)=>t[i]===0?null:z);V[k+': skip high']=base.map((z,i)=>t[i]===2?null:z);V[k+': 2× low']=base.map((z,i)=>z&&t[i]===0?{...z,w:2}:z);V[k+': 2× high']=base.map((z,i)=>z&&t[i]===2?{...z,w:2}:z);}return V;};
function wf(V,cuts){const pool=[],pk=[];let tb=0,ch=0;for(let j=1;j<cuts.length-1;j++){let b=null,bv=0;for(const k in V){const m=ms(dl(V[k],cuts[0],cuts[j])).m;if(m>bv){bv=m;b=k;}}pk.push(b||'18a');const A=b?V[b]:base;for(let i=cuts[j];i<cuts[j+1];i++){pool.push(PN(A,i)-PN(base,i));if(A[i])tb++;if(PN(A,i)!==PN(base,i))ch++;}}return{pk,v:ms(pool),tb,ch};}
const C4=[0,1,2,3,4].map(q);
console.log('\ninput: log-loss gain over Kalshi ×1000 on unseen | 18a bets by causal third low / mid / high (signed toward the bet)');
for(const k of F){const g=gain(k),t=tile(raw[k]);console.log(`  ${k.padEnd(10)} gain ${f(g.m*1e3,2)}±${(g.se*1e3).toFixed(2)} | ${[0,1,2].map(u=>st(base.filter((z,i)=>t[i]===u))).join(' / ')}`);}
const V=gates(raw),r=Object.keys(V).map(k=>({k,v:ms(dl(V[k],0,n))})).sort((a,b)=>b.v.m/(b.v.se||1)-a.v.m/(a.v.se||1));
console.log(`\n${r.length} gate settings, ${r.filter(x=>x.v.m>0).length} positive; best:`);r.slice(0,6).forEach(x=>console.log(`  ${x.k.padEnd(22)} ${sh(x.v)} ¢/round Q ${[0,1,2,3].map(i=>f(ms(dl(V[x.k],q(i),q(i+1))).m,2)).join('/')} | ${st(V[x.k])}`));
const w=wf(V,C4);console.log(`WF Q2–Q4: ${w.pk.join(' → ')}: ${sh(w.v)} ¢/round, ${w.tb} test bets (${w.ch} changed)`);
const best=r[0].v.m/(r[0].v.se||1);let h=0,hw=0;for(let j=0;j<NULLS;j++){const s=Math.floor(n*(.05+.9*Math.random())),B=gates(Object.fromEntries(F.map(k=>[k,raw[k].map((_,i)=>raw[k][(i+s)%n])])));let mx=-9;for(const k in B){const v=ms(dl(B[k],0,n));mx=Math.max(mx,v.m/(v.se||1));}if(mx>=best)h++;if(wf(B,C4).v.m>=w.v.m)hw++;}
if(NULLS)console.log(`slid-in-time null: best ≥ ours ${(h/NULLS*100).toFixed(0)}%, WF ≥ ours ${(hw/NULLS*100).toFixed(0)}%`);
// which loss type: share of 18a losses by third of impact4
const t4=tile(raw.impact4);console.log('\n18a losses that had turned by 5:00–8:00 (read on the other side at any of those checks), by impact4 third:',[0,1,2].map(u=>{const L=X.map((o,i)=>[o,base[i],t4[i]]).filter(([o,z,t])=>z&&t===u);const tr=L.filter(([o,z])=>[300,360,420,480].some(u=>{const a=o.at[u];return a&&a.f&&((a.pu>=.5?1:0)!==z.c);}));return`${tr.length}/${L.length} turned, ${tr.filter(([o,z])=>!z.won).length} of them lost`;}).join(' | '));
