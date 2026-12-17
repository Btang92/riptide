// Dec 17 evening (C). LATE EXITS at the 11:00, 12:00, 13:00 and 14:00 minute marks under 18a (earlier exit tests stopped at 10:00), aimed at late flips.
// Same-second minute closes (BTC read with settlement-average time = seconds left − 40; Kalshi bid at that mark −1¢, taker fee on the sale).
// Rules: value sale (bid − fee ≥ read + m), stop (bid ≤ X or ≤ entry − X), read < X, and near-strike (|z| < X).
// (D) How unusual is the dip-buy lead (−10¢ until 8:00, read ≥ +8)? Best-of-72 null: outcomes redrawn at each fill's own limit price + fee (no edge), and vs simply doubling 18a.
import fs from 'fs';import {R,feeP} from './sim.mjs';import {pUp} from './lib.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/candles.json')),K=JSON.parse(fs.readFileSync('lab/data/kxfull.json'));
const f=(v,d=3)=>(v>=0?'+':'')+v.toFixed(d),M=6e4,n=R.length,q=i=>Math.floor(n*i/4);
const ms=d=>{const n=d.length;if(!n)return{m:0,se:0,n:0};const m=d.reduce((s,v)=>s+v,0)/n;return{m,n,se:n>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(n-1)/n):0};};
const sh=v=>`${f(v.m)}±${v.se.toFixed(3)} (${(v.m/(v.se||1)).toFixed(1)} SE)`,c1=v=>`${f(v.m,1)}±${v.se.toFixed(1)}`,mf=p=>.0175*p*(100-p)/100;
function r18(a){if(!a||!a.f||a.ya==null||a.na==null)return null;const c=a.pu>=.5?1:0,k=c?a.ya:a.na,p=Math.max(a.pu,1-a.pu)*100;if(k>=75&&k<=90&&p-k-feeP(k)>=3)return{c,k};const v=a.ya>=a.na?1:0,g=v?a.ya:a.na;return g>=91&&g<=93&&v===c?{c:v,k:g}:null;}
function sg(t){const v=[];for(let i=0;i<60;i++){const a=C[t-M-i*M],b=C[t-2*M-i*M];if(a&&b)v.push(Math.log(a[4]/b[4])**2);}return v.length<40?null:Math.sqrt(v.reduce((s,x)=>s+x,0)/v.length/60);}
const E=R.map(o=>{const z=r18(o.at[240]),k=z&&K[o.t];if(!k)return null;const won=z.c===o.up,T=[],A=[];
 for(const x of k){const w=C[o.t+x[0]*1e3-M],sig=sg(o.t+x[0]*1e3);if(x[0]>=660&&x[0]<=840&&x[1]!=null&&x[2]!=null&&w&&sig){const p=pUp(w[4],o.strike,900-x[0]-40,sig)*100;T.push({s:x[0],bid:(z.c?x[1]:100-x[2])-1,p:z.c?p:100-p});}
  if(x[0]>240&&x[0]<=600){const s0=x[0]-60,w0=C[o.t+s0*1e3-M],s1=sg(o.t+s0*1e3);let p=w0&&s1?pUp(w0[4],o.strike,900-s0,s1)*100:null;if(p!=null&&!z.c)p=100-p;A.push({e:x[0],lo:z.c?x[4]:x[5]==null?null:100-x[5],p});}}
 return{...z,won,T,A,pnl:(won?100-z.k:-z.k)-feeP(z.k)};});
