// Like dlpar.mjs but keeps per-minute trade low/high, yes-ask low, yes-bid high (limit-fill tests): c[i]=[ts,bid,ask,vol,tradeLo,tradeHi,askLo,bidHi] ($). Usage as dlpar.mjs.
// Same record format as lab/spx/dl.mjs. Usage: node lab/kxrebuild/dlpar.mjs out.json [days=35] [workers=6]
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const OUT = process.argv[2], DAYS = +(process.argv[3] || 35), W = +(process.argv[4] || 6), B = "https://api.elections.kalshi.com/trade-api/v2", SER = "KXBTC15M";
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(u) { for (let a = 0; a < 6; a++) { try { const r = await fetch(u); if (r.status === 429) { await sleep(2000 * (a + 1)); continue; } if (!r.ok) throw new Error(r.status); return await r.json(); } catch (e) { await sleep(1500 * (a + 1)); } } return null; }
const out = existsSync(OUT) ? JSON.parse(readFileSync(OUT)) : {}, since = Date.now() / 1000 - DAYS * 86400;
let cur = "", list = [];
for (let p = 0; p < 50; p++) { const j = await get(`${B}/markets?series_ticker=${SER}&status=settled&limit=1000&min_close_ts=${Math.floor(since)}${cur ? "&cursor=" + cur : ""}`); if (!j) break; list.push(...j.markets); cur = j.cursor; if (!cur || !j.markets.length) break; }
const todo = list.filter(m => !out[m.ticker]); console.log(list.length, "settled,", todo.length, "to fetch");
let i = 0, n = 0;
async function worker() { while (i < todo.length) { const m = todo[i++]; const o = Date.parse(m.open_time) / 1000, c = Date.parse(m.close_time) / 1000;
  const k = await get(`${B}/series/${SER}/markets/${m.ticker}/candlesticks?start_ts=${o}&end_ts=${c}&period_interval=1`);
  out[m.ticker] = { open: o, close: c, strike: m.floor_strike, value: +m.expiration_value, yes: m.result === "yes" ? 1 : m.result === "no" ? 0 : null, vol: +(m.volume_fp || m.volume || 0),
    c: k ? k.candlesticks.map(x => [x.end_period_ts, x.yes_bid && +(x.yes_bid.close_dollars ?? x.yes_bid.close / 100), x.yes_ask && +(x.yes_ask.close_dollars ?? x.yes_ask.close / 100), +(x.volume_fp ?? x.volume ?? 0), x.price?.low_dollars!=null?+x.price.low_dollars:null, x.price?.high_dollars!=null?+x.price.high_dollars:null, x.yes_ask?.low_dollars!=null?+x.yes_ask.low_dollars:null, x.yes_bid?.high_dollars!=null?+x.yes_bid.high_dollars:null]) : null };
  if (++n % 200 === 0) { writeFileSync(OUT, JSON.stringify(out)); console.log(n); } await sleep(100); } }
await Promise.all(Array.from({ length: W }, worker));
writeFileSync(OUT, JSON.stringify(out)); console.log("done", Object.keys(out).length);
