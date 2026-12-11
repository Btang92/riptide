// Strategy arena leaderboard from lab/data/arena.json (saved by lab/pull.mjs). Usage: node lab/stocks/arena.mjs [lab/data]
import { readFileSync } from "node:fs";
const dir = process.argv[2] || new URL("../data", import.meta.url).pathname, j = JSON.parse(readFileSync(dir + "/arena.json", "utf8"));
const graded = Object.keys(j.done || {}).filter(d => j.done[d] >= 0).sort(), mid = graded[Math.floor(graded.length / 2)], A = {};
j.agents.forEach(g => A[g.id] = { g, n: 0, s: 0, q: 0, w: 0, o: [0, 0], nw: [0, 0] });
j.days.forEach(([d, id, n, s, q, w]) => { const a = A[id]; if (!a) return; a.n += n; a.s += s; a.q += q; a.w += w; const h = d < mid ? a.o : a.nw; h[0] += n; h[1] += s; });
const rows = Object.values(A).map(a => { const m = a.n ? a.s / a.n : 0, v = a.n > 1 ? Math.max(0, a.q / a.n - m * m) * a.n / (a.n - 1) : 0; return { a, m, se: a.n ? Math.sqrt(v / a.n) : 0, old: a.o[0] ? a.o[1] / a.o[0] : NaN, nw: a.nw[0] ? a.nw[1] / a.nw[0] : NaN }; });
const cb = Math.max(0, ...rows.filter(r => r.a.g.ctrl && r.a.n >= 30).map(r => r.m)); rows.sort((x, y) => y.m - x.m);
console.log(`${graded.length} days graded ${graded[0]}…${graded[graded.length - 1]}, split ${mid}; best control ${cb.toFixed(3)}R`);
for (const r of rows) { const v = r.a.g.ctrl ? "control" : r.a.n >= 150 && r.m - 3 * r.se > cb && r.old > 0 && r.nw > 0 ? "PROVEN" : r.a.n >= 30 && r.m + 2 * r.se < 0 ? "losing" : "";
  console.log(`${r.a.g.id} ${r.a.g.name.padEnd(32)} n=${String(r.a.n).padStart(5)} ${(r.m >= 0 ? "+" : "") + r.m.toFixed(3)}R ±${r.se.toFixed(3)}  old ${r.old.toFixed(2)} new ${r.nw.toFixed(2)} won ${r.a.n ? Math.round(100 * r.a.w / r.a.n) : 0}% ${v}`); }