const B=E.filter(Boolean);console.log(n,'rounds; 18a',B.length,c1(ms(B.map(e=>e.pnl))),'¢/ct');
const RU={};for(const m of[0,2,5,10,15])RU[`bid−fee ≥ read+${m}`]=x=>x.bid-feeP(x.bid)>=x.p+m;for(const s of[30,40,50,60,70])RU[`bid ≤ ${s}`]=x=>x.bid<=s;for(const d of[10,20,30])RU[`bid ≤ entry−${d}`]=(x,e)=>x.bid<=e.k-d;for(const r of[40,50,60,70,80])RU[`read < ${r}`]=x=>x.p<r;
const V={};for(const[nm,S]of[['11–14',[660,720,780,840]],['11–12',[660,720]],['13–14',[780,840]]])for(const k in RU)V[`${k} @${nm}`]=E.map(e=>{const x=e&&e.T.find(x=>S.includes(x.s)&&x.bid>=1&&RU[k](x,e));return x?{d:x.bid-e.k-feeP(e.k)-feeP(x.bid)-e.pnl,won:e.won,s:x.bid}:null;});
const dd=(A,a,b)=>A.slice(a,b).map(x=>x?x.d:0),W=Object.entries(V).map(([k,A])=>({k,A,w:ms(dd(A,0,n)),L:A.filter(Boolean)})).sort((a,b)=>b.w.m/(b.w.se||1)-a.w.m/(a.w.se||1));
console.log(`(C) ${W.length} settings, ${W.filter(r=>r.w.m>0).length} positive`);for(const r of W.slice(0,8).concat(W.slice(-3)))console.log(`   ${r.k.padEnd(28)} ${sh(r.w)} | Q ${[0,1,2,3].map(i=>f(ms(dd(r.A,q(i),q(i+1))).m,2)).join('/')} | ${r.L.length} exits, ${r.L.filter(x=>x.won).length} would have won, sold at ${ms(r.L.map(x=>x.s)).m.toFixed(0)}¢, ${c1(ms(r.L.map(x=>x.d)))}¢ each`);
{const pool=[],pk=[];let tb=0;for(let i=1;i<4;i++){let b=null,bv=0;for(const k in V){const m=ms(dd(V[k],0,q(i))).m;if(m>bv){bv=m;b=k;}}pk.push(b||'none');if(b)tb+=V[b].slice(q(i),q(i+1)).filter(Boolean).length;pool.push(...(b?dd(V[b],q(i),q(i+1)):Array(q(i+1)-q(i)).fill(0)));}console.log(`   WF: ${pk.join(' | ')} → ${sh(ms(pool))} ¢/round, ${tb} exits`);}
// (D)
const G=[];for(const D of[5,10,15,20,30,40])for(const end of[360,480,600])for(const m of[null,0,3,8])G.push({D,end,m});
const F=G.map(g=>E.map(e=>{if(!e)return null;const L=e.k-g.D,m=L>=2&&e.A.find(x=>x.e<=g.end&&x.lo!=null&&x.lo<=L-1&&(g.m==null||(x.p!=null&&x.p>=L+mf(L)+g.m)));return m?{L,won:e.won,e:m.e}:null;}));
const pn=(x,w)=>(w?100-x.L:-x.L)-mf(x.L),tval=A=>{const v=ms(A);return v.m/(v.se||1);};
const real=F.map(A=>tval(A.map(x=>x?pn(x,x.won):0)));const best=Math.max(...real);
// null: one uniform per round; win if u < (limit+fee)/100, so every setting is fair and the settings stay correlated
const N=[];for(let r=0;r<1000;r++){const u=E.map(()=>Math.random());N.push(Math.max(...F.map(A=>tval(A.map((x,i)=>x?pn(x,u[i]*100<x.L+mf(x.L)):0)))));}N.sort((a,b)=>a-b);
console.log(`\n(D) best of 72 dip-buy settings ${best.toFixed(2)} SE (${JSON.stringify(G[real.indexOf(best)])}); no-edge null best-of-72: median ${N[500].toFixed(2)}, 95th ${N[950].toFixed(2)}; share ≥ real ${(N.filter(x=>x>=best).length/10).toFixed(1)}%`);
const g=G.findIndex(x=>x.D===10&&x.end===480&&x.m===8);const A=F[g].filter(Boolean),H=E.filter(Boolean);
console.log(`   −10¢ ≤8:00 read ≥ +8: ${A.length} fills ${c1(ms(A.map(x=>pn(x,x.won))))}¢/ct vs 18a itself ${c1(ms(H.map(e=>e.pnl)))}¢/ct; those same bets at the 4:00 price ${c1(ms(E.filter((e,i)=>F[g][i]).map(e=>e.pnl)))} | the other 18a bets ${c1(ms(E.filter((e,i)=>e&&!F[g][i]).map(e=>e.pnl)))}`);
