// Dec 22: checks raised by an outside review. (A) Does RIPTIDE's read add anything to Kalshi's price? Logistic regression of the result on
// Kalshi mid log-odds + read log-odds at 2:00/4:00/6:00/10:00 (coefficients with SE; read coef ≈ 0 means the read adds nothing).
// (B) Fee curve: buy the favourite at its ask at 4:00 / 6:00 / 10:00, win rate − ask by 3¢ price bucket vs the fee at that price; one entry per round.
// Usage: node lab/replay/test-1222-check.mjs
import {R} from './sim.mjs';
const lg=p=>{p=Math.min(.99,Math.max(.01,p));return Math.log(p/(1-p));},sg=z=>1/(1+Math.exp(-z));
function logit(X,y){const k=X[0].length;let w=Array(k).fill(0),H;for(let it=0;it<12;it++){const g=Array(k).fill(0);H=Array.from({length:k},()=>Array(k).fill(0));X.forEach((x,i)=>{const p=sg(x.reduce((s,v,j)=>s+v*w[j],0)),h=p*(1-p);for(let a=0;a<k;a++){g[a]+=x[a]*(y[i]-p);for(let b=0;b<k;b++)H[a][b]+=h*x[a]*x[b];}});
 const A=H.map((r,i)=>[...r,g[i]]);for(let i=0;i<k;i++){let m=i;for(let j=i+1;j<k;j++)if(Math.abs(A[j][i])>Math.abs(A[m][i]))m=j;[A[i],A[m]]=[A[m],A[i]];for(let j=0;j<k;j++)if(j!==i){const f=A[j][i]/A[i][i];for(let l=i;l<=k;l++)A[j][l]-=f*A[i][l];}}w=w.map((v,i)=>v+A[i][k]/A[i][i]);}
 const inv=H.map((r,i)=>[...r,...H.map((_,j)=>i===j?1:0)]);for(let i=0;i<k;i++){let m=i;for(let j=i+1;j<k;j++)if(Math.abs(inv[j][i])>Math.abs(inv[m][i]))m=j;[inv[i],inv[m]]=[inv[m],inv[i]];const d=inv[i][i];for(let l=0;l<2*k;l++)inv[i][l]/=d;for(let j=0;j<k;j++)if(j!==i){const f=inv[j][i];for(let l=0;l<2*k;l++)inv[j][l]-=f*inv[i][l];}}
 return w.map((v,i)=>[v,Math.sqrt(inv[i][k+i])]);}
const ok=a=>a&&a.ya>0&&a.na>0&&a.ya<100&&a.na<100&&a.pu!=null;
console.log('(A) result ~ a + b·Kalshi mid log-odds + c·read log-odds  (b≈1, c≈0 means the read adds nothing)');
for(const s of[120,240,360,600]){const L=R.filter(o=>ok(o.at[s])),X=L.map(o=>{const a=o.at[s];return[1,lg((a.ya+100-a.na)/200),lg(a.pu)];}),y=L.map(o=>o.up);const h=Math.floor(L.length*.7),f=logit(X,y),g=logit(X.slice(h),y.slice(h));
 console.log(`  ${s/60}:00 n=${L.length}: Kalshi ${f[1][0].toFixed(3)}±${f[1][1].toFixed(3)}, read ${f[2][0].toFixed(3)}±${f[2][1].toFixed(3)} (t ${(f[2][0]/f[2][1]).toFixed(1)}) | newest 30%: read ${g[2][0].toFixed(3)}±${g[2][1].toFixed(3)} (t ${(g[2][0]/g[2][1]).toFixed(1)})`);}
console.log('\n(B) favourite bought at its ask, one per round: win% − ask (¢) vs fee; net = after fee, ±1 SE');
const fee=k=>0.07*k*(100-k)/100;
for(const s of[240,360,600]){console.log(`  at ${s/60}:00`);const B={};for(const o of R){const a=o.at[s];if(!ok(a))continue;const c=a.ya>=a.na?1:0,k=c?a.ya:a.na;if(k<60||k>98)continue;const b=Math.min(96,60+3*Math.floor((k-60)/3));(B[b]??=[]).push({k,won:c===o.up?1:0});}
 for(const b of Object.keys(B).map(Number).sort((x,y)=>x-y)){const L=B[b],n=L.length,g=L.map(x=>x.won*100-x.k),m=g.reduce((p,v)=>p+v,0)/n,se=Math.sqrt(g.reduce((p,v)=>p+(v-m)**2,0)/(n-1)/n),fm=L.reduce((p,x)=>p+fee(x.k),0)/n;
  console.log(`    ${b}–${b+2}¢ n ${String(n).padStart(4)}: gross ${(m>=0?'+':'')+m.toFixed(2)}±${se.toFixed(2)} | fee ${fm.toFixed(2)} | net ${(m-fm>=0?'+':'')+(m-fm).toFixed(2)}`);}}
