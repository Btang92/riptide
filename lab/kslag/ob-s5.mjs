// Dec 31: second-chance 5:00 (S5) forward check on order-book-era server data. If raw 18a at the server call makes no bet,
// run the same LIVE rule on the 5:00 checkpoint (server read pu, order-book ya/na). Hold to settlement, fee 0.07·P·(1−P).
import fs from 'fs';const C=JSON.parse(fs.readFileSync('lab/data/calls.json')).filter(c=>c.quoteSrc==='orderbook'&&c.winner&&c.ya!=null&&c.na!=null);
const CP={};for(const c of JSON.parse(fs.readFileSync('lab/data/checkpoints.json')))if(c.s===300&&c.quoteSrc==='orderbook')CP[c.start]=c;
const fee=p=>7*(p/100)*(1-p/100);
const LIVE=(pu,ya,na)=>{const c=pu>=.5?'UP':'DOWN',k=c==='UP'?ya:na,p=Math.max(pu,1-pu)*100;if(k>=75&&k<=90&&p-k-fee(k)>=3)return{s:c,k};const v=ya>=na?'UP':'DOWN',g=v==='UP'?ya:na;return g>=91&&g<=93&&v===c?{s:v,k:g}:null;};
const st=a=>{const n=a.length;if(!n)return'0';const m=a.reduce((x,y)=>x+y,0)/n,sd=n>1?Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/(n-1)):0;return `${n} ${m>=0?'+':''}${m.toFixed(1)}±${(sd/Math.sqrt(n)).toFixed(1)}¢/ct`;};
const L=[],A=[];let noCp=0;
for(const c of C){const z=LIVE(c.rawProb!=null?(c.rawCall==='UP'?c.rawProb:1-c.rawProb):c.pUp,c.ya,c.na);
 if(z){const w=c.winner===z.s;L.push({w,p:(w?100:0)-z.k-fee(z.k)});continue;}
 const q=CP[c.start];if(!q||q.pu==null){noCp++;continue;}const y=LIVE(q.pu,q.ya,q.na);if(!y)continue;const w=c.winner===y.s;A.push({w,k:y.k,p:(w?100:0)-y.k-fee(y.k),t:c.start});}
console.log('order-book calls',C.length,'| LIVE raw',st(L.map(x=>x.p)),'won',L.filter(x=>x.w).length,'| S5 add-ons',st(A.map(x=>x.p)),'won',A.filter(x=>x.w).length,'avg ask',(A.reduce((s,x)=>s+x.k,0)/A.length).toFixed(1),'| no 5:00 cp',noCp);
console.log('S5 total',st([...L,...A].map(x=>x.p)));
