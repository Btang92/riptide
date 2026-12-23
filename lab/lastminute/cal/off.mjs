import {readFileSync} from 'fs';
const R=JSON.parse(readFileSync('rounds.json')).sort((a,b)=>a.close-b.close),P=JSON.parse(readFileSync('sec.json'));
const px=s=>{for(let k=0;k<10;k++)if(P[s-k]!=null)return P[s-k];return null;};
const avg=(a,b)=>{let s=0,n=0;for(let x=a;x<b;x++){const v=px(x);if(v){s+=v;n++;}}return n>=50?s/n:null;};
const med=a=>{const b=[...a].sort((x,y)=>x-y);return b.length%2?b[(b.length-1)/2]:(b[b.length/2-1]+b[b.length/2])/2;};
const offs=[];const E={raw:[],prev:[],m8:[],m32:[],m96:[]},W={raw:0,prev:0,m8:0,m32:0,m96:0};let n=0;
for(const r of R){const C=r.close/1000,a=avg(C-60,C);if(a==null)continue;const o=r.exp-a;
 if(offs.length>=96){const pr={raw:0,prev:offs.at(-1),m8:med(offs.slice(-8)),m32:med(offs.slice(-32)),m96:med(offs.slice(-96))};n++;
  for(const k in pr){const est=a+pr[k];E[k].push(Math.abs(est-r.exp));if((est>r.strike)===(r.up===1))W[k]++;}}
 offs.push(o);}
console.log('rounds',n,'offset now (median last 32)',med(offs.slice(-32)).toFixed(2),'sd of offsets',Math.sqrt(offs.reduce((s,x)=>s+(x-med(offs))**2,0)/offs.length).toFixed(2));
for(const k in E){const e=E[k].sort((x,y)=>x-y);console.log(k.padEnd(5),'median |err| $'+e[e.length>>1].toFixed(2),'p90 $'+e[Math.floor(e.length*.9)].toFixed(2),'same winner',(W[k]/n*100).toFixed(2)+'%');}
