import { execFileSync } from "node:child_process"; import { readFileSync, writeFileSync, existsSync } from "node:fs";
const K="https://api.elections.kalshi.com/trade-api/v2",P=JSON.parse(readFileSync("sec.json"));
const R=JSON.parse(readFileSync("rounds.json")).filter(r=>P[r.close/1000-30]!=null).map(r=>[((r.close/900000)*2654435761)%1000003,r]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
const T=existsSync("kt.json")?JSON.parse(readFileSync("kt.json")):{},CMP=existsSync("compact.json")?JSON.parse(readFileSync("compact.json")):{};const sleep=s=>execFileSync("sleep",[String(s)]);
const get=u=>{for(let a=0;a<8;a++){try{return JSON.parse(execFileSync("curl",["-sS","--fail","-m","30",u],{maxBuffer:64<<20,stdio:["ignore","pipe","ignore"]}).toString());}catch(e){sleep(5*(a+1));}}return null;};
console.log("rounds to fetch",R.filter(r=>!T[r.t]&&!CMP[r.t]).length,"of",R.length);let done=0;
for(const r of R){if(T[r.t]||CMP[r.t])continue;const hi=Math.floor(r.close/1000),lo=hi-75;let cur="",all=[],ok=true;
 for(let p=0;p<15;p++){const d=get(`${K}/markets/trades?ticker=${r.t}&min_ts=${lo}&max_ts=${hi}&limit=1000${cur?"&cursor="+cur:""}`);if(!d){ok=false;break;}
  for(const t of d.trades||[])all.push([Date.parse(t.created_time),+t.yes_price_dollars*100,t.taker_side==="yes"?1:0,+t.count_fp]);
  cur=d.cursor;if(!cur||!(d.trades||[]).length)break;sleep(0.25);}
 if(ok)T[r.t]=all;done++;if(done%10===0){writeFileSync("kt.json",JSON.stringify(T));console.log(done,new Date().toISOString());}sleep(1);}
writeFileSync("kt.json",JSON.stringify(T));console.log("done",Object.keys(T).length);
