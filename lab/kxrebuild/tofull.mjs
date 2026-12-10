// dlpar2.mjs output → lab/data/kxfull.json: start ms → per-minute [end offset s, yes bid ¢, yes ask ¢, contracts, trade lo ¢, trade hi ¢, ask lo ¢, bid hi ¢].
import fs from 'fs';const kx=JSON.parse(fs.readFileSync(process.argv[2]||'lab/data/kx.json'));const o={};const c=v=>v==null?null:Math.round(v*100);
for(const r of Object.values(kx)){if(!r.c||!r.c.length)continue;o[r.open*1000]=r.c.map(x=>[x[0]-r.open,c(x[1]),c(x[2]),x[3],c(x[4]),c(x[5]),c(x[6]),c(x[7])]).sort((a,b)=>a[0]-b[0]);}
fs.writeFileSync('lab/data/kxfull.json',JSON.stringify(o));console.log(Object.keys(o).length,'rounds');
