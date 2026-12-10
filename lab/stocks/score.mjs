// Day Trade desk scorecard from the server's graded calls (lab/data/stockcalls.json, saved by lab/pull.mjs).
// Usage: node lab/stocks/score.mjs [lab/data]
// Every call is the desk's own rule replayed on real 1-minute bars (SIP). R = result in units of risk;
// Rnet subtracts ~0.02% + 1¢/share each side. "±" is one standard error.
import { readFileSync } from "node:fs";
const dir = process.argv[2] || new URL("../data", import.meta.url).pathname;
const all = JSON.parse(readFileSync(dir + "/stockcalls.json", "utf8"));
const filled = all.filter(c => c.filled), dates = [...new Set(all.map(c => c.date))].sort(), mid = dates[Math.floor(dates.length / 2)];
const st = a => { const n = a.length; if (!n) return "n=0"; const m = a.reduce((s, x) => s + x.Rnet, 0) / n, sd = Math.sqrt(a.reduce((s, x) => s + (x.Rnet - m) ** 2, 0) / Math.max(1, n - 1));
  return `n=${n}  ${m >= 0 ? "+" : ""}${m.toFixed(3)}R ±${(sd / Math.sqrt(n)).toFixed(3)}  won ${Math.round(100 * a.filter(x => x.Rnet > 0).length / n)}%`; };
const row = (name, a) => console.log(name.padEnd(34), st(a));
console.log(`Days ${dates[0]}…${dates[dates.length - 1]} (${dates.length}), calls ${all.length}, filled ${filled.length}, split at ${mid}`);
const groups = { "Gap reversal long (desk default)": c => c.setup === "rev" && c.dir > 0, "Gap reversal short": c => c.setup === "rev" && c.dir < 0, "Gap & go": c => c.setup === "ep" };
for (const [g, f] of Object.entries(groups)) { const a = filled.filter(f); console.log("\n== " + g); row("all", a); row("older half", a.filter(c => c.date < mid)); row("newer half", a.filter(c => c.date >= mid));
  row("research pick", a.filter(c => c.pick)); row("not a pick", a.filter(c => !c.pick)); row("research said avoid", a.filter(c => c.avoid));
  row("news before open", a.filter(c => c.news > 0)); row("no news", a.filter(c => !c.news));
  row("SPY on our side of VWAP", a.filter(c => c.spy === c.dir)); row("SPY against", a.filter(c => c.spy === -c.dir));
  for (const h of ["target", "stop", "breakeven", "time"]) row("  exit: " + h, a.filter(c => c.how === h)); }
const nf = all.filter(c => c.setup !== "none" && !c.filled).length, nt = all.filter(c => c.setup === "none").length;
console.log(`\nTriggered but not filled within 2 min: ${nf}. Research picks that never triggered a setup: ${nt}.`);
