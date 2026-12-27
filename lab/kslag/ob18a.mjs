// Dec 27: 18a forward on order-book-era server calls (quoteSrc=orderbook, fresh asks). Raw and calibrated read.
// Rule: side = call; ask 75–90 and read ≥ ask + fee + 3, or 91–93¢ favourite the read agrees with. Fill at the recorded ask (book avg also shown).
import fs from 'fs';const C=JSON.parse(fs.readFileSync('lab/data/calls.json')).filter(c=>c.quoteSrc==='orderbook'&&c.winner&&c.ya!=null&&c.na!=null);
const fee=p=>7*(p/100)*(1-p/100);
for(const mode of ['raw','cal']){const B=[];for(const c of C){const s=mode==='raw'?c.rawCall:c.call,p=(mode==='raw'?c.rawProb:c.prob)*100,ask=s==='UP'?c.ya:c.na,fav=ask===Math.max(c.ya,c.na);
 const f93=ask>=91&&ask<=93&&fav,ok=f93||(ask>=75&&ask<=90&&p>=ask+fee(ask)+3);if(!ok)continue;const won=c.winner===s,fill=(c.book&&c.book.avg!=null&&c.side===s)?c.book.avg:ask;B.push({ts:c.ts,s,ask,won,pnl:(won?100:0)-ask-fee(ask),pnlb:(won?100:0)-fill-fee(fill)});}
 const st=a=>{const n=a.length,m=a.reduce((x,y)=>x+y,0)/n,sd=Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/(n-1));return `${n} ${m.toFixed(1)}±${(sd/Math.sqrt(n)).toFixed(1)}`;};
 console.log(mode,'calls',C.length,'bets',st(B.map(b=>b.pnl)),'won',B.filter(b=>b.won).length,'bookfill',st(B.map(b=>b.pnlb)));
 for(const s of ['UP','DOWN']){const x=B.filter(b=>b.s===s);if(x.length>1)console.log('  ',s,st(x.map(b=>b.pnl)),'won',x.filter(b=>b.won).length);}
 for(const b of B)console.log('   ',new Date(b.ts).toISOString().slice(5,16),b.s,b.ask,b.won?'W':'L');}
