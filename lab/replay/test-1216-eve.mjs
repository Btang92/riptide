// Dec 16 evening. WHICH ROUNDS GET BET: the app's LEARNED BLOCKS, on the app's REAL entries (recorded 4:12–4:45 ask + calibrated read + the blocks it
// really applied, from calls.json skipWhy). Last checked Nov 26 on 4:00 replay quotes. Mismatch being tested: a block is learned from ALL priced calls in a
// bucket (most of which fail the bet rule), then used to veto the few calls that pass it.
// Variants (all causal: only rounds settled before the call): none; one type only (hour/price/trend); stricter proof (k·SE); more calls needed;
// trailing window; RULE-AWARE (bucket stats only from calls that cleared the bet rule). Baseline = live rule 18a + recorded blocks.
// (B) the CALIBRATION nudge on the same entries: raw / live / learned from trailing windows / fitted on the traded price band only.
import fs from 'fs';import {et} from './lib.mjs';import {st,ms,fee,f} from './test-1215-eve.mjs';
const C=JSON.parse(fs.readFileSync('lab/data/calls.json')).sort((a,b)=>a.start-b.start),pad=v=>String(v).padStart(2,'0'),iso=t=>new Date(t).toISOString().slice(0,16);
const hb=ts=>Math.floor(et(ts).h/3)*3,band=a=>a<55?'0–54¢':a<65?'55–64¢':a<75?'65–74¢':a<85?'75–84¢':'85–99¢';
const T0=Date.UTC(2026,10,2,20);
const bet=(call,p,c)=>{const k=call==='UP'?c.ya:c.na;if(k==null)return null;if(k>=75&&k<=90&&p*100-k-fee(k)>=3)return k;return k>=91&&k<=93&&k===Math.max(c.ya,c.na)?k:null;};
const mk=(call,k,c)=>k==null?null:{k,won:call===c.winner,pnl:(call===c.winner?100-k:-k)-fee(k)};
for(const c of C){if(c.ask==null)continue;c.end=c.start+9e5;c.keys=['h'+pad(hb(c.ts)),'p'+band(c.ask),...(c.regime?['r'+c.regime]:[])];if(c.result)c.v=(c.result==='WIN'?100-c.ask:-c.ask)-fee(c.ask);c.e=c.ya!=null&&c.na!=null?mk(c.call,bet(c.call,c.prob,c),c):null;
 c.rec=(/learned block: ([^;]*)/.exec(c.skipWhy||'')?.[1]||'').split(', ').filter(Boolean);}
const P=C.filter(c=>c.v!=null);
const A=C.filter(c=>c.start>=T0&&c.winner&&c.ya!=null&&c.na!=null&&(c.ts-c.start)/1e3>=240&&(c.ts-c.start)/1e3<=299);
const n=A.length,Q=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)];
// causal block engine
function engine({k=1,min=30,win=0,types='hpr',aware=false,at=-2}={}){const src=aware?P.filter(c=>c.e):P,out=new Map();let j=0;const B={};const upd=(c,s)=>{for(const q of c.keys){const x=(B[q]??={n:0,s:0,q:0});x.n+=s;x.s+=s*c.v;x.q+=s*c.v*c.v;}};
 for(const c of A){while(j<src.length&&src[j].end<=c.ts){upd(src[j],1);if(win&&j>=win)upd(src[j-win],-1);j++;}
  out.set(c.start,c.keys.filter(q=>{if(!types.includes(q[0]))return false;const x=B[q];if(!x||x.n<min)return false;const m=x.s/x.n,se=Math.sqrt(Math.max(0,x.q/x.n-m*m)/x.n);return m<at&&m+k*se<0;}));}
 return c=>out.get(c.start).length?null:c.e;}
