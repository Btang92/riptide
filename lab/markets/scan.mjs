// Non-sports market scan for RIPTIDE's sportsbook "Markets" tab and the daily rules-edge research run.
// Usage: node lab/markets/scan.mjs [outDir=lab/data]
// 1) Kalshi: every open event (all categories except Sports), markets closing within 30 days with real trading
//    (24h volume ≥ $300 or open interest ≥ $3k, priced 2–98¢). Keeps the settlement rules so they can be read.
// 2) Polymarket "smart money": the top-25 traders by profit (this month and all time) in each non-sports
//    leaderboard category, and the open positions they hold right now, grouped by market and side.
// Writes: picks/markets.json (for the page: categories, markets, smart money) and <outDir>/markets_full.json
// (adds full rules text, for the research run). Public data only; no keys, no logins.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
const out = process.argv[2] || "lab/data", KX = "https://api.elections.kalshi.com/trade-api/v2", DATA = "https://data-api.polymarket.com";
const sleep = s => execFileSync("sleep", [String(s)]);
function get(u, tries = 8) {
  for (let i = 0; i < tries; i++) {
    try { const t = execFileSync("curl", ["-sS", "-m", "60", "-A", "RIPTIDE-research", u], { maxBuffer: 512e6, stdio: ["ignore", "pipe", "pipe"] }).toString(); const j = JSON.parse(t); if (!j.error) return j; } catch (e) {}
    sleep(2 + 2 * i);
  }
  return null;
}
const num = x => x == null || x === "" ? null : +x;
const now = Date.now(), soon = now + 30 * 864e5;

// ---------- Kalshi ----------
let events = [], cur = "";
for (let p = 0; p < 400; p++) {
  const d = get(`${KX}/events?status=open&with_nested_markets=true&limit=200${cur ? "&cursor=" + cur : ""}`);
  if (!d) { console.error("Kalshi events: stopped at page", p); break; }
  events.push(...(d.events || [])); cur = d.cursor; if (!cur) break; sleep(0.3);
}
const mk = [];
for (const e of events) {
  if (e.category === "Sports") continue;
  for (const m of e.markets || []) {
    const cl = Date.parse(m.close_time), yb = num(m.yes_bid_dollars), ya = num(m.yes_ask_dollars), v = num(m.volume_24h_fp) || 0, oi = num(m.open_interest_fp) || 0;
    if (!(cl > now && cl < soon) || m.status !== "active") continue;
    if (!(ya > 0.02 && ya < 0.99) || !(v >= 300 || oi >= 3000)) continue;
    mk.push({ t: m.ticker, ev: e.event_ticker, cat: e.category, evt: e.title, sub: m.yes_sub_title || m.title, yb, ya, nb: num(m.no_bid_dollars), na: num(m.no_ask_dollars), v: Math.round(v), oi: Math.round(oi), close: m.close_time,
      rules: (m.rules_primary || "").trim(), rules2: (m.rules_secondary || "").trim(), early: !!m.can_close_early });
  }
}
mk.sort((a, b) => b.v - a.v);
const cats = {}; mk.forEach(m => { const c = cats[m.cat] || (cats[m.cat] = { n: 0, v: 0 }); c.n++; c.v += m.v; });
console.log(`Kalshi: ${events.length} open events; ${mk.length} tradeable non-sports markets closing within 30 days`);

// ---------- Polymarket smart money ----------
const PCATS = ["POLITICS", "ECONOMICS", "CULTURE", "MENTIONS", "WEATHER", "TECH", "FINANCE", "CRYPTO"], who = new Map();
for (const c of PCATS) for (const tp of ["MONTH", "ALL"]) {
  const j = get(`${DATA}/v2/leaderboard?category=${c}&timePeriod=${tp}&orderBy=PNL&limit=25`); if (!j) continue;
  (j.data || []).forEach(u => { if (!(u.pnl > 0)) return; const w = who.get(u.user_id) || { id: u.user_id, name: u.user_name || u.user_id.slice(0, 8), pnl: 0, cats: new Set() }; w.pnl = Math.max(w.pnl, u.pnl); w.cats.add(c); who.set(u.user_id, w); });
}
const book = new Map();
for (const w of who.values()) {
  const j = get(`${DATA}/v2/positions?user=${w.id}&limit=500&sizeThreshold=1`); sleep(0.2); if (!j) continue;
  for (const p of j.data || []) {
    if (p.status && p.status !== "OPEN") continue; if (!(p.current_value >= 250)) continue;
    if (p.end_date && Date.parse(p.end_date) < now) continue;
    if (/^(nfl|nba|nhl|mlb|ncaa|cfb|cbb|epl|ucl|mls|ufc|atp|wta)-/.test(p.event_slug || "")) continue; // sports live in the sportsbook already
    const k = p.condition_id, b = book.get(k) || { cid: k, title: p.title, event: p.event_title, slug: p.event_slug, end: p.end_date, sides: {} };
    const s = b.sides[p.outcome] || (b.sides[p.outcome] = { n: 0, usd: 0, price: p.current_price, who: [] });
    s.n++; s.usd += p.current_value; s.who.push({ name: w.name, usd: Math.round(p.current_value), avg: p.avg_price, pnl: Math.round(w.pnl) });
    book.set(k, b);
  }
}
const sharp = [...book.values()].map(b => {
  const sides = Object.entries(b.sides).map(([o, s]) => ({ outcome: o, n: s.n, usd: Math.round(s.usd), price: s.price, who: s.who.sort((x, y) => y.usd - x.usd).slice(0, 5) })).sort((x, y) => y.usd - x.usd);
  return { cid: b.cid, title: b.title, event: b.event, url: b.slug ? "https://polymarket.com/event/" + b.slug : null, end: b.end, top: sides[0], other: sides[1] || null };
}).filter(s => s.top && (s.top.n >= 2 || s.top.usd >= 5000)).sort((a, b) => b.top.usd - a.top.usd).slice(0, 80);
console.log(`Polymarket: ${who.size} top traders checked; ${sharp.length} non-sports markets where they hold real money`);

// ---------- write ----------
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(`${out}/markets_full.json`, JSON.stringify({ at: new Date().toISOString(), markets: mk, sharp }));
const page = { at: new Date().toISOString(), cats: Object.entries(cats).sort((a, b) => b[1].v - a[1].v).map(([k, v]) => ({ cat: k, n: v.n, v: v.v })),
  markets: mk.slice(0, 700).map(m => ({ t: m.t, cat: m.cat, evt: m.evt, sub: m.sub, ya: m.ya, yb: m.yb, v: m.v, oi: m.oi, close: m.close, rule: m.rules.slice(0, 320) })), sharp };
fs.mkdirSync("picks", { recursive: true });
fs.writeFileSync("picks/markets.json", JSON.stringify(page));
console.log("wrote picks/markets.json and", `${out}/markets_full.json`);
