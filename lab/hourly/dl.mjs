// Kalshi hourly BTC above/below ladder (KXBTCD) for the last 15 minutes before each hour: the sibling of the KXBTC15M round that
// starts at :45 (same settlement moment, same CF Benchmarks BRTI 60-second average, same fee).
// Out: lab/data/kxbtcd.json { closeTs(s): { value, m: { strike: [[endOffsetFromClose s, yesBid ¢, yesAsk ¢, contracts], ...] } } }
// Only markets with any quote inside the window are kept. One event-candlestick call per hour.
// Usage (repo root): node lab/hourly/dl.mjs [days=73] [workers=6]
import fs from 'fs';
const B = "https://api.elections.kalshi.com/trade-api/v2", OUT = 'lab/data/kxbtcd.json', DAYS = +(process.argv[2] || 73), W = +(process.argv[3] || 6);
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(u) { for (let a = 0; a < 6; a++) { try { const r = await fetch(u); if (r.status === 429) { await sleep(2000 * (a + 1)); continue; } if (!r.ok) throw new Error(r.status); return await r.json(); } catch (e) { await sleep(1500 * (a + 1)); } } return null; }
const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT)) : {};
const since = Date.now() / 1000 - DAYS * 86400; let cur = "", ev = [];
for (let p = 0; p < 200; p++) { const j = await get(`${B}/events?series_ticker=KXBTCD&status=settled&limit=200&with_nested_markets=true${cur ? "&cursor=" + cur : ""}`); if (!j) break;
  let old = false; for (const e of j.events) { const m0 = (e.markets || [])[0]; if (!m0) continue; const c = Date.parse(m0.close_time) / 1000; if (c < since) { old = true; continue; }
    ev.push({ t: e.event_ticker, c, value: +m0.expiration_value, strikes: e.markets.map(m => [m.ticker, m.floor_strike]) }); }
  cur = j.cursor; if (!cur || !j.events.length || old) break; }
const todo = ev.filter(e => !out[e.c]); console.log(ev.length, 'events,', todo.length, 'to fetch');
const c2 = v => v == null ? null : Math.round(+v * 100);
let i = 0, n = 0;
async function worker() { while (i < todo.length) { const e = todo[i++];
  const j = await get(`${B}/series/KXBTCD/events/${e.t}/candlesticks?start_ts=${e.c - 960}&end_ts=${e.c}&period_interval=1`);
  if (!j || !j.market_tickers) continue; const sk = new Map(e.strikes); const m = {};
  j.market_tickers.forEach((t, k) => { const cs = j.market_candlesticks[k] || []; const rows = cs.map(x => [x.end_period_ts - e.c, c2(x.yes_bid?.close_dollars), c2(x.yes_ask?.close_dollars), Math.round(+(x.volume_fp || 0))]).filter(r => r[1] != null || r[2] != null);
    if (rows.length && sk.get(t) != null) m[sk.get(t)] = rows; });
  out[e.c] = { value: e.value, m }; if (++n % 200 === 0) { fs.writeFileSync(OUT, JSON.stringify(out)); console.log(n); } await sleep(80); } }
await Promise.all(Array.from({ length: W }, worker));
fs.writeFileSync(OUT, JSON.stringify(out)); console.log('done', Object.keys(out).length);