const V={'live (recorded blocks)':c=>c.rec.length?null:c.e,'none':c=>c.e,'rebuilt live':engine()};
for(const[t,l]of[['h','hours only'],['p','price only'],['r','trend only'],['hr','hours+trend'],['hp','hours+price'],['pr','price+trend']])V[l]=engine({types:t});
for(const k of[1.5,2,3])V[`proof ${k} SE`]=engine({k});for(const m of[100,300])V[`min ${m} calls`]=engine({min:m});for(const w of[500,1000,2000])V[`last ${w} calls`]=engine({win:w});
for(const[k,m]of[[1,20],[1,30],[2,30]])V[`rule-aware ${k} SE min ${m}`]=engine({k,min:m,aware:true});
const B='live (recorded blocks)';
export const report=(title,V,B,A)=>{const n=A.length,Q=i=>[Math.floor(n*i/4),Math.floor(n*(i+1)/4)],E=Object.fromEntries(Object.entries(V).map(([k,g])=>[k,A.map(g)]));
 const d=(k,a,b)=>{const X=[];for(let i=a;i<b;i++)X.push((E[k][i]?.pnl||0)-(E[B][i]?.pnl||0));return ms(X);};
 console.log(`\n${title}: ${n} rounds ${iso(A[0].start)} → ${iso(A[n-1].start)}`);
 for(const k in V){const x=d(k,0,n);console.log(`  ${k.padEnd(26)} ${st(E[k]).padEnd(40)} Δ ${f(x.m)}±${x.se.toFixed(3)} ¢/round | Q ${[0,1,2,3].map(q=>f(d(k,...Q(q)).m,2)).join('/')} | newest25 ${f(d(k,...Q(3)).m)}±${d(k,...Q(3)).se.toFixed(3)}`);}
 const pool=[],pk=[];let tb=0;for(let q=1;q<4;q++){const[a,b]=Q(q);let best=B,bv=0;for(const k in V){const v=d(k,0,a).m;if(v>bv){bv=v;best=k;}}pk.push(best);for(let i=a;i<b;i++){pool.push((E[best][i]?.pnl||0)-(E[B][i]?.pnl||0));if(E[best][i])tb++;}}
 const w=ms(pool);console.log(`  WF Q2–Q4: ${pk.join(' → ')}: ${f(w.m)}±${w.se.toFixed(3)} ¢/round (${(w.m/(w.se||1)).toFixed(1)} SE), ${tb} test bets`);return E;};
if(process.argv[1].endsWith('test-1216-eve.mjs')){
const agree=A.filter(c=>{const r=engine;return true;});
report('(A) learned blocks on real entries',V,B,A);
const rm=A.filter(c=>c.e&&c.rec.length);console.log(`  removed by recorded blocks: ${st(rm.map(c=>c.e))}; kept ${st(A.filter(c=>c.e&&!c.rec.length).map(c=>c.e))}`);
for(const k of new Set(rm.flatMap(c=>c.rec)))console.log(`     ${k.padEnd(18)} ${st(rm.filter(c=>c.rec.includes(k)).map(c=>c.e))}`);
// (B) calibration
const bin=p=>Math.min(95,Math.floor(p*100/5)*5),R=C.filter(c=>c.winner&&c.rawProb!=null);
function cal({win=0,K=25,w=1,sel=()=>true}={}){const src=R.filter(sel),X={},o=new Map();let j=0;const u=(c,s)=>{const b=bin(c.rawProb),x=(X[b]??={n:0,w:0,p:0});x.n+=s;x.w+=s*(c.winner===c.rawCall);x.p+=s*c.rawProb;};
 for(const c of A){while(j<src.length&&src[j].start+9e5<=c.ts){u(src[j],1);if(win&&j>=win)u(src[j-win],-1);j++;}const x=X[bin(c.rawProb)];o.set(c.start,Math.min(.99,Math.max(.01,c.rawProb+w*(x?(x.w-x.p)/(x.n+K):0))));}
 return c=>mk(c.rawCall,bet(c.rawCall,o.get(c.start),c),c);}
const W={'live calibration':c=>c.e,'raw read':c=>mk(c.rawCall,bet(c.rawCall,c.rawProb,c),c),'bins, all calls':cal(),'half nudge':cal({w:.5}),'1.5× nudge':cal({w:1.5}),'2× nudge':cal({w:2}),'last 500':cal({win:500}),'last 1000':cal({win:1000}),'last 2000':cal({win:2000}),'only 70–93¢ calls':cal({sel:c=>{const k=c.rawCall==='UP'?c.ya:c.na;return k>=70&&k<=93;}}),'slow (K=200)':cal({K:200})};
report('(B) calibration nudge, no blocks',W,'live calibration',A);}
